import { computed, inject, Injector, Signal } from '@angular/core';

import type {
  AnalogRoutePath,
  RouteDataOutput,
  RouteParamsOutput,
  RouteQueryOutput,
  RouteResourcesOutput,
} from '../../../src/lib/route-table';
import { ActivatedRoute, Data } from '../models';
import type { Params } from '../url';

type InjectOptions = { injector?: Injector };

function extractCatchAllParams(
  routePath: string,
): { name: string; type: 'catchAll' | 'optionalCatchAll' }[] {
  const params: {
    name: string;
    type: 'catchAll' | 'optionalCatchAll';
  }[] = [];
  for (const segment of routePath.split('/')) {
    const optional = segment.match(/^\[\[\.\.\.([^\]]+)\]\]$/);
    const required = segment.match(/^\[\.\.\.([^\]]+)\]$/);
    if (optional) {
      params.push({ name: optional[1], type: 'optionalCatchAll' });
    } else if (required) {
      params.push({ name: required[1], type: 'catchAll' });
    }
  }
  return params;
}

function pathFromRoot(route: ActivatedRoute): ActivatedRoute[] {
  const chain: ActivatedRoute[] = [];
  for (
    let current: ActivatedRoute | null = route;
    current;
    current = current.parent
  ) {
    chain.unshift(current);
  }
  return chain;
}

/** Internal: reactive params for `route` and its ancestors, with catch-alls as arrays. */
export function readRouteParams(
  route: ActivatedRoute,
  routePath: string,
): Signal<Record<string, unknown>> {
  const ancestors = pathFromRoot(route);
  const catchAllParams = extractCatchAllParams(routePath);
  return computed(() => {
    const params: Record<string, unknown> = {};
    for (const entry of ancestors) {
      Object.assign(params, entry.params());
    }
    for (const param of catchAllParams) {
      const source = ancestors.find((entry) =>
        param.type === 'catchAll'
          ? entry.routeConfig?.path === '**'
          : !!entry.routeConfig?.matcher && entry.params()[param.name] != null,
      );
      if (source) {
        params[param.name] = [...source.url()];
      }
    }
    return params;
  });
}

function resolveArgs(
  fromOrOptions: string | InjectOptions | undefined,
  options: InjectOptions | undefined,
) {
  const typed = typeof fromOrOptions === 'string';
  const injector = (typed ? options : fromOrOptions)?.injector;
  return {
    from: typed ? fromOrOptions : '',
    route: injector ? injector.get(ActivatedRoute) : inject(ActivatedRoute),
  };
}

/** Read typed route params as a signal; catch-all segments are returned as arrays. */
export function injectParams<P extends AnalogRoutePath>(
  from: P,
  options?: InjectOptions,
): Signal<RouteParamsOutput<P>>;
/** Read all route params as a signal. */
export function injectParams(options?: InjectOptions): Signal<Params>;
/** Read a single route param by name as a signal. */
export function injectParams(
  param: string,
  options?: InjectOptions,
): Signal<string | null>;
export function injectParams(
  paramOrPathOrOptions?: string | InjectOptions,
  options?: InjectOptions,
): Signal<unknown> {
  if (typeof paramOrPathOrOptions === 'string') {
    const injector = options?.injector;
    const route = injector
      ? injector.get(ActivatedRoute)
      : inject(ActivatedRoute);
    if (paramOrPathOrOptions.startsWith('/')) {
      return readRouteParams(route, paramOrPathOrOptions);
    }
    return computed(() => {
      const value = route.params()[paramOrPathOrOptions];
      return value == null ? null : String(value);
    });
  }
  const { route } = resolveArgs(paramOrPathOrOptions, options);
  return readRouteParams(route, '');
}

/** Read typed query params as a signal. */
export function injectQuery<P extends AnalogRoutePath>(
  from: P,
  options?: InjectOptions,
): Signal<RouteQueryOutput<P>>;
/** Read untyped query params as a signal. */
export function injectQuery(
  options?: InjectOptions,
): Signal<Record<string, string | string[] | undefined>>;
export function injectQuery(
  fromOrOptions?: string | InjectOptions,
  options?: InjectOptions,
): Signal<unknown> {
  const { route } = resolveArgs(fromOrOptions, options);
  return route.queryParams;
}

/**
 * Read route data as a signal: static `routeMeta.data` and `routeMeta.resolve`
 * results from the page and its layouts, and the page's server `load` result
 * under `load`.
 */
export function injectRouteData<P extends AnalogRoutePath>(
  from: P,
  options?: InjectOptions,
): Signal<RouteDataOutput<P>>;
/** Read untyped route data as a signal. */
export function injectRouteData(options?: InjectOptions): Signal<Data>;
export function injectRouteData(
  fromOrOptions?: string | InjectOptions,
  options?: InjectOptions,
): Signal<unknown> {
  const { route } = resolveArgs(fromOrOptions, options);
  return route.data;
}

/**
 * Access route resources: returns resources defined on the route and its
 * ancestor layouts via `routeMeta.resources`. Requires `withRouterResources()`.
 */
export function injectResources<P extends AnalogRoutePath>(
  from: P,
  options?: InjectOptions,
): RouteResourcesOutput<P>;
/** Access untyped route resources. */
export function injectResources(
  options?: InjectOptions,
): RouteResourcesOutput<string>;
export function injectResources(
  fromOrOptions?: string | InjectOptions,
  options?: InjectOptions,
): unknown {
  const { route } = resolveArgs(fromOrOptions, options);
  return route.resources ?? {};
}

export { injectResources as injectRouteResources };
