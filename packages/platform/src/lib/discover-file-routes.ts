import {
  createRouteFileDiscovery,
  resolveRouteDiscoveryRoots,
} from './route-file-discovery.js';
import {
  generateRouteManifest,
  type RouteParamInfo,
} from './route-manifest.js';

export type DiscoveredFileRouteParam = RouteParamInfo;

export interface DiscoverFileRoutesOptions {
  /**
   * Application root directory. Relative paths resolve against `workspaceRoot`
   * (or `process.cwd()` when `workspaceRoot` is omitted).
   */
  root?: string;
  /**
   * Workspace root directory used to resolve `additionalPagesDirs` and
   * `additionalContentDirs`. Defaults to `NX_WORKSPACE_ROOT`, then Vite's
   * `searchForWorkspaceRoot(root)`.
   */
  workspaceRoot?: string;
  /**
   * Additional page directories to scan (e.g. from `discoverLibraryRoutes()`).
   * Relative paths and leading-`/` paths outside `workspaceRoot` resolve against
   * `workspaceRoot` (e.g. `/libs/shared` -> `<workspaceRoot>/libs/shared`).
   */
  additionalPagesDirs?: readonly string[];
  /** Additional content directories to scan. Uses the same path rules as `additionalPagesDirs`. */
  additionalContentDirs?: readonly string[];
}

export interface DiscoveredFileRoute {
  /** Stable structural route id preserving groups and `index` segments. */
  readonly id: string;
  /** File-route path pattern (e.g. `/`, `/info`, `/articles/[slug]`). */
  readonly fullPath: string;
  /** Normalized source path (root-relative for app files, workspace-relative for additional dirs). */
  readonly sourceFile: string;
  /** Whether the route came from a page component or Markdown content file. */
  readonly kind: 'page' | 'content';
  /** Dynamic and catch-all parameters extracted from `fullPath`. */
  readonly params: readonly DiscoveredFileRouteParam[];
  /** Whether the source file represents an index route. */
  readonly isIndex: boolean;
  /** Whether the source file represents a pathless layout route. */
  readonly isGroup: boolean;
  /** Normalized source paths of layout files wrapping this route, outermost first. */
  readonly layouts: readonly string[];
}

export interface DiscoveredFileRouteCollision {
  /** Route path pattern where the collision occurred. */
  readonly fullPath: string;
  /** Normalized source path kept based on route source precedence. */
  readonly keptFile: string;
  /** Normalized source path skipped due to the collision. */
  readonly droppedFile: string;
  /** True when both files had equal priority (the same conflict a build rejects). */
  readonly samePriority: boolean;
}

export interface DiscoveredFileRoutes {
  readonly routes: readonly DiscoveredFileRoute[];
  readonly collisions: readonly DiscoveredFileRouteCollision[];
}

/**
 * Discovers file-based page and Markdown content routes without starting Vite,
 * booting Angular, or executing page modules.
 *
 * Uses the same discovery options and app-local precedence rules as Analog's
 * typed route generator. Each call performs a fresh filesystem scan.
 *
 * @experimental
 */
export function discoverFileRoutes(
  options: DiscoverFileRoutesOptions = {},
): DiscoveredFileRoutes {
  const { root, workspaceRoot } = resolveRouteDiscoveryRoots({
    root: options.root,
    workspaceRoot: options.workspaceRoot,
  });

  const discovery = createRouteFileDiscovery({
    root,
    workspaceRoot,
    additionalPagesDirs: options.additionalPagesDirs ?? [],
    additionalContentDirs: options.additionalContentDirs ?? [],
  });

  const manifest = generateRouteManifest(
    [...discovery.getRouteFiles(), ...discovery.getContentFiles()],
    (filename) => (discovery.isAppLocal(filename) ? 0 : 1),
    { warnOnCollision: false },
  );

  const routes: DiscoveredFileRoute[] = manifest.routes.map((route) =>
    Object.freeze({
      id: route.id,
      fullPath: route.fullPath,
      sourceFile: route.filename,
      kind: route.kind,
      params: Object.freeze(route.params.map((param) => Object.freeze(param))),
      isIndex: route.isIndex,
      isGroup: route.isGroup,
      layouts: Object.freeze([...route.layouts]),
    }),
  );

  const collisions: DiscoveredFileRouteCollision[] = manifest.collisions.map(
    (collision) => Object.freeze({ ...collision }),
  );

  return Object.freeze({
    routes: Object.freeze(routes),
    collisions: Object.freeze(collisions),
  });
}
