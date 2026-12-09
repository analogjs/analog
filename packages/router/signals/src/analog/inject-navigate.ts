import { inject, Injector } from '@angular/core';

import {
  type AnalogRoutePath,
  buildRouteLink,
  resolveScopedRoute,
  type ResolveRoutePath,
  type RouteParamsOutput,
  type RoutePathArgs,
  type RoutePathOptionsBase,
  type RouteQueryOutput,
  type ScopedRoutePathOptions,
  type ScopedRouteTarget,
} from '../../../src/lib/route-table';
import type { NavigationBehaviorOptions, UrlCreationOptions } from '../models';
import { Router } from '../router';
import { injectParams, injectQuery } from './inject-params';

/** Navigation extras; `query` and `hash` replace `queryParams` and `fragment`. */
type NavigateExtras = NavigationBehaviorOptions &
  Pick<UrlCreationOptions, 'queryParamsHandling' | 'preserveFragment'>;

type WithExtrasArgs<Args extends [options?: unknown]> = [] extends Args
  ?
      | [extras: NavigateExtras]
      | [options: Args[0] | undefined, extras: NavigateExtras]
  : [options: Args[0], extras: NavigateExtras];

type TypedNavigate = {
  <P extends AnalogRoutePath>(
    path: P,
    ...args: RoutePathArgs<P>
  ): Promise<boolean>;
  <P extends AnalogRoutePath>(
    path: P,
    ...args: WithExtrasArgs<RoutePathArgs<P>>
  ): Promise<boolean>;
};

// `params` and `query` may also be computed from the current route's values.
type WithUpdaters<From extends string, O> = {
  [K in keyof O]: K extends 'params'
    ? O[K] | ((prev: RouteParamsOutput<From>) => Exclude<O[K], undefined>)
    : K extends 'query'
      ? O[K] | ((prev: RouteQueryOutput<From>) => Exclude<O[K], undefined>)
      : O[K];
};

type ScopedNavigateArgs<From extends string, T extends string> =
  WithUpdaters<
    From,
    ScopedRoutePathOptions<From, ResolveRoutePath<From, T>>
  > extends infer O
    ? Record<never, never> extends O
      ? [options?: O]
      : [options: O]
    : never;

type ScopedNavigate<From extends AnalogRoutePath> = {
  <T extends ScopedRouteTarget<From>>(
    target: T,
    ...args: ScopedNavigateArgs<From, T>
  ): Promise<boolean>;
  <T extends ScopedRouteTarget<From>>(
    target: T,
    ...args: WithExtrasArgs<ScopedNavigateArgs<From, T>>
  ): Promise<boolean>;
};

function isRoutePathOptionsBase(value: unknown): value is RoutePathOptionsBase {
  return (
    !!value &&
    typeof value === 'object' &&
    ('params' in value || 'query' in value || 'hash' in value)
  );
}

function update<T>(value: T, current: unknown): T {
  return typeof value === 'function' ? value(current) : value;
}

/** Injects a typed navigate function. */
export function injectNavigate(): TypedNavigate;
/**
 * Injects a navigate function scoped to the current route, `from`.
 *
 * Targets may be relative (`.`, `./child`, `..`, `../sibling`). Params in the
 * leading segments the target shares with `from` default to current values.
 * `params` and `query` may be functions of the current values.
 */
export function injectNavigate<From extends AnalogRoutePath>(
  from: From,
  options?: { injector?: Injector },
): ScopedNavigate<From>;
export function injectNavigate(
  from?: string,
  options?: { injector?: Injector },
): (target: string, ...args: unknown[]) => Promise<boolean> {
  const injector = options?.injector ?? inject(Injector);
  const router = injector.get(Router);
  const currentParams = from
    ? injectParams(from as AnalogRoutePath, { injector })
    : undefined;
  const currentQuery = from
    ? injectQuery(from as AnalogRoutePath, { injector })
    : undefined;

  return (target: string, ...args: unknown[]): Promise<boolean> => {
    let navOptions: RoutePathOptionsBase | undefined;
    let extras: NavigateExtras | undefined;

    if (args.length > 1) {
      navOptions = args[0] as RoutePathOptionsBase | undefined;
      extras = args[1] as NavigateExtras | undefined;
    } else if (args.length === 1) {
      if (isRoutePathOptionsBase(args[0])) {
        navOptions = args[0];
      } else {
        extras = args[0] as NavigateExtras;
      }
    }

    let path = target;
    if (from && currentParams && currentQuery) {
      const params = currentParams();
      ({ path, options: navOptions } = resolveScopedRoute(
        from,
        target,
        params,
        {
          ...navOptions,
          params: update(navOptions?.params, params),
          query: update(navOptions?.query, currentQuery()),
        },
      ));
    }
    const link = buildRouteLink(path, navOptions);
    return router.navigate(link.path, {
      ...extras,
      queryParams: link.queryParams,
      fragment: link.fragment,
    });
  };
}
