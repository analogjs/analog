import { InjectionToken, runInInjectionContext } from '@angular/core';
import { BaseRootRoute, BaseRoute, BaseRouteApi } from '@tanstack/router-core';
import { loaderData, loaderData$ } from './loader-data';
import { loaderDeps, loaderDeps$ } from './loader-deps';
import { match, match$ } from './match';
import { params, params$ } from './params';
import { routeContext, routeContext$ } from './route-context';
import { search, search$ } from './search';

import type { Provider, Type } from '@angular/core';
import type {
  AnyContext,
  AnyRoute,
  AnyRouter,
  ConstrainLiteral,
  ErrorComponentProps,
  NotFoundRouteProps,
  Register,
  ResolveFullPath,
  ResolveId,
  ResolveParams,
  RootRouteId,
  RootRouteOptions,
  RouteConstraints,
  RouteIds,
  RouteOptions,
} from '@tanstack/router-core';
import type { RegisteredRouter } from './register';
import type { LoaderDataRoute } from './loader-data';
import type { LoaderDepsRoute } from './loader-deps';
import type { MatchRoute } from './match';
import type { ParamsRoute } from './params';
import type { RouteContextRoute } from './route-context';
import type { SearchRoute } from './search';

import type { AsyncRouteComponent } from './lazy-route-component';

declare module '@tanstack/router-core' {
  export interface UpdatableRouteOptionsExtensions {
    component?: AsyncRouteComponent | (() => RouteComponent);
    errorComponent?:
      | false
      | null
      | AsyncRouteComponent
      | (() => RouteComponent);
    notFoundComponent?: AsyncRouteComponent | (() => RouteComponent);
    pendingComponent?: AsyncRouteComponent | (() => RouteComponent);
    providers?: Array<Provider>;
  }

  export interface RouteExtensions<
    TId extends string,
    TFullPath extends string,
  > {
    match$: MatchRoute<true, TId>;
    match: MatchRoute<false, TId>;
    routeContext$: RouteContextRoute<true, TId>;
    routeContext: RouteContextRoute<false, TId>;
    search$: SearchRoute<true, TId>;
    search: SearchRoute<false, TId>;
    params$: ParamsRoute<true, TId>;
    params: ParamsRoute<false, TId>;
    loaderDeps$: LoaderDepsRoute<true, TId>;
    loaderDeps: LoaderDepsRoute<false, TId>;
    loaderData$: LoaderDataRoute<true, TId>;
    loaderData: LoaderDataRoute<false, TId>;
  }
}

export const ERROR_COMPONENT_CONTEXT = new InjectionToken<ErrorComponentProps>(
  'ERROR_COMPONENT_CONTEXT',
);
export const NOT_FOUND_COMPONENT_CONTEXT =
  new InjectionToken<NotFoundRouteProps>('NOT_FOUND_COMPONENT_CONTEXT');

export type RouteComponent<TComponent extends object = object> =
  Type<TComponent>;

export function routeApi<
  const TId,
  TRouter extends AnyRouter = RegisteredRouter,
>(id: ConstrainLiteral<TId, RouteIds<TRouter['routeTree']>>) {
  return new RouteApi<TId, TRouter>({ id });
}

export class RouteApi<
  TId,
  TRouter extends AnyRouter = RegisteredRouter,
