import type { Plugin, UserConfig } from 'vite';
import {
  isAngularBuildContext,
  type AngularBuildContext,
} from './angular-build-context.js';
import { JavaScriptTransformer } from './utils/devkit.js';
import { isProdMode, isServerEnvironment } from './utils/plugin-config.js';
import { annotatePureInjectionTokens } from './utils/pure-injection-tokens.js';

const TS_MODULE_RE = /\.[cm]?ts$/;
const NON_CODE_QUERY_RE = /(?:^|&)(?:raw|url|inline|worker)(?:=|&|$)/;
// The prefix of every partial declaration, as Angular's own linker check reads it.
const PARTIAL_DECLARATION_PREFIX = 'ɵɵngDeclare';

export interface BuildOptimizerPluginOptions {
  jit?: boolean;
}

export function buildOptimizerPlugin(
  ctxOrOptions?: AngularBuildContext | BuildOptimizerPluginOptions,
): Plugin {
  const jit = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions.options.jit
    : (ctxOrOptions?.jit ?? false);

  const transformers = new Map<
    string,
    InstanceType<typeof JavaScriptTransformer>
  >();
  let isProd = false;
  let isWatch = false;
  let preserveVendorMaps = false;

  function getTransformer(envName = 'default') {
    let transformer = transformers.get(envName);
    if (!transformer) {
      transformer = new JavaScriptTransformer(
        {
          sourcemap: preserveVendorMaps,
          thirdPartySourcemaps: preserveVendorMaps,
          advancedOptimizations: isProd,
          jit: true,
        },
        1,
      );
      transformers.set(envName, transformer);
    }
    return transformer;
  }

  return {
    name: '@analogjs/vite-plugin-angular-optimizer',
    // Normally build-only. Astro's Cloudflare integration (`@astrojs/cloudflare`)
    // transforms SSR modules through a serve-style `workerd` runner *during*
    // `astro build`; an `apply: 'build'` plugin is excluded from that pipeline,
    // so the Angular linker never runs on the worker's partially-compiled
    // packages and they fall back to the JIT compiler. Also apply under a
    // production `NODE_ENV` (which `astro build` sets) so the linker runs in
    // that runner too. Regular Analog dev servers run with a development
    // `NODE_ENV`, so their behavior is unchanged.
    apply(_config, env) {
      return (
        env.command === 'build' || process.env['NODE_ENV'] === 'production'
      );
    },
    config(userConfig, env) {
      isProd = isProdMode(userConfig.mode ?? env?.mode);
      // Advanced optimizations paired with dev-mode defines would strip
      // dev-only code the debug API needs, so both key off `isProd`.
      return {
        define: isProd
          ? {
              ngJitMode: 'false',
              ngI18nClosureMode: 'false',
              ngDevMode: 'false',
              ngServerMode: `${!!userConfig.build?.ssr}`,
            }
          : {},
      } as UserConfig;
    },
    // The top-level define keys `ngServerMode` off the legacy `build.ssr`
    // flag. Environment API builds run the server through a server
    // environment while `build.ssr` stays unset, so give that environment its
    // own value; otherwise the guard compiles to `false` and browser-only
    // hydration features run during SSR. Runs after other plugins' hooks, so
    // a consumer they set is taken into account.
    configEnvironment: {
      order: 'post',
      handler(name, config) {
        if (isProd && isServerEnvironment(name, config)) {
          return { define: { ngServerMode: 'true' } };
        }
        return undefined;
      },
    },
    configResolved(config) {
      preserveVendorMaps = !!config.build.sourcemap;
      isWatch = config.command === 'serve' || !!config.build?.watch;
    },
    transform: {
      order: 'post',
      filter: {
        // Allow an optional `?query` after the extension. Some environments
        // (e.g. Cloudflare's `workerd`, used by Astro's Cloudflare integration)
        // reference optimized deps with a `?v=<hash>` suffix, e.g.
        // `.../fesm2022/_platform_location-chunk.mjs?v=a786a9ff`. A `$`-anchored
        // extension match skips those, so the Angular linker never runs and the
        // partially-compiled package falls back to the JIT compiler at runtime.
        id: /\.[cm]?[jt]s(?:\?|$)/,
      },
      async handler(code, id) {
        // Strip the `?query` so the fesm check and the transformer see a real
        // filename rather than `foo.mjs?v=<hash>`.
        const queryIndex = id.indexOf('?');
        const cleanId = queryIndex === -1 ? id : id.slice(0, queryIndex);
        const query = queryIndex === -1 ? '' : id.slice(queryIndex + 1);
        const isNonCodeQuery = query !== '' && NON_CODE_QUERY_RE.test(query);

        if (TS_MODULE_RE.test(cleanId)) {
          if (!isProd || isNonCodeQuery) {
            return null;
          }
          return annotatePureInjectionTokens(code, cleanId, preserveVendorMaps);
        }

        const angularPackage = /fesm20/.test(cleanId);
        // A library published outside the Angular Package Format ships the same
        // partial declarations under another path. Left unlinked, they need the
        // JIT compiler at runtime.
        const needsLinking =
          !isNonCodeQuery && code.includes(PARTIAL_DECLARATION_PREFIX);

        if (!angularPackage && !needsLinking) {
          const annotated =
            isProd && !isNonCodeQuery
              ? annotatePureInjectionTokens(code, cleanId, preserveVendorMaps)
              : null;
          const outputCode = annotated ? annotated.code : code;
          // `{ mappings: '' }` declares zero segments, dropping the module's own
          // map from the chain; `null` keeps it. Removing `sourceMappingURL` is
          // what makes that map unreachable, so it only runs when discarding.
          return {
            code:
              isProd && !preserveVendorMaps
                ? outputCode.replace(/^\/\/# sourceMappingURL=[^\r\n]*/gm, '')
                : outputCode,
            map: preserveVendorMaps
              ? (annotated?.map ?? null)
              : { mappings: '' },
          };
        }

        // Packages in the Angular Package Format are published as free of side
        // effects. A module outside it makes no such promise, so its decorator
        // calls stay.
        const sideEffects =
          !angularPackage || (jit && cleanId.includes('@angular/compiler'));
        const envName = this.environment?.name ?? 'default';
        const transformer = getTransformer(envName);
        const result: Uint8Array = await transformer.transformData(
          cleanId,
          code,
          false,
          sideEffects,
        );

        const transformed = Buffer.from(result).toString();
        return preserveVendorMaps
          ? extractInlineSourceMap(transformed, cleanId)
          : { code: transformed, map: { mappings: '' } };
      },
    },
    async closeBundle() {
      if (isWatch) {
        return;
      }
      const envName = this.environment?.name ?? 'default';
      const transformer = transformers.get(envName);
      if (transformer) {
        transformers.delete(envName);
        await transformer.close();
      }
    },
  };
}

export function extractInlineSourceMap(
  code: string,
  _id: string,
): { code: string; map: string | null } {
  // Matching the whole comment with one regex can throw "Maximum call stack
  // size exceeded" on multi-megabyte payloads (#2669), so search by index.
  const prefix = '//# sourceMappingURL=data:application/json';
  const separator = ';base64,';
  const commentStart = code.lastIndexOf(prefix);
  if (commentStart === -1) {
    return { code, map: null };
  }

  const tail = code.slice(commentStart + prefix.length).trimEnd();
  const base64Start = tail.indexOf(separator);
  const payload = tail.slice(base64Start + separator.length);
  // Only a terminal comment counts: anything other than base64 characters
  // and trailing whitespace after `;base64,` leaves the code untouched.
  if (
    base64Start === -1 ||
    !/^(?:;charset=[^;,]+)?$/.test(tail.slice(0, base64Start)) ||
    payload === '' ||
    /[^A-Za-z0-9+/=]/.test(payload)
  ) {
    return { code, map: null };
  }

  const codeEnd =
    code[commentStart - 1] === '\n' ? commentStart - 1 : commentStart;
  return {
    code: code.slice(0, codeEnd),
    map: Buffer.from(payload, 'base64').toString(),
  };
}
