import {
  ComponentRef,
  EffectRef,
  EnvironmentInjector,
  ErrorDetails,
  InjectionToken,
  Injector,
  Signal,
} from '@angular/core';
import type { Observable } from 'rxjs';

import type { RouterOutlet } from './directives';
import type {
  ActivatedRoute,
  GuardResult,
  NavigationTrigger,
  Route,
  RouteMatch,
  RouterEvent,
} from './models';
import type { OutletContext } from './outlet_context';
import type { UrlTree } from './url';

export const unwrapDefault: <T>(m: T | { default: T }) => T = <T>(
  m: T | { default: T },
): T =>
  m && typeof m === 'object' && 'default' in m
    ? (m as { default: T }).default
    : m;

export const NO_EMISSION: unique symbol = /* @__PURE__ */ Symbol('NO_EMISSION');
export type NoEmission = typeof NO_EMISSION;

export function unwrapAsyncOrEmpty<T>(
  value: any,
  signal?: AbortSignal,
): Promise<T | NoEmission> {
  if (value != null && typeof value.subscribe === 'function') {
    if (signal?.aborted) return Promise.resolve(NO_EMISSION);
    return new Promise<T | NoEmission>((resolve, reject) => {
      let done = false;
      let sub: { unsubscribe(): void } | undefined = undefined;
      const onAbort = () => {
        if (!done) {
          done = true;
          sub?.unsubscribe();
          resolve(NO_EMISSION);
        }
      };
      const clean = () => signal?.removeEventListener('abort', onAbort);
      signal?.addEventListener('abort', onAbort, { once: true });
      sub = value.subscribe({
        next: (v: T) => {
          if (!done) {
            done = true;
            clean();
            sub?.unsubscribe();
            resolve(v);
          }
        },
        error: (e: unknown) => {
          if (!done) {
            done = true;
            clean();
            reject(e);
          }
        },
        complete: () => {
          if (!done) {
            done = true;
            clean();
            resolve(NO_EMISSION);
          }
        },
      });
      if (done) sub?.unsubscribe();
    });
  }
  return Promise.resolve(value);
}

export function unwrapAsync<T>(value: any, signal?: AbortSignal): Promise<T> {
  if (value != null && typeof value.subscribe === 'function') {
    return unwrapAsyncOrEmpty<T>(value, signal).then((v) => {
      if (v === NO_EMISSION) {
        if (signal?.aborted) return NO_EMISSION as unknown as T;
        const e = new Error('no elements in sequence');
        e.name = 'EmptyError';
        throw e;
      }
      return v;
    });
  }
  return Promise.resolve(value);
}

export interface NavCtx {
  id: number;
  url: UrlTree;
  urlStr: string;
  finalUrl?: UrlTree;
  finalStr?: string;
  trigger: NavigationTrigger;
  restoredState: any;
  root?: RouteMatch;
  currRoot: ActivatedRoute;
  rootCtx: OutletContext;
  envInjector: EnvironmentInjector;
  inheritAlways: boolean;
  signal: AbortSignal;
  unwrap: <T>(v: any, signal?: AbortSignal) => Promise<T>;
  cancelCode?: number;
}

export interface EventsFeatureImpl {
  emit(event: RouterEvent): void;
  listen(fn: (e: RouterEvent) => void): () => void;
  asObservable(): Observable<RouterEvent>;
  clear(): void;
}

export interface InputBinderImpl {
  bind(outlet: RouterOutlet, injector: Injector): void;
  unbind(outlet: RouterOutlet): void;
}

export interface TitleStrategyImpl {
  updateTitle(root: RouteMatch): void;
  buildTitle(root: RouteMatch): string | undefined;
}

export interface ScrollerFeatureImpl {
  init(): void;
  destroy(): void;
}

export interface ErrorBoundaryHandlerImpl {
  handleError(
    error: Error,
    details: ErrorDetails | undefined,
    outlet: RouterOutlet,
    route: ActivatedRoute,
    environmentInjector: EnvironmentInjector,
  ): void;
}

export interface RouterResourcesFeatureImpl {
  bindOutletResources(
    componentRef: ComponentRef<unknown>,
    route: ActivatedRoute,
    isErrorComponentActive?: boolean,
  ): { createdEffects: EffectRef[]; handledKeys: string[] };
}

export type NavigationErrorHandlerFn = (
  error: unknown,
  url: UrlTree,
) => unknown;

export interface RouterHook {
  o?: number;
  k?: number;
  events?: EventsFeatureImpl;
  canMatch?: (
    route: Route,
    segments: readonly string[],
    injector: EnvironmentInjector,
    unwrap: <T>(v: any, signal?: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ) => Promise<GuardResult>;
  onStart?: (ctx: NavCtx) => void;
  onSkipped?: (ctx: NavCtx) => void;
  onRecognized?: (ctx: NavCtx) => void;
  afterMatch?: (ctx: NavCtx) => Promise<boolean | void> | boolean | void;
  beforeActivate?: (ctx: NavCtx) => Promise<void> | void;
  afterActivate?: (ctx: NavCtx) => void;
  onCancel?: (ctx: NavCtx, code: number, reason?: string) => void;
  onError?: (err: unknown, ctx: NavCtx) => unknown;
}

export interface BootstrapDoneHandle {
  promise: Promise<void>;
  resolve: () => void;
  resolved: boolean;
}

export const ROUTER_HOOKS: InjectionToken<RouterHook[]> =
  /* @__PURE__ */ new InjectionToken<RouterHook[]>(
    '@analogjs/router/signals ROUTER_HOOKS',
  );
export const INPUT_BINDER_FEATURE: InjectionToken<InputBinderImpl> =
  /* @__PURE__ */ new InjectionToken<InputBinderImpl>(
    '@analogjs/router/signals INPUT_BINDER_FEATURE',
  );
export const ERROR_BOUNDARY_HANDLER: InjectionToken<ErrorBoundaryHandlerImpl> =
  /* @__PURE__ */ new InjectionToken<ErrorBoundaryHandlerImpl>(
    '@analogjs/router/signals ERROR_BOUNDARY_HANDLER',
  );
export const ROUTER_RESOURCES_FEATURE: InjectionToken<RouterResourcesFeatureImpl> =
  /* @__PURE__ */ new InjectionToken<RouterResourcesFeatureImpl>(
    '@analogjs/router/signals ROUTER_RESOURCES_FEATURE',
  );
export const ROUTER_OUTLET_DATA: InjectionToken<Signal<unknown | undefined>> =
  /* @__PURE__ */ new InjectionToken<Signal<unknown | undefined>>(
    '@analogjs/router/signals ROUTER_OUTLET_DATA',
  );
export const INITIAL_NAVIGATION_MODE: InjectionToken<
  'nonBlocking' | 'blocking' | 'disabled'
> = /* @__PURE__ */ new InjectionToken<'nonBlocking' | 'blocking' | 'disabled'>(
  '@analogjs/router/signals INITIAL_NAVIGATION_MODE',
);
export const BOOTSTRAP_DONE: InjectionToken<BootstrapDoneHandle> =
  /* @__PURE__ */ new InjectionToken<BootstrapDoneHandle>(
    '@analogjs/router/signals BOOTSTRAP_DONE',
  );
export const ROUTE_META_TAGS_KEY: unique symbol = /* @__PURE__ */ Symbol(
  '@analogjs/router/signals Route Meta Tags Key',
);
export const ROUTE_JSON_LD_KEY: unique symbol = /* @__PURE__ */ Symbol(
  '@analogjs/router/signals Route JSON-LD Key',
);