> extends BaseRouteApi<TId, TRouter> {
  /**
   * @deprecated Use the `getRouteApi` function instead.
   */
  constructor({ id }: { id: TId }) {
    super({ id });
  }

  match$: MatchRoute<true, TId> = (opts) =>
    match$({ ...opts, from: this.id } as any) as any;
  match: MatchRoute<false, TId> = (opts) =>
    match({ ...opts, from: this.id } as any) as any;

  routeContext$: RouteContextRoute<true, TId> = (opts) =>
    routeContext$({ ...opts, from: this.id } as unknown as any);
  routeContext: RouteContextRoute<false, TId> = (opts) =>
    routeContext({ ...opts, from: this.id } as unknown as any);

  search$: SearchRoute<true, TId> = (opts) =>
    search$({ ...opts, from: this.id } as any) as any;
  search: SearchRoute<false, TId> = (opts) =>
    search({ ...opts, from: this.id } as any) as any;

  params$: ParamsRoute<true, TId> = (opts) =>
    params$({ ...opts, from: this.id } as any) as any;
  params: ParamsRoute<false, TId> = (opts) =>
    params({ ...opts, from: this.id } as any) as any;

  loaderDeps$: LoaderDepsRoute<true, TId> = (opts) =>
    loaderDeps$({ ...opts, from: this.id } as any);
  loaderDeps: LoaderDepsRoute<false, TId> = (opts) =>
    loaderDeps({ ...opts, from: this.id, strict: false } as any);

  loaderData$: LoaderDataRoute<true, TId> = (opts) =>
    loaderData$({ ...opts, from: this.id } as any);
  loaderData: LoaderDataRoute<false, TId> = (opts) =>
    loaderData({ ...opts, from: this.id, strict: false } as any);
}

export class Route<
  in out TParentRoute extends RouteConstraints['TParentRoute'] = AnyRoute,
  in out TPath extends RouteConstraints['TPath'] = '/',
  in out TFullPath extends RouteConstraints['TFullPath'] = ResolveFullPath<
    TParentRoute,
    TPath
  >,
  in out TCustomId extends RouteConstraints['TCustomId'] = string,
  in out TId extends RouteConstraints['TId'] = ResolveId<
    TParentRoute,
    TCustomId,
    TPath
  >,
  in out TSearchValidator = undefined,
  in out TParams = ResolveParams<TPath>,
  in out TRouterContext = AnyContext,
  in out TRouteContextFn = AnyContext,
  in out TBeforeLoadFn = AnyContext,
  in out TLoaderDeps extends Record<string, any> = {},
  in out TLoaderFn = undefined,
  in out TChildren = unknown,
  in out TFileRouteTypes = unknown,
  in out TRegister = Register,
  in out TSSR = unknown,
  in out TServerMiddlewares = unknown,
  in out THandlers = undefined,
> extends BaseRoute<
  TRegister,
  TParentRoute,
  TPath,
  TFullPath,
  TCustomId,
  TId,
  TSearchValidator,
  TParams,
  TRouterContext,
  TRouteContextFn,
  TBeforeLoadFn,
  TLoaderDeps,
  TLoaderFn,
  TChildren,
  TFileRouteTypes,
  TSSR,
  TServerMiddlewares,
  THandlers
> {
  /**
   * @deprecated Use the `createRoute` function instead.
   */
  constructor(
    options?: RouteOptions<
      TRegister,
      TParentRoute,
      TId,
      TCustomId,
      TFullPath,
      TPath,
      TSearchValidator,
      TParams,
      TLoaderDeps,
      TLoaderFn,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TSSR,
      TServerMiddlewares,
      THandlers
    >,
  ) {
    super(options);
  }

  match$: MatchRoute<true, TId> = (opts) =>
    match$({ ...opts, from: this.id } as any) as any;
  match: MatchRoute<false, TId> = (opts) =>
    match({ ...opts, from: this.id } as any) as any;

  routeContext$: RouteContextRoute<true, TId> = (opts) =>
    routeContext$({ ...opts, from: this.id } as unknown as any);
  routeContext: RouteContextRoute<false, TId> = (opts) =>
    routeContext({ ...opts, from: this.id } as unknown as any);

  search$: SearchRoute<true, TId> = (opts) =>
    search$({ ...opts, from: this.id } as any) as any;
  search: SearchRoute<false, TId> = (opts) =>
    search({ ...opts, from: this.id } as any) as any;

  params$: ParamsRoute<true, TId> = (opts) =>
    params$({ ...opts, from: this.id } as any) as any;
  params: ParamsRoute<false, TId> = (opts) =>
    params({ ...opts, from: this.id } as any) as any;

  loaderDeps$: LoaderDepsRoute<true, TId> = (opts) =>
    loaderDeps$({ ...opts, from: this.id } as any);
  loaderDeps: LoaderDepsRoute<false, TId> = (opts) =>
    loaderDeps({ ...opts, from: this.id } as any);

  loaderData$: LoaderDataRoute<true, TId> = (opts) =>
    loaderData$({ ...opts, from: this.id } as any);
  loaderData: LoaderDataRoute<false, TId> = (opts) =>
    loaderData({ ...opts, from: this.id } as any);
}

