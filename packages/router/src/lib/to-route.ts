import type { Resource, Signal, WritableResource } from '@angular/core';
import {
  type ActivatedRoute,
  type ActivatedRouteSnapshot,
  type Data as RouterData,
  DefaultUrlSerializer,
  type MaybeAsync,
  type Params,
  PRIMARY_OUTLET,
  type RedirectCommand,
  type Route,
  UrlSegment,
  UrlSegmentGroup,
  UrlTree,
} from '@angular/router';

import {
  type AnalogRoutePath,
  type AnalogRouteTable,
  buildRouteLink,
  type RouteLoadOutput,
  type RouteParamsOutput,
  type RoutePathArgs,
  type RoutePathOptionsBase,
  type RouteQueryOutput,
} from './route-table';

export {
  type AnalogRoutePath,
  type AnalogRouteTable,
  type AnalogRouteWithLoad,
  buildRouteLink,
  type RelativeRouteTarget,
  resolveRoutePath,
  type ResolveRoutePath,
  resolveScopedRoute,
  type RouteDataOutput,
  type RouteLinkResult,
  type RouteLoadOutput,
  type RouteParamsOutput,
  type RoutePathArgs,
  type RoutePathOptions,
  type RoutePathOptionsBase,
  type RouteQueryInput,
  type RouteQueryOutput,
  type ScopedRoutePathArgs,
  type ScopedRoutePathOptions,
  type ScopedRouteTarget,
  toRoute,
} from './route-table';

type EmptyObject = Record<never, never>;
type Simplify<T> = { [K in keyof T]: T[K] };
type Merge<A, B> = Omit<A, keyof B> & B;

// Annotating `routeMeta` as `RouteMeta` widens these objects to index signatures.
type MetaObject<T> = unknown extends T
  ? EmptyObject
  : string extends keyof NonNullable<T>
    ? Record<string, unknown>
    : NonNullable<T>;

type StaticRouteData<Meta> = Meta extends { data?: infer Data }
  ? MetaObject<Data>
  : EmptyObject;

type RouteResolvers<Meta> = Meta extends { resolve?: infer Resolvers }
  ? MetaObject<Resolvers>
  : EmptyObject;

type ResolvedRouteData<Meta> = {
  [K in keyof RouteResolvers<Meta>]: RouteResolvers<Meta>[K] extends (
    ...args: never[]
  ) => MaybeAsync<infer T>
    ? Exclude<T, RedirectCommand>
    : unknown;
};

type RouteMetaData<Meta> = Merge<
  StaticRouteData<Meta>,
  ResolvedRouteData<Meta>
>;

// Routes inherit parent data; child keys override parent keys.
type InheritedRouteData<Metas, Data = EmptyObject> = Metas extends [
  infer Meta,
  ...infer Rest,
]
  ? InheritedRouteData<
      Rest,
      Merge<
        Data,
        RouteMetaData<
          Exclude<Meta, { redirectTo: NonNullable<Route['redirectTo']> }>
        >
      >
    >
  : Data;

type RouteResourceMap<Meta> = Meta extends {
  resources?: (ctx: never) => infer R;
}
  ? Awaited<R> extends Record<PropertyKey, unknown>
    ? Awaited<R>
    : EmptyObject
  : EmptyObject;

// Routes inherit ancestor layout resources; child keys override parent keys.
type InheritedRouteResources<Metas, Resources = EmptyObject> = Metas extends [
  infer Meta,
  ...infer Rest,
]
  ? InheritedRouteResources<
      Rest,
      Merge<
        Resources,
        RouteResourceMap<
          Exclude<Meta, { redirectTo: NonNullable<Route['redirectTo']> }>
        >
      >
    >
  : Resources;

type LayoutRouteMetas<P extends keyof AnalogRouteTable> =
  AnalogRouteTable[P] extends {
    layoutRouteMeta: infer Metas extends unknown[];
  }
    ? Metas
    : [];

type PageRouteMetas<P extends keyof AnalogRouteTable> = [
  ...LayoutRouteMetas<P>,
  ...(AnalogRouteTable[P] extends { routeMeta: infer Meta } ? [Meta] : []),
];

type PageLoadData<P extends keyof AnalogRouteTable> =
  AnalogRouteTable[P] extends { load: unknown }
    ? { load: RouteLoadOutput<P> }
    : EmptyObject;

type FallbackResourceResult = Record<
  string,
  Resource<unknown> & Pick<WritableResource<unknown>, 'reload'>
>;

type PropOr<T, K extends PropertyKey, Fallback> = K extends keyof T
  ? NonNullable<T[K]>
  : Fallback;

