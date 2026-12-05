import {
  computed,
  EnvironmentInjector,
  EnvironmentProviders,
  InjectionToken,
  Provider,
  Resource,
  signal,
  Signal,
  Type,
  untracked,
  WritableSignal,
} from '@angular/core';
import type { Observable } from 'rxjs';

import { convertToParamMap, ParamMap, Params, UrlTree } from './url';

export type Data = Record<string | symbol, any>;
export type ResourceResult = Record<string, Resource<unknown>>;
export interface ResourceContext {
  readonly params: Signal<Params>;
  readonly queryParams: Signal<Params>;
  readonly fragment: Signal<string | null>;
  readonly data: Signal<Data>;
  readonly resources: Signal<ResourceResult>;
}
export type MaybeAsync<T> = T | Promise<T> | Observable<T>;
export type DefaultExport<T> = { default: T };
export type QueryParamsHandling = 'merge' | 'preserve' | '';
export type OnSameUrlNavigation = 'reload' | 'ignore';
export type ParamsInheritanceStrategy = 'emptyOnly' | 'always';
export type NavigationTrigger = 'imperative' | 'popstate' | 'hashchange';

export const RouteTitleKey: unique symbol =
  /* @__PURE__ */ Symbol('RouteTitle');

export class RedirectCommand {
  constructor(
    readonly redirectTo: UrlTree,
    readonly navigationBehaviorOptions?: NavigationBehaviorOptions | undefined,
  ) {}
}

export type GuardResult = boolean | UrlTree | RedirectCommand;

export type CanMatchFn = (
  route: Route,
  segments: readonly string[],
) => MaybeAsync<GuardResult>;
export type CanActivateFn = (
  route: RouteMatch,
  url: UrlTree,
) => MaybeAsync<GuardResult>;
export type CanActivateChildFn = (
  childRoute: RouteMatch,
  url: UrlTree,
) => MaybeAsync<GuardResult>;
export type CanDeactivateFn<T = any> = (
  component: T,
  currentRoute: RouteMatch,
  nextUrl: UrlTree,
) => MaybeAsync<GuardResult>;
export type ResolveFn<T = any> = (
  route: RouteMatch,
  url: UrlTree,
) => MaybeAsync<T | RedirectCommand>;
export type RedirectFunction = (
  match: RouteMatch,
) => MaybeAsync<string | UrlTree | RedirectCommand>;
export type UrlMatcher = (
  segments: readonly string[],
  route: Route,
) => { consumed: readonly string[]; posParams?: Record<string, string> } | null;

export interface Route {
  path?: string;
  pathMatch?: 'prefix' | 'full';
  matcher?: UrlMatcher;
  component?: Type<any>;
  errorComponent?: Type<any>;
  loadComponent?: () => MaybeAsync<Type<any> | DefaultExport<Type<any>>>;
  redirectTo?: string | RedirectFunction;
  children?: Routes;
  loadChildren?: () => MaybeAsync<Routes | DefaultExport<Routes>>;
  providers?: Array<Provider | EnvironmentProviders>;
  data?: Data;
  title?: string | ResolveFn<string>;
  canMatch?: CanMatchFn[];
  canActivate?: CanActivateFn[];
  canActivateChild?: CanActivateChildFn[];
  canDeactivate?: CanDeactivateFn[];
  resolve?: Record<string | symbol, ResolveFn<any>>;
  resources?: (
    ctx: ResourceContext,
  ) => ResourceResult | Promise<ResourceResult> | void;

  [key: symbol]: any;

  /** @internal */
  _loadedComponent?: Type<any>;
  /** @internal */
  _loadedRoutes?: Routes;
  /** @internal */
  _injector?: EnvironmentInjector;
}

export type Routes = Route[];

export interface UrlCreationOptions {
  relativeTo?: ActivatedRoute | null;
  queryParams?: Params | null;
  fragment?: string;
  queryParamsHandling?: QueryParamsHandling | null;
  preserveFragment?: boolean;
}

export interface NavigationBehaviorOptions {
  skipLocationChange?: boolean;
  replaceUrl?: boolean;
  state?: Record<string, any>;
  browserUrl?: string | UrlTree;
  scroll?: 'manual' | 'after-navigation';
  onSameUrlNavigation?: OnSameUrlNavigation;
}

export interface NavigationExtras
  extends UrlCreationOptions, NavigationBehaviorOptions {}

export interface Navigation {
  readonly id: number;
  readonly initialUrl: UrlTree;
  readonly finalUrl?: UrlTree;
  readonly trigger: NavigationTrigger;
  readonly extras: NavigationExtras;
  readonly previousNavigation: Navigation | null;
  readonly abort: () => void;
}

export interface RouterConfigOptions {
  urlUpdateStrategy?: 'deferred' | 'eager';
  onSameUrlNavigation?: OnSameUrlNavigation;
  paramsInheritanceStrategy?: ParamsInheritanceStrategy;
  defaultQueryParamsHandling?: QueryParamsHandling;
  resolveNavigationPromiseOnError?: boolean;
}

