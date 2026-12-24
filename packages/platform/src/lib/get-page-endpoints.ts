import { join, relative, resolve } from 'node:path';
import { globSync } from 'tinyglobby';
import { normalizePath } from 'vite';
import { serverGlob } from './route-file-discovery.js';

type GetPageEndpointsArgs = {
  workspaceRoot: string;
  sourceRoot: string;
  rootDir: string;
  additionalPagesDirs?: string[];
};

export type PageEndpoint = {
  /** Absolute path to the page's `.server.ts` file. */
  file: string;
  /** Route relative to the endpoint root, e.g. `/pages/users/:id`. */
  route: string;
};

/**
 * Discovers server-side page endpoints: every `.server.ts` file under
 * `app/pages/**` and any additional pages directories, mapped to a route
 * pattern. Servers mount them under their own prefix.
 *
 * Route transformation examples:
 * - index.server.ts → /pages/index
 * - users/[id].server.ts → /pages/users/:id
 * - products/[...slug].server.ts → /pages/products/**:slug
 * - (auth)/login.server.ts → /pages/-auth-/login
 */
export function getPageEndpoints({
  workspaceRoot,
  sourceRoot,
  rootDir,
  additionalPagesDirs,
}: GetPageEndpointsArgs): PageEndpoint[] {
  const root = normalizePath(resolve(workspaceRoot, rootDir));

  const endpointFiles: string[] = globSync(
    [
      serverGlob(join(root, sourceRoot, 'app/pages')),
      ...(additionalPagesDirs || []).map((dir) =>
        serverGlob(join(workspaceRoot, dir)),
      ),
    ],
    { dot: true, absolute: true },
  );

  // The router builds endpoint URLs from paths relative to the app, or to the
  // workspace for files outside of it. Use the same base here, otherwise a
  // parent directory like `/home/me/pages-demo` is taken for the pages directory.
  const toRelativePath = (file: string) => {
    const path = relative(root, file);
    const isOutsideRoot = /^\.\.(?:[\\/]|$)/.test(path);
    return `/${normalizePath(isOutsideRoot ? relative(workspaceRoot, file) : path)}`;
  };

  return endpointFiles.map((file) => ({
    file,
    route: toRelativePath(file)
      .replace(/^(.*?)\/pages/, '/pages')
      .replace(/\.server\.ts$/, '')
      .replace(/\[\.{3}(.+)\]/g, '**:$1')
      .replace(/\[\.{3}(\w+)\]/g, '**:$1')
      // Expand dot-delimited segments before rewriting `(group)` segments so
      // dot-delimited route groups like `foo.(group)` and `(a).(b)` match
      // `@analogjs/router`.
      .replace(/\./g, '/')
      // Strip Angular Router group syntax `(group)` from any segment, not
      // just trailing ones. Routes like `(auth)/login.server.ts` need to
      // become `/-auth-/login`, otherwise the literal parens leak through
      // and the endpoint is mounted under an invalid path.
      .replace(/\/\(([^/]+)\)/g, '/-$1-')
      .replace(/\[(\w+)\]/g, ':$1'),
  }));
}