export function createRoute<
  TParentRoute extends RouteConstraints['TParentRoute'] = AnyRoute,
  TPath extends RouteConstraints['TPath'] = '/',
  TFullPath extends RouteConstraints['TFullPath'] = ResolveFullPath<
    TParentRoute,
    TPath
  >,
  TCustomId extends RouteConstraints['TCustomId'] = string,
  TId extends RouteConstraints['TId'] = ResolveId<
    TParentRoute,
    TCustomId,
    TPath
  >,
  TSearchValidator = undefined,
  TParams = ResolveParams<TPath>,
  TRouteContextFn = AnyContext,
  TBeforeLoadFn = AnyContext,
  TLoaderDeps extends Record<string, any> = {},
  TLoaderFn = undefined,
  TChildren = unknown,
  TRegister = Register,
  TSSR = unknown,
  const TServerMiddlewares = unknown,
  THandlers = undefined,
>(
  options: RouteOptions<
    TRegister,
    TParentRoute,
    TId,
    TCustomId,
    TFullPath,
    TPath,
    TSearchValidator,
    TParams,
    TLoaderDeps,
    TLoaderFn,
    AnyContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TSSR,
    TServerMiddlewares,
    THandlers
  >,
): Route<
  TParentRoute,
  TPath,
  TFullPath,
  TCustomId,
  TId,
  TSearchValidator,
  TParams,
  AnyContext,
  TRouteContextFn,
  TBeforeLoadFn,
  TLoaderDeps,
  TLoaderFn,
  TChildren,
  unknown,
  TRegister,
  TSSR,
  TServerMiddlewares,
  THandlers
> {
  wrapRouteLifecycleFns(options);

  return new Route<
    TParentRoute,
    TPath,
    TFullPath,
    TCustomId,
    TId,
    TSearchValidator,
    TParams,
    AnyContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    TChildren,
    unknown,
    TRegister,
    TSSR,
    TServerMiddlewares,
    THandlers
  >(options);
}

export type AnyRootRoute = RootRoute<any, any, any, any, any, any, any, any>;

export function createRootRouteWithContext<TRouterContext extends {}>() {
  return <
    TRegister = Register,
    TRouteContextFn = AnyContext,
    TBeforeLoadFn = AnyContext,
    TSearchValidator = undefined,
    TLoaderDeps extends Record<string, any> = {},
    TLoaderFn = undefined,
    TSSR = unknown,
    TServerMiddlewares = unknown,
  >(
    options?: RootRouteOptions<
      TRegister,
      TSearchValidator,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TLoaderDeps,
      TLoaderFn,
      TSSR,
      TServerMiddlewares
    >,
  ) => {
    return createRootRoute<
      TRegister,
      TSearchValidator,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TLoaderDeps,
      TLoaderFn,
      TSSR,
      TServerMiddlewares
    >(options);
  };
}

export class RootRoute<
  in out TRegister = unknown,
  in out TSearchValidator = undefined,
  in out TRouterContext = {},
  in out TRouteContextFn = AnyContext,
  in out TBeforeLoadFn = AnyContext,
  in out TLoaderDeps extends Record<string, any> = {},
  in out TLoaderFn = undefined,
  in out TChildren = unknown,
  in out TFileRouteTypes = unknown,
  in out TSSR = unknown,
  in out TServerMiddlewares = unknown,
  in out THandlers = undefined,
> extends BaseRootRoute<
  TRegister,
  TSearchValidator,
  TRouterContext,
  TRouteContextFn,
  TBeforeLoadFn,
  TLoaderDeps,
  TLoaderFn,
  TChildren,
  TFileRouteTypes,
  TSSR,
  TServerMiddlewares,
  THandlers
