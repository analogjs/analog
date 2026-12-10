import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { Plugin, ResolvedConfig, UserConfig } from 'vite';
// Use the namespace import so these runtime helpers still resolve on Vite 6,
// which does not expose them as named exports.
import * as vite from 'vite';
import {
  isAngularBuildContext,
  type AngularBuildContext,
} from './angular-build-context.js';
import { EXCLUDED_TS_EXT_REGEX } from './utils/plugin-config.js';
import { getJsTransformConfigKey, isRolldown } from './utils/rolldown.js';

type VitestCacheKeyGenerator = (context: {
  id: string;
  sourceCode: string;
}) => string | undefined | null | false;

interface VitestConfigureContext {
  defineCacheKeyGenerator?: (callback: VitestCacheKeyGenerator) => void;
  experimental_defineCacheKeyGenerator?: (
    callback: VitestCacheKeyGenerator,
  ) => void;
}

type VitestAwarePlugin = Plugin & {
  configureVitest?: (context: VitestConfigureContext) => void;
};

const vitestAngularSetupEntries = [
  '@analogjs/vitest-angular/setup-testbed',
  '@analogjs/vitest-angular/setup-zone',
  '@analogjs/vitest-angular/setup-snapshots',
  '@analogjs/vitest-angular/setup-serializers',
];

function computeJitCacheKeyFingerprint(
  ctx: AngularBuildContext,
  resolvedConfig: ResolvedConfig | undefined,
): string {
  const tsconfigPath = ctx.resolveTsConfigPath();
  let compilerOptions: unknown;
  if (resolvedConfig && existsSync(tsconfigPath)) {
    try {
      compilerOptions = ctx.tsconfigResolver.getCachedTsconfigOptions(
        tsconfigPath,
        resolvedConfig,
      ).options;
    } catch {
      compilerOptions = undefined;
    }
  }
  const payload = JSON.stringify({
    compilation: ctx.options.compilation,
    jit: ctx.options.jit,
    fastCompileMode: ctx.options.fastCompileMode,
    inlineStylesExtension: ctx.options.inlineStylesExtension,
    fileReplacements: ctx.options.fileReplacements,
    tsconfigPath,
    compilerOptions,
  });
  return createHash('sha1').update(payload).digest('hex');
}

/**
 * Sets up test config for Vitest and downlevels Angular FESM bundles and
 * `@angular/cdk` from modern async/await to ES2016 so that Zone.js can
 * intercept promises during `fakeAsync` tests.
 *
 * Under Vite 8+ (Rolldown) downleveling is not needed.
 * Under Vite ≤7, esbuild handles the downlevel.
 */
export function angularVitestPlugin(ctx?: AngularBuildContext): Plugin {
  let resolvedConfig: ResolvedConfig | undefined;
  let jitCacheKeyFingerprint: string | undefined;

  const plugin: VitestAwarePlugin = {
    name: '@analogjs/vitest-angular-esm-plugin',
    apply: 'serve',
    enforce: 'post',
    config(userConfig) {
      // The `vmThreads` pool default only applies to the Node/JSDOM runner.
      // In Vitest browser mode a Node pool is a no-op for execution, but it
      // still poisons isolation: `isolate` has no effect under VM pools
      // (https://vitest.dev/config/isolate), and since Vitest 4.0.7 browser
      // isolation inherits that resolution — so forcing `vmThreads` disables
      // per-file isolation and leaks global state (e.g. fake timers) between
      // spec files. Leave the pool untouched when browser mode is enabled.
      const browserEnabled = (userConfig as any).test?.browser?.enabled;

      return {
        optimizeDeps: {
          include: [
            'tslib',
            '@angular/core',
            '@angular/core/testing',
            '@angular/platform-browser/testing',
          ],
        },
        ssr: {
          noExternal: [
            ...vitestAngularSetupEntries,
            /fesm2022(.*?)testing/,
            /fesm2015/,
          ],
        },
        ...(browserEnabled
          ? {}
          : {
              test: {
                pool: (userConfig as any).test?.pool ?? 'vmThreads',
              },
            }),
      };
    },
    configResolved(config) {
      resolvedConfig = config;
      jitCacheKeyFingerprint = undefined;
      ctx?.setResolvedConfig(config);
    },
    configureServer(server) {
      if (!ctx) {
        return;
      }
      const onChange = (file: string) => {
        if (file.includes('tsconfig')) {
          jitCacheKeyFingerprint = undefined;
          ctx.tsconfigResolver.invalidateTsconfigCaches();
        }
      };
      server.watcher.on('change', onChange);
      server.httpServer?.once('close', () => {
        server.watcher.off('change', onChange);
      });
    },
    configureVitest(vitestContext) {
      const registerCacheKeyGenerator =
        vitestContext.defineCacheKeyGenerator ??
        vitestContext.experimental_defineCacheKeyGenerator;
      if (!ctx || typeof registerCacheKeyGenerator !== 'function') {
        return;
      }

      registerCacheKeyGenerator(({ id }) => {
        const normalizedId = vite.normalizePath(id.replace(/\\/g, '/'));
        if (normalizedId.startsWith('\0')) {
          return undefined;
        }
        const bareId = normalizedId.split('?', 1)[0];
        const isTsSource =
          /\.[cm]?ts$/.test(bareId) && !EXCLUDED_TS_EXT_REGEX.test(bareId);
        if (bareId.includes('/node_modules/') && !isTsSource) {
          return undefined;
        }

        if (!ctx.options.jit) {
          return false;
        }

        return (jitCacheKeyFingerprint ??= computeJitCacheKeyFingerprint(
          ctx,
          ctx.resolvedConfig ?? resolvedConfig,
        ));
      });
    },
    // Filter by module ID so only Angular FESM2022 bundles and CDK enter
    // the handler.  The inner guards add a secondary code-content check
    // (`async` keyword) for fesm2022 to avoid needless transforms.
    transform: {
      filter: {
        id: /fesm2022|@angular\/cdk/,
      },
      async handler(_code, id) {
        if (
          (/fesm2022/.test(id) && _code.includes('async ')) ||
          _code.includes('@angular/cdk')
        ) {
          if (isRolldown(this?.meta) || isRolldown()) {
            return undefined;
          }

          const { code, map } = await vite.transformWithEsbuild(_code, id, {
            loader: 'js',
            format: 'esm',
            target: 'es2016',
            supported: { 'import-meta': true },
            sourcemap: true,
            sourcefile: id,
          });

          return {
            code,
            map,
          };
        }

        return undefined;
      },
    },
  };

  return plugin;
}