export interface RouteMatch {
  readonly route: Route | null;
  readonly url: readonly string[];
  params: Params;
  readonly queryParams: Params;
  readonly fragment: string | null;
  data: Data;
  resources?: ResourceResult;
  component: Type<any> | null;
  readonly injector: EnvironmentInjector;
  readonly parent: RouteMatch | null;
  children: RouteMatch[];
  /** @internal */
  _activatedRoute?: ActivatedRoute;
}

export class ActivatedRoute {
  /** @internal */
  readonly _m: WritableSignal<RouteMatch>;
  /** @internal */
  _c: ActivatedRoute[] = [];
  /** @internal */
  _localInjector?: EnvironmentInjector;
  /** @internal */
  _ownResources?: ResourceResult;
  /** @internal */
  _ownRawResourcesSignal?: WritableSignal<ResourceResult | undefined>;
  /** @internal */
  _resourceContextSignal?: Signal<ResourceResult>;

  resources?: ResourceResult;

  declare readonly url: Signal<readonly string[]>;
  declare readonly params: Signal<Params>;
  declare readonly queryParams: Signal<Params>;
  declare readonly fragment: Signal<string | null>;
  declare readonly data: Signal<Data>;
  declare readonly title: Signal<string | undefined>;
  declare readonly paramMap: Signal<ParamMap>;
  declare readonly queryParamMap: Signal<ParamMap>;

  constructor(
    match: RouteMatch,
    readonly parent: ActivatedRoute | null = null,
  ) {
    const m = (this._m = signal(match));
    const c = <T>(fn: (v: RouteMatch) => T): Signal<T> =>
      computed(() => fn(m()));
    this.url = c((v) => v.url);
    this.params = c((v) => v.params);
    this.queryParams = c((v) => v.queryParams);
    this.fragment = c((v) => v.fragment);
    this.data = c((v) => v.data);
    this.title = c((v) => v.data[RouteTitleKey]);
    this.paramMap = c((v) => convertToParamMap(v.params));
    this.queryParamMap = c((v) => convertToParamMap(v.queryParams));
  }

  get snapshot(): RouteMatch {
    return untracked(this._m);
  }
  get routeConfig(): Route | null {
    return untracked(this._m).route;
  }
  get children(): readonly ActivatedRoute[] {
    return this._c;
  }
  get firstChild(): ActivatedRoute | null {
    return this._c[0] ?? null;
  }
  get pathSegments(): string[] {
    const out: string[] = [...this.snapshot.url];
    for (let r: ActivatedRoute | null = this.parent; r; r = r.parent) {
      out.unshift(...r.snapshot.url);
    }
    return out;
  }
}

export const EventType: {
  readonly NavigationStart: 0;
  readonly RoutesRecognized: 1;
  readonly NavigationEnd: 2;
  readonly NavigationCancel: 3;
  readonly NavigationError: 4;
  readonly NavigationSkipped: 5;
  readonly Scroll: 6;
} = {
  NavigationStart: 0,
  RoutesRecognized: 1,
  NavigationEnd: 2,
  NavigationCancel: 3,
  NavigationError: 4,
  NavigationSkipped: 5,
  Scroll: 6,
} as const;
export type EventType = (typeof EventType)[keyof typeof EventType];

export const NavigationCancellationCode: {
  readonly Redirect: 0;
  readonly SupersededByNewNavigation: 1;
  readonly GuardRejected: 2;
  readonly Aborted: 3;
  readonly NoDataFromResolver: 4;
} = {
  Redirect: 0,
  SupersededByNewNavigation: 1,
  GuardRejected: 2,
  Aborted: 3,
  NoDataFromResolver: 4,
} as const;
export type NavigationCancellationCode =
  (typeof NavigationCancellationCode)[keyof typeof NavigationCancellationCode];

export type RouterEvent =
  | {
      readonly type: typeof EventType.NavigationStart;
      readonly id: number;
      readonly url: string;
      readonly trigger: NavigationTrigger;
      readonly restoredState: any;
    }
  | {
      readonly type: typeof EventType.RoutesRecognized;
      readonly id: number;
      readonly url: string;
      readonly urlAfterRedirects: string;
      readonly root: RouteMatch;
    }
  | {
      readonly type: typeof EventType.NavigationEnd;
      readonly id: number;
      readonly url: string;
      readonly urlAfterRedirects: string;
    }
  | {
      readonly type: typeof EventType.NavigationCancel;
      readonly id: number;
      readonly url: string;
      readonly code: NavigationCancellationCode;
      readonly reason: string;
    }
  | {
      readonly type: typeof EventType.NavigationError;
      readonly id: number;
      readonly url: string;
      readonly error: unknown;
    }
  | {
      readonly type: typeof EventType.NavigationSkipped;
      readonly id: number;
      readonly url: string;
    }
  | {
      readonly type: typeof EventType.Scroll;
      readonly position: [number, number] | null;
      readonly anchor: string | null;
    };

export const ROUTES: InjectionToken<Routes[]> =
  /* @__PURE__ */ new InjectionToken<Routes[]>(
    '@analogjs/router/signals ROUTES',
  );
export const ROUTER_CONFIGURATION: InjectionToken<RouterConfigOptions> =
  /* @__PURE__ */ new InjectionToken<RouterConfigOptions>(
    '@analogjs/router/signals ROUTER_CONFIGURATION',
  );