> {
  /**
   * @deprecated `RootRoute` is now an internal implementation detail. Use `createRootRoute()` instead.
   */
  constructor(
    options?: RootRouteOptions<
      TRegister,
      TSearchValidator,
      TRouterContext,
      TRouteContextFn,
      TBeforeLoadFn,
      TLoaderDeps,
      TLoaderFn,
      TSSR,
      TServerMiddlewares,
      THandlers
    >,
  ) {
    super(options);
  }

  match$: MatchRoute<true, RootRouteId> = (opts) =>
    match$({ ...opts, from: this.id } as any) as any;
  match: MatchRoute<false, RootRouteId> = (opts) =>
    match({ ...opts, from: this.id } as any) as any;

  routeContext$: RouteContextRoute<true, RootRouteId> = (opts) =>
    routeContext$({ ...opts, from: this.id } as unknown as any);
  routeContext: RouteContextRoute<false, RootRouteId> = (opts) =>
    routeContext({ ...opts, from: this.id } as unknown as any);

  search$: SearchRoute<true, RootRouteId> = (opts) =>
    search$({ ...opts, from: this.id } as any) as any;
  search: SearchRoute<false, RootRouteId> = (opts) =>
    search({ ...opts, from: this.id } as any) as any;

  params$: ParamsRoute<true, RootRouteId> = (opts) =>
    params$({ ...opts, from: this.id } as any) as any;
  params: ParamsRoute<false, RootRouteId> = (opts) =>
    params({ ...opts, from: this.id } as any) as any;

  loaderDeps$: LoaderDepsRoute<true, RootRouteId> = (opts) =>
    loaderDeps$({ ...opts, from: this.id } as any);
  loaderDeps: LoaderDepsRoute<false, RootRouteId> = (opts) =>
    loaderDeps({ ...opts, from: this.id } as any);

  loaderData$: LoaderDataRoute<true, RootRouteId> = (opts) =>
    loaderData$({ ...opts, from: this.id } as any);
  loaderData: LoaderDataRoute<false, RootRouteId> = (opts) =>
    loaderData({ ...opts, from: this.id } as any);
}

export function createRootRoute<
  TRegister = Register,
  TSearchValidator = undefined,
  TRouterContext = {},
  TRouteContextFn = AnyContext,
  TBeforeLoadFn = AnyContext,
  TLoaderDeps extends Record<string, any> = {},
  TLoaderFn = undefined,
  TSSR = unknown,
  const TServerMiddlewares = unknown,
  THandlers = undefined,
>(
  options?: RootRouteOptions<
    TRegister,
    TSearchValidator,
    TRouterContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    TSSR,
    TServerMiddlewares,
    THandlers
  >,
): RootRoute<
  TRegister,
  TSearchValidator,
  TRouterContext,
  TRouteContextFn,
  TBeforeLoadFn,
  TLoaderDeps,
  TLoaderFn,
  unknown,
  unknown,
  TSSR,
  TServerMiddlewares,
  THandlers
> {
  if (options) {
    wrapRouteLifecycleFns(options);
  }

  return new RootRoute<
    TRegister,
    TSearchValidator,
    TRouterContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    unknown,
    unknown,
    TSSR,
    TServerMiddlewares,
    THandlers
  >(options);
}

export class NotFoundRoute<
  TParentRoute extends AnyRootRoute,
  TRouterContext = AnyContext,
  TRouteContextFn = AnyContext,
  TBeforeLoadFn = AnyContext,
  TSearchValidator = undefined,
  TLoaderDeps extends Record<string, any> = {},
  TLoaderFn = undefined,
  TChildren = unknown,
> extends Route<
  TParentRoute,
  '/404',
  '/404',
  '404',
  '404',
  TSearchValidator,
  {},
  TRouterContext,
  TRouteContextFn,
  TBeforeLoadFn,
  TLoaderDeps,
  TLoaderFn,
  TChildren
