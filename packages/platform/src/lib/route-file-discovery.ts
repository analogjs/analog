import { convertPathToPattern, globSync } from 'tinyglobby';
import { isAbsolute, resolve } from 'node:path';
import { normalizePath, searchForWorkspaceRoot } from 'vite';

const escapeDir = (dir: string) => convertPathToPattern(normalizePath(dir));
const pageGlobs = (dir: string): string[] => {
  const base = escapeDir(dir);
  return [`${base}/**/*.page.ts`, `${base}/**/*.page.tsrx`];
};
const contentGlob = (dir: string) => `${escapeDir(dir)}/**/*.md`;
const serverGlob = (dir: string) => `${escapeDir(dir)}/**/*.server.ts`;

export interface RouteFileDiscoveryOptions {
  root: string;
  workspaceRoot: string;
  additionalPagesDirs: readonly string[];
  additionalContentDirs: readonly string[];
}

export interface RouteDiscoveryRootsOptions {
  root?: string;
  workspaceRoot?: string;
}

export interface ResolvedRouteDiscoveryRoots {
  root: string;
  workspaceRoot: string;
}

function normalizeDir(dir: string): string {
  const normalized = normalizePath(dir);
  return normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized;
}

function isWithinDir(path: string, dir: string): boolean {
  if (dir === '/') {
    return path.startsWith('/');
  }
  return path === dir || path.startsWith(`${dir}/`);
}

export function resolveRouteDiscoveryRoots(
  options: RouteDiscoveryRootsOptions = {},
): ResolvedRouteDiscoveryRoots {
  const explicitWorkspaceRoot = options.workspaceRoot
    ? normalizeDir(resolve(options.workspaceRoot))
    : undefined;
  const root = normalizeDir(
    resolve(explicitWorkspaceRoot ?? process.cwd(), options.root ?? '.'),
  );
  const workspaceRoot =
    explicitWorkspaceRoot ??
    normalizeDir(
      process.env['NX_WORKSPACE_ROOT']
        ? resolve(process.env['NX_WORKSPACE_ROOT'])
        : searchForWorkspaceRoot(root),
    );

  return { root, workspaceRoot };
}

export type RouteFileKind = 'route' | 'content' | 'server';

export interface RouteFileDiscovery {
  getRouteFiles(): string[];
  getContentFiles(): string[];
  /** `server` marks page `.server.ts` files, which affect `load` types only. */
  getDiscoveredFileKind(path: string): RouteFileKind | null;
  updateDiscoveredFile(path: string, event: 'add' | 'change' | 'unlink'): void;
  /**
   * Returns true if the normalized filename was discovered from an app-local
   * glob (under the configured root) rather than from an additional directory.
   *
   * Used by collision priority to prefer app-local routes over shared/external
   * routes based on actual configured roots instead of hard-coded path
   * substrings.
   */
  isAppLocal(normalizedFilename: string): boolean;
  reset(): void;
}

