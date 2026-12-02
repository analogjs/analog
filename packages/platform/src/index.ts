import { platformPlugin } from './lib/platform-plugin.js';

export type {
  Options,
  PrerenderSitemapConfig,
  PrerenderContentFile,
  SitemapConfig,
  SitemapEntry,
  SitemapExcludeRule,
  SitemapPriority,
  SitemapRouteDefinition,
  SitemapRouteInput,
  SitemapRouteSource,
  SitemapTransform,
} from './lib/options.js';
export { discoverFileRoutes } from './lib/discover-file-routes.js';
export type {
  DiscoverFileRoutesOptions,
  DiscoveredFileRoute,
  DiscoveredFileRouteCollision,
  DiscoveredFileRouteParam,
  DiscoveredFileRoutes,
} from './lib/discover-file-routes.js';
export { discoverLibraryRoutes } from './lib/discover-library-routes.js';
export type { DiscoveredLibraryRoutes } from './lib/discover-library-routes.js';
export default platformPlugin;
