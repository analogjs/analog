import { Location } from '@angular/common';
import {
  computed,
  DestroyRef,
  EnvironmentInjector,
  ErrorHandler,
  inject,
  Injectable,
  PendingTasks,
  runInInjectionContext,
  signal,
  Signal,
  Type,
  untracked,
} from '@angular/core';
import type { Observable } from 'rxjs';

import { matchUrl, RedirectError } from './matcher';
import {
  ActivatedRoute,
  Navigation,
  NavigationBehaviorOptions,
  NavigationExtras,
  NavigationTrigger,
  RedirectCommand,
  Route,
  RouteMatch,
  ROUTER_CONFIGURATION,
  RouterEvent,
  ROUTES,
  Routes,
  UrlCreationOptions,
} from './models';
import { OutletContext } from './outlet_context';
import {
  NavCtx,
  ROUTE_JSON_LD_KEY,
  ROUTE_META_TAGS_KEY,
  ROUTER_HOOKS,
  RouterHook,
  unwrapAsync,
  unwrapDefault,
} from './tokens';
import {
  createUrlTree,
  isUrlTree,
  parseUrl,
  serializeUrl,
  UrlTree,
} from './url';

declare const ngDevMode: boolean | undefined;

@Injectable({ providedIn: 'root' })
export class Router {
  declare readonly urlTree: Signal<UrlTree>;
  declare readonly url: Signal<string>;
  declare readonly currentNavigation: Signal<Navigation | null>;
  declare readonly isNavigating: Signal<boolean>;
  declare readonly lastNavigation: Signal<Navigation | null>;
  declare readonly lastEvent: Signal<RouterEvent | null>;
  declare readonly rootRoute: ActivatedRoute;
  declare config: Routes;
  navigated = false;

  /** @internal */
  declare _afterPreactivation?: () => Promise<void> | void;
  /** @internal */
  declare readonly _setRootComponent: (type: Type<any>) => void;
  /** @internal */
  declare readonly _emitEvent: (event: RouterEvent) => void;
  declare readonly onEvent: (
    listener: (event: RouterEvent) => void,
  ) => () => void;
  declare readonly onSettled: (listener: () => void) => () => void;
  declare readonly createUrlTree: (
    commands: readonly any[],
    extras?: UrlCreationOptions,
  ) => UrlTree;
  declare readonly initialNavigation: () => void;
  declare readonly setUpLocationChangeListener: () => void;
  declare readonly navigateByUrl: (
    url: string | UrlTree,
    extras?: NavigationBehaviorOptions,
  ) => Promise<boolean>;
  declare readonly dispose: () => void;

  declare private readonly _getEvents: () => Observable<RouterEvent>;