> {
  constructor(
    options: Omit<
      RouteOptions<
        Register,
        TParentRoute,
        string,
        string,
        string,
        string,
        TSearchValidator,
        {},
        TLoaderDeps,
        TLoaderFn,
        TRouterContext,
        TRouteContextFn,
        TBeforeLoadFn
      >,
      | 'caseSensitive'
      | 'parseParams'
      | 'stringifyParams'
      | 'path'
      | 'id'
      | 'params'
    >,
  ) {
    super({
      ...(options as any),
      id: '404',
    });
  }
}

const RUN_IN_SERVER_INJECTION_CONTEXT_SYMBOL = Symbol.for(
  '@analogjs/tanstack-angular-start/runInInjectionContext',
);

type ServerInjectionContextRunner = <T>(fn: () => T) => T;

function wrapServerHandlerRecord(handlers: Record<string, unknown>) {
  const wrapped: Record<string, unknown> = {};
  for (const [method, entry] of Object.entries(handlers)) {
    if (typeof entry === 'function') {
      wrapped[method] = runFnInInjectionContext(
        entry as (...args: Array<any>) => any,
      );
    } else if (
      entry &&
      typeof entry === 'object' &&
      typeof (entry as { handler?: unknown }).handler === 'function'
    ) {
      wrapped[method] = {
        ...entry,
        handler: runFnInInjectionContext(
          (entry as { handler: (...args: Array<any>) => any }).handler,
        ),
      };
    } else {
      wrapped[method] = entry;
    }
  }
  return wrapped;
}

function wrapServerHandlers(handlers: unknown): unknown {
  if (typeof handlers === 'function') {
    const originalFactory = handlers as (...args: Array<any>) => any;
    return (...args: Array<any>) => {
      const result = originalFactory(...args);
      if (result && typeof result === 'object') {
        return wrapServerHandlerRecord(result as Record<string, unknown>);
      }
      return result;
    };
  }
  if (handlers && typeof handlers === 'object') {
    return wrapServerHandlerRecord(handlers as Record<string, unknown>);
  }
  return handlers;
}

function wrapRouteLifecycleFns(options: {
  loader?: unknown;
  shouldReload?: unknown;
  beforeLoad?: unknown;
  server?: unknown;
}) {
  if (options.loader && typeof options.loader === 'function') {
    options.loader = runFnInInjectionContext(
      options.loader as (...args: Array<any>) => any,
    );
  }

  if (options.shouldReload && typeof options.shouldReload === 'function') {
    options.shouldReload = runFnInInjectionContext(
      options.shouldReload as (...args: Array<any>) => any,
    );
  }

  if (options.beforeLoad && typeof options.beforeLoad === 'function') {
    options.beforeLoad = runFnInInjectionContext(
      options.beforeLoad as (...args: Array<any>) => any,
    );
  }

  if (
    options.server &&
    typeof options.server === 'object' &&
    'handlers' in options.server &&
    options.server.handlers
  ) {
    options.server = {
      ...options.server,
      handlers: wrapServerHandlers(options.server.handlers),
    };
  }
}

function runFnInInjectionContext<TFn extends (...args: Array<any>) => any>(
  fn: TFn,
) {
  const originalFn = fn;
  return (...args: Parameters<TFn>) => {
    const firstArg = args[0];
    const getRouteInjector = firstArg?.context?.getRouteInjector;
    if (typeof getRouteInjector === 'function') {
      const routeInjector = getRouteInjector(
        firstArg.route?.id || firstArg.location?.href,
      );
      return runInInjectionContext(
        routeInjector,
        originalFn.bind(null, ...args),
      );
    }

    const runInServerContext = (
      globalThis as Record<symbol, ServerInjectionContextRunner | undefined>
    )[RUN_IN_SERVER_INJECTION_CONTEXT_SYMBOL];
    if (typeof runInServerContext === 'function') {
      return runInServerContext(() => originalFn(...args));
    }

    return originalFn(...args);
  };
}
