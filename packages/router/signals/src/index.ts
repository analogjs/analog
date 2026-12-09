export { injectDebugRoutes, type DebugRoute } from './analog/debug';
export {
  FormAction,
  type FormActionState,
} from './analog/form-action.directive';
export {
  injectLoad,
  injectLoadData,
  type LoadDataResult,
} from './analog/inject-load';
export {
  injectParams,
  injectQuery,
  injectResources,
  injectRouteData,
  injectRouteResources,
} from './analog/inject-params';
export { injectNavigate } from './analog/inject-navigate';
export { LinkTo, type LinkToInput } from './analog/link-to.directive';
export {
  toRoute,
  type AnalogRoutePath,
  type AnalogRouteTable,
  type AnalogRouteWithLoad,
  type RouteDataOutput,
  type RouteLinkResult,
  type RouteLoadOutput,
  type RouteParamsOutput,
  type RoutePathOptions,
  type RouteQueryOutput,
  type RouteResourcesOutput,
} from '../../src/lib/route-table';
export {
  isJsonLdObject,
  normalizeJsonLd,
  ROUTE_JSON_LD_KEY,
  serializeJsonLd,
  type AnalogJsonLdDocument,
  type JsonLd,
  type JsonLdObject,
} from './analog/json-ld';
export { ROUTE_META_TAGS_KEY, type MetaTag } from './analog/meta-tags';
export type { PageServerLoad } from '../../src/lib/route-types';
export { requestContextInterceptor } from '../../src/lib/request-context';
export {
  issuesToFieldErrors,
  issuesToFormErrors,
  issuePathToFieldName,
  type ValidationFieldErrors,
} from '../../src/lib/validation-errors';
export {
  injectServerFn,
  injectServerFnMutation,
  provideServerFnClient,
  ServerFnClient,
} from '../../src/lib/server-fn/inject-server-fn';
export {
  createServerFnRef,
  type ServerFnRefConfig,
} from '../../src/lib/server-fn/server-fn-ref';
export {
  SERVER_FN_DISPATCHER,
  type ServerFnDispatcher,
} from '../../src/lib/server-fn/dispatcher';
export type {
  ServerFn,
  ServerFnConfig,
  ServerFnContext,
  ServerFnDef,
  ServerFnHandler,
  ServerFnMethod,
  ServerFnResult,
  StandardSchemaV1,
} from '../../src/lib/server-fn/types';
export type {
  DefaultRouteMeta,
  LoadResult,
  RedirectRouteMeta,
  RouteExport,
  RouteMeta,
} from './analog/models';
export {
  provideFileRouter,
  withExtraRoutes,
} from './analog/provide-file-router';
export { withRequestContext } from './analog/request-context';
export {
  createRoutes,
  injectRouteEndpointURL,
  toRouteConfig,
  type RouteModuleFactory,
  type RouteModuleResolver,
} from './analog/route-builder';
export { RouterLink, RouterLinkActive, RouterOutlet } from './directives';
export type { ErrorBoundaryOptions } from './features/error_boundary';
export type { ComponentInputBindingOptions } from './features/input_binding';
export {
  NoPreloading,
  PreloadAllModules,
  PreloadingStrategy,
} from './features/preloading';
export { nonBlocking } from './features/resources';
export type { InMemoryScrollingOptions } from './features/scrolling';
export { DefaultTitleStrategy, TitleStrategy } from './features/title';
export type {
  ViewTransitionInfo,
  ViewTransitionsFeatureOptions,
} from './features/view_transition';
export {
  ActivatedRoute,
  EventType,
  NavigationCancellationCode,
  RedirectCommand,
  ROUTER_CONFIGURATION,
  ROUTES,
  RouteTitleKey,
  type CanActivateChildFn,
  type CanActivateFn,
  type CanDeactivateFn,
  type CanMatchFn,
  type Data,
  type DefaultExport,
  type GuardResult,
  type MaybeAsync,
  type Navigation,
  type NavigationBehaviorOptions,
  type NavigationExtras,
  type NavigationTrigger,
  type OnSameUrlNavigation,
  type ParamsInheritanceStrategy,
  type QueryParamsHandling,
  type RedirectFunction,
  type ResolveFn,
  type ResourceContext,
  type ResourceResult,
  type Route,
  type RouteMatch,
  type RouterConfigOptions,
  type RouterEvent,
  type Routes,
  type UrlCreationOptions,
  type UrlMatcher,
} from './models';
export {
  provideRouter,
  RouterFeatureKind,
  withAutoCleanupInjectors,
  withComponentInputBinding,
  withDebugRoutes,
  withDebugTracing,
  withDisabledInitialNavigation,
  withEnabledBlockingInitialNavigation,
  withErrorBoundaries,
  withExperimentalAutoCleanupInjectors,
  withGuards,
  withHashLocation,
  withInMemoryScrolling,
  withJsonLd,
  withMetaTags,
  withNavigationErrorHandler,
  withNavigationEvents,
  withPreloading,
  withResolvers,
  withRouterConfig,
  withRouterResources,
  withTitleStrategy,
  withViewTransitions,
  type RouterFeature,
} from './provide_router';
export { Router } from './router';
export { ROUTER_OUTLET_DATA } from './tokens';
export {
  containsTree,
  convertToParamMap,
  createUrlTree,
  exactMatchOptions,
  isActive,
  isUrlTree,
  parseUrl,
  serializeUrl,
  subsetMatchOptions,
  UrlTree,
  type IsActiveMatchOptions,
  type ParamMap,
  type Params,
} from './url';