export function createRouteFileDiscovery(
  options: RouteFileDiscoveryOptions,
): RouteFileDiscovery {
  const root = normalizeDir(options.root);
  const workspaceRoot = normalizeDir(options.workspaceRoot);
  const { additionalPagesDirs, additionalContentDirs } = options;

  let routeFilesCache = new Set<string>();
  let contentFilesCache = new Set<string>();
  let appLocalFilesCache = new Set<string>();
  let initialized = false;
  const joinDir = (dir: string) => {
    const normalizedDir = normalizeDir(dir);
    if (isWithinDir(normalizedDir, workspaceRoot)) {
      return normalizedDir;
    }
    if (normalizedDir.startsWith('/')) {
      return normalizeDir(`${workspaceRoot}${normalizedDir}`);
    }
    if (isAbsolute(normalizedDir)) {
      return normalizedDir;
    }
    return normalizeDir(resolve(workspaceRoot, normalizedDir));
  };
  const additionalPagesRoots = additionalPagesDirs.map(joinDir);
  const additionalContentRoots = additionalContentDirs.map(joinDir);

  function normalizePath_(absolutePath: string): string {
    const normalized = normalizePath(absolutePath);
    if (isWithinDir(normalized, root)) {
      return root === '/' ? normalized : normalized.slice(root.length);
    }
    if (isWithinDir(normalized, workspaceRoot)) {
      return workspaceRoot === '/'
        ? normalized
        : normalized.slice(workspaceRoot.length);
    }
    return normalized;
  }

  /** Page route files: `.page.ts`, or `.page.tsrx` for TSRX components. */
  function isPageFile(path: string): boolean {
    return path.endsWith('.page.ts') || path.endsWith('.page.tsrx');
  }

  const appLocalDir = (dir: string) =>
    root === '/' ? `/${dir}` : `${root}/${dir}`;

  function getAppLocalFileKind(path: string): 'route' | 'content' | null {
    if (
      path.endsWith('.md') &&
      ['src/app/pages', 'src/content'].some((dir) =>
        isWithinDir(path, appLocalDir(dir)),
      )
    )
      return 'content';
    if (isPageFile(path) && isWithinDir(path, appLocalDir('src/app/pages')))
      return 'route';
    return null;
  }

  function getDiscoveredFileKind(path: string): RouteFileKind | null {
    const normalized = normalizePath(path);
    const localKind = getAppLocalFileKind(normalized);
    if (localKind) return localKind;
    if (
      normalized.endsWith('.md') &&
      additionalContentRoots.some((dir) => isWithinDir(normalized, dir))
    ) {
      return 'content';
    }
    if (
      isPageFile(normalized) &&
      additionalPagesRoots.some((dir) => isWithinDir(normalized, dir))
    ) {
      return 'route';
    }
    if (
      normalized.endsWith('.server.ts') &&
      [appLocalDir('src/app/pages'), ...additionalPagesRoots].some((dir) =>
        isWithinDir(normalized, dir),
      )
    ) {
      return 'server';
    }
    return null;
  }

  function scanRouteFiles(): string[] {
    const appLocalGlobs = pageGlobs(appLocalDir('src/app/pages'));
    const additionalGlobs = additionalPagesRoots.flatMap(pageGlobs);

    const appLocal = globSync(appLocalGlobs, {
      dot: true,
      absolute: true,
    }).map(normalizePath_);

    const additional = additionalGlobs.length
      ? globSync(additionalGlobs, {
          dot: true,
          absolute: true,
        }).map(normalizePath_)
      : [];

    for (const f of appLocal) {
      appLocalFilesCache.add(f);
    }

    return [...appLocal, ...additional];
  }

  function scanContentFiles(): string[] {
    const appLocalGlobs = [
      contentGlob(appLocalDir('src/app/pages')),
      contentGlob(appLocalDir('src/content')),
    ];
    const additionalGlobs = additionalContentRoots.map(contentGlob);

    const appLocal = globSync(appLocalGlobs, {
      dot: true,
      absolute: true,
    }).map(normalizePath_);

    const additional = additionalGlobs.length
      ? globSync(additionalGlobs, {
          dot: true,
          absolute: true,
        }).map(normalizePath_)
      : [];

    for (const f of appLocal) {
      appLocalFilesCache.add(f);
    }

    return [...appLocal, ...additional];
  }

  function isAppLocalByPath(absolutePath: string): boolean {
    const normalized = normalizePath(absolutePath);
    return getAppLocalFileKind(normalized) !== null;
  }

  function ensureInitialized(): void {
    if (initialized) {
      return;
    }

    routeFilesCache = new Set(scanRouteFiles());
    contentFilesCache = new Set(scanContentFiles());
    initialized = true;
  }

  return {
    getRouteFiles(): string[] {
      ensureInitialized();
      return [...routeFilesCache].sort();
    },

    getContentFiles(): string[] {
      ensureInitialized();
      return [...contentFilesCache].sort();
    },

    getDiscoveredFileKind(path: string): RouteFileKind | null {
      return getDiscoveredFileKind(path);
    },

    updateDiscoveredFile(
      path: string,
      event: 'add' | 'change' | 'unlink',
    ): void {
      ensureInitialized();
      const kind = getDiscoveredFileKind(path);
      if (!kind || kind === 'server') {
        return;
      }

      const normalizedPath = normalizePath_(path);
      const targetCache =
        kind === 'content' ? contentFilesCache : routeFilesCache;

      if (event === 'unlink') {
        targetCache.delete(normalizedPath);
        appLocalFilesCache.delete(normalizedPath);
        return;
      }

      targetCache.add(normalizedPath);
      if (isAppLocalByPath(path)) {
        appLocalFilesCache.add(normalizedPath);
      }
    },

    isAppLocal(normalizedFilename: string): boolean {
      ensureInitialized();
      return appLocalFilesCache.has(normalizedFilename);
    },

    reset(): void {
      initialized = false;
      appLocalFilesCache = new Set<string>();
    },
  };
}

export { contentGlob, pageGlobs, serverGlob };