  constructor() {
    const loc = inject(Location);
    const env = inject(EnvironmentInjector);
    const tasks = inject(PendingTasks);
    const errorHandler = inject(ErrorHandler);
    const rootCtx = inject(OutletContext);
    const opts = inject(ROUTER_CONFIGURATION, { optional: true }) || {};
    const hooks: RouterHook[] = [
      ...(inject(ROUTER_HOOKS, { optional: true }) ?? []),
    ].sort((a, b) => (a.o ?? 0) - (b.o ?? 0));

    const evF = hooks.find((h) => h.events)?.events;
    const canMatchH = hooks.find((h) => h.canMatch)?.canMatch;
    const devWarned =
      typeof ngDevMode === 'undefined' || ngDevMode ? new Set<string>() : null;
    const enabledKinds =
      typeof ngDevMode === 'undefined' || ngDevMode
        ? new Set(hooks.map((h) => h.k).filter((k): k is number => k != null))
        : null;

    const warnOnce = (key: string, msg: string, isError = false) => {
      if (devWarned && !devWarned.has(key)) {
        devWarned.add(key);
        if (isError) console.error(msg);
        else console.warn(msg);
      }
    };

    const checkMissingFeatures = (root: RouteMatch, url: string) => {
      if (!enabledKinds) return;
      const walk = (m: RouteMatch) => {
        const r = m.route;
        if (r) {
          if (
            !enabledKinds.has(0) &&
            (r.canMatch?.length ||
              r.canActivate?.length ||
              r.canActivateChild?.length ||
              r.canDeactivate?.length)
          ) {
            warnOnce(
              'guards',
              `[Analog] Route "${url}" defines route guards, but withGuards() is not configured. Add withGuards() to provideFileRouter() / provideRouter().`,
              true,
            );
          }
          if (
            !enabledKinds.has(1) &&
            ((r.resolve &&
              (Object.keys(r.resolve).length > 0 ||
                Object.getOwnPropertySymbols(r.resolve).length > 0)) ||
              typeof r.title === 'function')
          ) {
            warnOnce(
              'resolvers',
              `[Analog] Route "${url}" defines resolvers, but withResolvers() is not configured. Add withResolvers() to provideRouter().`,
            );
          }
          if (!enabledKinds.has(3) && r.title !== undefined) {
            warnOnce(
              'title',
              `[Analog] Route "${url}" defines a title, but withTitleStrategy() is not configured. Add withTitleStrategy() to provideFileRouter() / provideRouter().`,
            );
          }
          if (
            !enabledKinds.has(11) &&
            (r.data?.[ROUTE_META_TAGS_KEY] || r.resolve?.[ROUTE_META_TAGS_KEY])
          ) {
            warnOnce(
              'meta',
              `[Analog] Route "${url}" defines routeMeta.meta, but withMetaTags() is not configured. Add withMetaTags() to provideFileRouter() / provideRouter().`,
            );
          }
          if (
            !enabledKinds.has(12) &&
            (r.data?.[ROUTE_JSON_LD_KEY] || r.resolve?.[ROUTE_JSON_LD_KEY])
          ) {
            warnOnce(
              'jsonLd',
              `[Analog] Route "${url}" defines routeMeta.jsonLd, but withJsonLd() is not configured. Add withJsonLd() to provideFileRouter() / provideRouter().`,
            );
          }
          if (!enabledKinds.has(13) && r.resources) {
            warnOnce(
              'resources',
              `[Analog] Route "${url}" defines route resources, but withRouterResources() is not configured. Add withRouterResources() to provideFileRouter() / provideRouter().`,
            );
          }
        }
        for (const c of m.children) walk(c);
      };
      walk(root);
    };

    const _tree = signal(new UrlTree());
    const _curNav = signal<Navigation | null>(null);
    const _lastNav = signal<Navigation | null>(null);
    const _lastEv = signal<RouterEvent | null>(null);

    this.urlTree = _tree.asReadonly();
    this.url = computed(() => serializeUrl(_tree()));
    this.currentNavigation = _curNav.asReadonly();
    this.isNavigating = computed(() => _curNav() !== null);
    this.lastNavigation = _lastNav.asReadonly();
    this.lastEvent = _lastEv.asReadonly();
    this.config = inject(ROUTES, { optional: true })?.flat() ?? [];

    const rootRoute = (this.rootRoute = new ActivatedRoute({
      route: null,
      url: [],
      params: {},
      queryParams: {},
      fragment: null,
      data: {},
      component: null,
      injector: env,
      parent: null,
      children: [],
    }));

    let navId = 0;
    let activeAbort: AbortController | null = null;
    let rootCmp: Type<any> | null = null;
    let disposed = false;
    let popSub: { unsubscribe(): void } | undefined;
    const settled = new Set<() => void>();
    const loaders = new WeakMap<Route, Promise<Type<any>>>();

    const notifySettled = () => {
      for (const fn of [...settled]) fn();
    };

    const updateUrl = (
      finalUrl: UrlTree,
      id: number,
      extras: NavigationExtras,
    ) => {
      const target = extras.browserUrl ?? finalUrl;
      const path = isUrlTree(target) ? serializeUrl(target) : target;
      const state = { ...extras.state, navigationId: id };
      if (loc.isCurrentPathEqualTo(path) || extras.replaceUrl) {
        loc.replaceState(path, '', state);
      } else {
        loc.go(path, '', state);
      }
    };

    const loadLazy = async (node: RouteMatch, signal: AbortSignal) => {
      const ps: Promise<void>[] = [];
      const walk = (m: RouteMatch) => {
        const r = m.route;
        if (r && !m.component && r.loadComponent) {
          if (r._loadedComponent) {
            m.component = r._loadedComponent;
          } else {
            let p = loaders.get(r);
            if (!p) {
              p = unwrapAsync<any>(
                runInInjectionContext(m.injector, () => r.loadComponent!()),
                signal,
              )
                .then((c) => (r._loadedComponent = unwrapDefault(c)))
                .finally(() => loaders.delete(r));
              loaders.set(r, p);
            }
            ps.push(
              p.then((c) => {
                m.component = c;
              }),
            );
          }
        }
        for (const c of m.children) walk(c);
      };
      walk(node);
      if (ps.length) await Promise.all(ps);
    };

    const deactivate = (route: ActivatedRoute, ctx: OutletContext | null) => {
      for (const c of route._c) {
        deactivate(c, route.snapshot.component ? (ctx?.child ?? null) : ctx);
      }
      if (route.snapshot.component && ctx) {
        ctx.outlet?.deactivate();
        ctx.route = null;
      }
      if (route._localInjector) {
        route._localInjector.destroy();
        route._localInjector = undefined;
      }
    };

    const activate = (
      curr: ActivatedRoute,
      next: RouteMatch,
      ctx: OutletContext,
    ) => {
      curr._m.set(next);
      const prev = curr._c[0] ?? null;
      const nm = next.children[0] ?? null;
      if (!nm) {
        if (prev) {
          deactivate(prev, ctx);
          curr._c = [];
        }
        return;
      }
      if (prev && prev.snapshot.route === nm.route) {
        activate(prev, nm, nm.component ? ctx.getOrCreateChild() : ctx);
        return;
      }
      if (prev) deactivate(prev, ctx);

      const nr = nm._activatedRoute ?? new ActivatedRoute(nm, curr);
      nm._activatedRoute = undefined;
      nr._m.set(nm);
      curr._c = [nr];
      if (nm.component) {
        ctx.route = nr;
        ctx.injector = nm.injector;
        ctx.outlet?.activateWith(nr, nm.injector);
        activate(nr, nm, ctx.getOrCreateChild());
      } else {
        activate(nr, nm, ctx);
      }
    };

    const exec = async (
      targetUrl: UrlTree,
      trigger: NavigationTrigger,
      restoredState: any,
      extras: NavigationExtras,
    ): Promise<boolean> => {
      const id = ++navId;
      activeAbort?.abort();
      const ac = (activeAbort = new AbortController());
      const prevTree = untracked(_tree);
      const urlStr = serializeUrl(targetUrl);
      let abortable = true;
      let finalUrl: UrlTree | undefined;

      const nav: Navigation = {
        id,
        initialUrl: targetUrl,
        get finalUrl() {
          return finalUrl;
        },
        trigger,
        extras,
        previousNavigation: untracked(_lastNav),
        abort: () => {
          if (abortable) ac.abort();
        },
      };

      const ctx: NavCtx = {
        id,
        url: targetUrl,
        urlStr,
        trigger,
        restoredState,
        currRoot: rootRoute,
        rootCtx,
        envInjector: env,
        inheritAlways:
          (opts.paramsInheritanceStrategy ?? 'always') === 'always',
        signal: ac.signal,
        unwrap: unwrapAsync,
      };

      const stale = () =>
        disposed || navId !== id || (abortable && ac.signal.aborted);
      const cancel = (code: number, reason = '') => {
        for (const h of hooks) h.onCancel?.(ctx, code, reason);
      };

      try {
        _curNav.set(nav);

        if (
          this.navigated &&
          urlStr === serializeUrl(prevTree) &&
          (extras.skipLocationChange || loc.path(true) === urlStr) &&
          (extras.onSameUrlNavigation ?? opts.onSameUrlNavigation) !== 'reload'
        ) {
          for (const h of hooks) h.onSkipped?.(ctx);
          notifySettled();
          return false;
        }

        for (const h of hooks) h.onStart?.(ctx);
        await Promise.resolve();
        if (stale()) {
          cancel(navId !== id ? 1 : 3);
          return false;
        }

        const matched = await matchUrl(
          this.config,
          targetUrl,
          env,
          rootCmp,
          ctx.inheritAlways,
          ac.signal,
          canMatchH,
          unwrapAsync,
        );
        if (stale()) {
          cancel(1);
          return false;
        }

        ctx.root = matched.root;
        ctx.finalUrl = finalUrl = matched.tree;
        ctx.finalStr = serializeUrl(matched.tree);
        if (typeof ngDevMode === 'undefined' || ngDevMode) {
          checkMissingFeatures(matched.root, ctx.finalStr);
        }

        if (opts.urlUpdateStrategy === 'eager' && !extras.skipLocationChange) {
          updateUrl(matched.tree, id, extras);
        }
        for (const h of hooks) h.onRecognized?.(ctx);

        for (const h of hooks) {
          if (h.afterMatch) {
            const ok = await h.afterMatch(ctx);
            if (stale()) {
              cancel(1);
              return false;
            }
            if (ok === false) {
              cancel(ctx.cancelCode ?? 2);
              this.navigated = true;
              loc.replaceState(serializeUrl(prevTree), '');
              notifySettled();
              return false;
            }
          }
        }

        await loadLazy(matched.root, ac.signal);
        if (stale()) {
          cancel(1);
          return false;
        }

        if (this._afterPreactivation) {
          await this._afterPreactivation();
          if (stale()) return false;
        }

        for (const h of hooks) {
          if (h.beforeActivate) {
            await h.beforeActivate(ctx);
            if (stale()) {
              cancel(1);
              return false;
            }
          }
        }

        abortable = false;
        _tree.set(matched.tree);
        if (opts.urlUpdateStrategy !== 'eager' && !extras.skipLocationChange) {
          updateUrl(matched.tree, id, extras);
        }

        activate(rootRoute, matched.root, rootCtx);
        this.navigated = true;
        _lastNav.set(nav);

        for (const h of hooks) h.afterActivate?.(ctx);
        notifySettled();
        return true;
      } catch (caught: unknown) {
        if (disposed || env.destroyed) return false;
        const err =
          caught instanceof RedirectCommand
            ? new RedirectError(
                caught.redirectTo,
                caught.navigationBehaviorOptions,
              )
            : caught;
        if (err instanceof RedirectError) {
          cancel(0);
          return exec(err.url, 'imperative', null, {
            ...extras,
            replaceUrl: extras.replaceUrl || trigger !== 'imperative',
            ...err.options,
          });
        }
        for (const h of hooks) {
          const res = h.onError?.(err, ctx);
          if (res instanceof RedirectCommand) {
            cancel(0);
            return exec(res.redirectTo, 'imperative', null, {
              ...extras,
              ...res.navigationBehaviorOptions,
            });
          }
        }
        loc.replaceState(serializeUrl(prevTree), '');
        notifySettled();
        if (opts.resolveNavigationPromiseOnError) return false;
        throw err;
      } finally {
        if (activeAbort === ac) activeAbort = null;
        if (navId === id) _curNav.set(null);
      }
    };

    const run = (
      url: UrlTree,
      trigger: NavigationTrigger,
      state: any,
      extras: NavigationExtras,
    ): Promise<boolean> => {
      if (disposed) return Promise.resolve(false);
      const doneTask = tasks.add();
      return exec(url, trigger, state, extras).finally(() =>
        queueMicrotask(doneTask),
      );
    };

    const navBrowser = async (
      url: string,
      trigger: NavigationTrigger,
      state: any,
      extras: NavigationExtras,
    ) => {
      try {
        await run(parseUrl(url), trigger, state, extras);
      } catch (e) {
        if (!disposed) errorHandler.handleError(e);
      }
    };

    this._setRootComponent = (type) => {
      rootCmp = type;
    };
    this._emitEvent = (event) => {
      _lastEv.set(event);
      evF?.emit(event);
    };
    this.onEvent = (listener) => {
      if ((typeof ngDevMode === 'undefined' || ngDevMode) && !evF) {
        warnOnce(
          'events',
          '[Analog] Subscribed to router events, but withNavigationEvents() is not configured. Add withNavigationEvents() to provideFileRouter() / provideRouter().',
        );
      }
      return evF ? evF.listen(listener) : () => undefined;
    };
    this.onSettled = (listener) => {
      settled.add(listener);
      return () => settled.delete(listener);
    };
    this._getEvents = () => {
      if (evF) return evF.asObservable();
      if (typeof ngDevMode === 'undefined' || ngDevMode) {
        warnOnce(
          'events',
          '[Analog] Subscribed to router events, but withNavigationEvents() is not configured. Add withNavigationEvents() to provideFileRouter() / provideRouter().',
        );
      }
      return {
        subscribe: () => ({ unsubscribe: () => undefined }),
      } as unknown as Observable<RouterEvent>;
    };
    this.createUrlTree = (commands, extras = {}) => {
      const curr = untracked(_tree);
      const h = extras.queryParamsHandling ?? opts.defaultQueryParamsHandling;
      const qp =
        h === 'merge'
          ? { ...curr.queryParams, ...extras.queryParams }
          : h === 'preserve'
            ? curr.queryParams
            : (extras.queryParams ?? null);
      return createUrlTree(
        extras.relativeTo ? extras.relativeTo.pathSegments : [],
        commands,
        qp,
        extras.preserveFragment ? curr.fragment : (extras.fragment ?? null),
      );
    };
    this.setUpLocationChangeListener = () => {
      popSub ??= loc.subscribe((e) => {
        if (e['type'] === 'popstate') {
          setTimeout(
            () =>
              void navBrowser(e['url']!, 'popstate', e.state, {
                replaceUrl: true,
              }),
          );
        }
      });
    };
    this.initialNavigation = () => {
      this.setUpLocationChangeListener();
      if (!navId) {
        void navBrowser(loc.path(true), 'imperative', loc.getState(), {
          replaceUrl: true,
        });
      }
    };
    this.navigateByUrl = (url, extras = {}) =>
      run(isUrlTree(url) ? url : parseUrl(url), 'imperative', null, extras);
    this.dispose = () => {
      if (disposed) return;
      disposed = true;
      activeAbort?.abort();
      popSub?.unsubscribe();
      popSub = undefined;
      evF?.clear();
      settled.clear();
    };

    inject(DestroyRef).onDestroy(this.dispose);
  }

  get events(): Observable<RouterEvent> {
    return this._getEvents();
  }

  parseUrl(url: string): UrlTree {
    return parseUrl(url);
  }

  serializeUrl(tree: UrlTree): string {
    return serializeUrl(tree);
  }

  resetConfig(config: Routes): void {
    this.config = config;
    this.navigated = false;
  }

  navigate(
    commands: readonly any[],
    extras: NavigationExtras = {},
  ): Promise<boolean> {
    return this.navigateByUrl(this.createUrlTree(commands, extras), extras);
  }
}