/**
 * Eagerly disables the built-in JS transformer (esbuild on Vite ≤7, OXC on
 * Vite 8+) so Vitest's internal plugin doesn't race with the Angular
 * compiler.  Must run at `enforce: 'pre'` to take effect before Vitest
 * reads the resolved config.
 */
export function angularVitestEsbuildPlugin(): Plugin {
  return {
    name: '@analogjs/vitest-angular-esbuild-oxc-plugin',
    enforce: 'pre',
    config(userConfig: UserConfig) {
      const jsTransformConfigKey = getJsTransformConfigKey(this?.meta);

      return {
        [jsTransformConfigKey]:
          jsTransformConfigKey === 'oxc'
            ? (userConfig.oxc ?? false)
            : (userConfig.esbuild ?? false),
      };
    },
  };
}

/**
 * Post-processing pass that converts any `.ts` files Angular's compilation
 * skipped (e.g. files without Angular decorators when
 * `angularCompilationPlugin()` is used) into runnable JS via esbuild/OXC.
 *
 * Files Angular already compiled have a sourcemap available via
 * `getInMap` — we skip those here to avoid breaking the chain Vite is
 * already wiring up. Re-running OXC over already-compiled JS produces a
 * map relative to the TS-emitted JS, not the original .ts source, and
 * OXC's `inMap` parameter does not chain through the way esbuild's inline
 * `//# sourceMappingURL=` auto-detection does.
 */
export function angularVitestSourcemapPlugin(
  ctxOrGetInMap?: AngularBuildContext | ((id: string) => string | undefined),
): Plugin {
  const getInMap: ((id: string) => string | undefined) | undefined =
    isAngularBuildContext(ctxOrGetInMap)
      ? (id: string) => ctxOrGetInMap.compiler?.getSourceMap?.(id)
      : ctxOrGetInMap;

  return {
    name: '@analogjs/vitest-angular-sourcemap-plugin',
    transform: {
      filter: {
        // Match `.ts` at the end of the path OR before a `?` query string.
        // Vite/Vitest appends query params for virtual modules (e.g.
        // `component.ts?inline`), so a plain `$` anchor would reject them
        // and leave sourcemaps misaligned — causing Angular TestBed teardown
        // crashes (`_doc` undefined in `removeAllRootElements`).
        // The negative lookahead `(?!x)` prevents matching `.tsx` or `.d.ts`.
        id: /\.ts(?:\?|$)/,
      },
      async handler(code: string, id: string) {
        const [bareId, query] = id.split('?');

        if (query && query.includes('inline')) {
          return;
        }

        if (getInMap?.(bareId)) {
          return;
        }

        // Dispatch based on the statically imported `vite` copy rather than
        // `this.meta`: Vite 8's `transformWithEsbuild` dynamically imports
        // `esbuild` and throws when `esbuild` isn't installed separately.
        if (isRolldown() && vite.transformWithOxc) {
          const result = await vite.transformWithOxc(code, id, {
            lang: /\.tsx(\?|$)/.test(bareId) ? 'tsx' : 'ts',
          });
          return result as unknown as vite.TransformResult;
        } else {
          const result = await vite.transformWithEsbuild(code, id, {
            loader: 'ts',
          });
          return result;
        }
      },
    },
  };
}

export function angularVitestPlugins(
  ctxOrGetInMap?: AngularBuildContext | ((id: string) => string | undefined),
): Plugin[] {
  const ctx = isAngularBuildContext(ctxOrGetInMap) ? ctxOrGetInMap : undefined;
  return [
    angularVitestPlugin(ctx),
    angularVitestEsbuildPlugin(),
    angularVitestSourcemapPlugin(ctxOrGetInMap),
  ];
}