/**
 * Expected return type of `routeMeta.resources`, matching `@angular/router`'s
 * `ResourceResult` across Angular versions with and without router resources.
 */
export type RouteResourceResult = PropOr<
  ActivatedRoute,
  'resources',
  FallbackResourceResult
>;

interface FallbackResourceContext {
  params: Signal<Params>;
  queryParams: Signal<Params>;
  fragment: Signal<string | null>;
  data: Signal<RouterData>;
  resources: Signal<RouteResourceResult>;
}

type ExtractResourceContext<T> = 'resources' extends keyof T
  ? PropOr<T, 'resources', never> extends (ctx: infer Ctx) => unknown
    ? Ctx
    : FallbackResourceContext
  : FallbackResourceContext;

type BaseResourceContext = ExtractResourceContext<Route>;

/**
 * Resources for a page route: `routeMeta.resources` results from its ancestor
 * layouts and the page, with nearer keys overriding outer keys.
 */
export type RouteResourcesOutput<P extends string> =
  P extends keyof AnalogRouteTable
    ? Simplify<InheritedRouteResources<PageRouteMetas<P>>>
    : RouteResourceResult;

/**
 * `ResourceContext` narrowed with typed `params`, `queryParams`, `data`
 * (ancestor layout data/resolvers plus the page's server `load`), and
 * `resources` (inherited ancestor layout resources) from the route table.
 */
export type RouteResourceContext<P extends string = string> = Omit<
  BaseResourceContext,
  'params' | 'queryParams' | 'data' | 'resources'
> & {
  params: Signal<
    P extends keyof AnalogRouteTable ? RouteParamsOutput<P> : Params
  >;
  queryParams: Signal<
    P extends keyof AnalogRouteTable ? RouteQueryOutput<P> : Params
  >;
  data: Signal<
    P extends keyof AnalogRouteTable
      ? Simplify<
          Omit<InheritedRouteData<LayoutRouteMetas<P>>, 'load'> &
            PageLoadData<P>
        >
      : RouterData
  >;
  resources: Signal<
    P extends keyof AnalogRouteTable
      ? Simplify<InheritedRouteResources<LayoutRouteMetas<P>>>
      : RouteResourceResult
  >;
};

/**
 * `ActivatedRouteSnapshot` narrowed with typed `params`, `queryParams`, and
 * inherited ancestor layout `data` for resolvers on `RouteMeta<P>`.
 */
export type RouteActivatedRouteSnapshot<P extends string = string> = Omit<
  ActivatedRouteSnapshot,
  'params' | 'queryParams' | 'data'
> & {
  params: P extends keyof AnalogRouteTable ? RouteParamsOutput<P> : Params;
  queryParams: P extends keyof AnalogRouteTable ? RouteQueryOutput<P> : Params;
  data: P extends keyof AnalogRouteTable
    ? Simplify<Omit<InheritedRouteData<LayoutRouteMetas<P>>, 'load'>>
    : RouterData;
};

/**
 * Builds a typed Angular `UrlTree` from a route path pattern and options.
 * Pure — does not require an injection context.
 */
export function toUrlTree<P extends AnalogRoutePath>(
  path: P,
  ...args: RoutePathArgs<P>
): UrlTree {
  const options = args[0] as RoutePathOptionsBase | undefined;
  return buildUrlTree(path as string, options);
}

/**
 * Internal: builds an Angular `UrlTree` from path and options without generic
 * constraints. Exported for direct use in tests.
 */
export function buildUrlTree(
  path: string,
  options?: RoutePathOptionsBase,
): UrlTree {
  const link = buildRouteLink(path, options);
  const segments = link.path
    .slice(1)
    .map((segment) => new UrlSegment(segment, {}));
  // Root `/` has no primary outlet child so exact UrlTree/isActive checks match router.parseUrl('/').
  const root =
    segments.length > 0
      ? new UrlSegmentGroup([], {
          [PRIMARY_OUTLET]: new UrlSegmentGroup(segments, {}),
        })
      : new UrlSegmentGroup([], {});
  const queryParams: Params = link.queryParams
    ? Object.fromEntries(
        Object.entries(link.queryParams)
          .filter(([, value]) => value != null)
          .map(([key, value]) => [
            key,
            Array.isArray(value) ? value.map(String) : String(value),
          ]),
      )
    : {};
  return new UrlTree(root, queryParams, link.fragment ?? null);
}

/** Internal URL serialization for programmatic navigation. */
export function buildUrl(path: string, options?: RoutePathOptionsBase): string {
  return new DefaultUrlSerializer().serialize(buildUrlTree(path, options));
}
