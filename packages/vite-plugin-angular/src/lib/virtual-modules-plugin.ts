import { statSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { normalizePath, type Plugin, type ResolvedConfig } from 'vite';
import {
  isAngularBuildContext,
  type AngularBuildContext,
} from './angular-build-context.js';
import { markStylePathSafe } from './utils/safe-module-paths.js';
import { VIRTUAL_RAW_PREFIX } from './utils/virtual-ids.js';
import {
  loadVirtualRawModule,
  registerVirtualRawPath,
  resolveAllowedVirtualRawPath,
  rewriteHtmlRawImport,
} from './utils/virtual-resources.js';

export interface VirtualModulesPluginOptions {
  jit?: boolean;
}

export const RESOLVE_ANGULAR_VIRTUAL_ID_RE: RegExp =
  /^(?:virtual:@analogjs\/vite-plugin-angular:raw:|angular:jit:)|\.html\?(?:[\s\S]*[?&])?raw(?:=|&|$)|\.(?:css|scss|sass|less)\?inline$/;

// eslint-disable-next-line no-control-regex
export const LOAD_ANGULAR_VIRTUAL_ID_RE: RegExp =
  /^\0?virtual:@analogjs\/vite-plugin-angular:raw:|\.(?:css|scss|sass|less)\?inline$/;

const FS_PREFIX = '/@fs/';

function isDirectory(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

/**
 * The file a URL that Vite wrote into a module's code points at. Vitest
 * resolves the imports of a module restored from `fsModuleCache` by these
 * URLs, so they must resolve to the same file as the original import.
 * `/@fs/<path>` is that path. A root-relative URL (`/src/app/a.css`) is the
 * file under the Vite root when there is one; otherwise the caller reads it
 * as the path given, which is the order Vite tries the two in. A URL that
 * already starts with the root's path is root-relative only when the root
 * holds a directory at its own path (`/app/app`), as in Vite's resolver.
 */
function resolveViteUrl(
  url: string,
  root: string | undefined,
): string | undefined {
  if (url.startsWith(FS_PREFIX)) {
    const fsPath = url.slice(FS_PREFIX.length);
    // `/@fs/C:/a.css` on Windows, `/@fs/home/a.css` elsewhere.
    return /^[A-Z]:/i.test(fsPath) ? fsPath : `/${fsPath}`;
  }
  if (!root || !url.startsWith('/')) {
    return undefined;
  }
  if (url.startsWith(`${root}/`) && !isDirectory(join(root, root))) {
    return undefined;
  }
  const filePath = join(root, url);
  return statSync(filePath, { throwIfNoEntry: false })?.isFile()
    ? filePath
    : undefined;
}

export function resolveAngularVirtualId(
  id: string,
  importer: string | undefined,
  options: {
    jit: boolean;
    resolvedConfig?: ResolvedConfig;
    allowedVirtualRawPaths: Set<string>;
  },
): string | undefined {
  if (id.startsWith(VIRTUAL_RAW_PREFIX)) {
    const allowedPath = resolveAllowedVirtualRawPath(
      id,
      options.allowedVirtualRawPaths,
      options.resolvedConfig,
    );
    return allowedPath ? `\0${id}` : undefined;
  }

  if (options.jit && importer && id.startsWith('angular:jit:')) {
    const resourcePath = id.split(';')[1];
    if (!resourcePath) {
      return undefined;
    }
    const filePath = normalizePath(resolve(dirname(importer), resourcePath));
    if (id.includes(':style')) {
      markStylePathSafe(options.resolvedConfig, filePath);
      return filePath + '?inline';
    }
    return registerVirtualRawPath(
      options.allowedVirtualRawPaths,
      filePath,
      options.resolvedConfig,
    );
  }

  // Intercept .html?raw imports so Vite's asset/CSS plugins don't interfere
  const rawRewrite = rewriteHtmlRawImport(
    id,
    importer,
    options.allowedVirtualRawPaths,
    options.resolvedConfig,
  );
  if (rawRewrite) {
    return rawRewrite;
  }

  // User `.scss?inline` / `.css?inline` imports: resolve and mark
  // safe so Vite's native CSS pipeline handles them.
  if (/\.(css|scss|sass|less)\?inline$/.test(id) && importer) {
    const filePath = id.split('?')[0];
    const resolved = normalizePath(
      resolveViteUrl(filePath, options.resolvedConfig?.root) ??
        (isAbsolute(filePath)
          ? filePath
          : resolve(dirname(importer), filePath)),
    );
    markStylePathSafe(options.resolvedConfig, resolved);
    return resolved + '?inline';
  }

  return undefined;
}

export async function loadAngularVirtualModule(
  pluginCtx: { addWatchFile(path: string): void },
  id: string,
  resolvedConfig: ResolvedConfig | undefined,
  allowedVirtualRawPaths: ReadonlySet<string>,
): Promise<string | undefined> {
  const rawModule = await loadVirtualRawModule(
    pluginCtx,
    id,
    allowedVirtualRawPaths,
    resolvedConfig,
  );
  if (rawModule !== undefined) {
    return rawModule;
  }

  // Vitest fallback: the module-runner can skip resolveId, so the bare
  // ?inline query reaches load. Mark safe and let Vite handle it.
  if (!id.startsWith('\0') && /\.(css|scss|sass|less)\?inline$/.test(id)) {
    markStylePathSafe(resolvedConfig, id.split('?')[0]);
  }

  return undefined;
}

export function virtualModulesPlugin(
  ctxOrOptions?: AngularBuildContext | VirtualModulesPluginOptions,
): Plugin {
  const sharedCtx = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions
    : undefined;
  const standaloneJit = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions.options.jit
    : (ctxOrOptions?.jit ?? false);
  const allowedVirtualRawPaths =
    sharedCtx?.virtualRawPaths ?? new Set<string>();
  let localConfig: ResolvedConfig | undefined;

  return {
    name: '@analogjs/vite-plugin-angular:virtual-modules',
    enforce: 'pre',
    configResolved(config) {
      localConfig = config;
      sharedCtx?.setResolvedConfig(config);
    },
    configureServer(server) {
      const onUnlink = (file: string) => {
        allowedVirtualRawPaths.delete(normalizePath(resolve(file)));
      };
      server.watcher.on('unlink', onUnlink);
      server.httpServer?.once('close', () => {
        server.watcher.off('unlink', onUnlink);
        allowedVirtualRawPaths.clear();
      });
    },
    resolveId: {
      filter: {
        id: RESOLVE_ANGULAR_VIRTUAL_ID_RE,
      },
      handler(id, importer) {
        return resolveAngularVirtualId(id, importer, {
          jit: sharedCtx ? sharedCtx.options.jit : standaloneJit,
          resolvedConfig: sharedCtx?.resolvedConfig ?? localConfig,
          allowedVirtualRawPaths,
        });
      },
    },
    load: {
      filter: {
        id: LOAD_ANGULAR_VIRTUAL_ID_RE,
      },
      async handler(id) {
        return loadAngularVirtualModule(
          this,
          id,
          sharedCtx?.resolvedConfig ?? localConfig,
          allowedVirtualRawPaths,
        );
      },
    },
  };
}
