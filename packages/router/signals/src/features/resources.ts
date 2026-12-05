import {
  ComponentRef,
  computed,
  createEnvironmentInjector,
  DestroyRef,
  effect,
  EffectRef,
  EnvironmentInjector,
  Injector,
  ɵisInParamsFunction as isInParamsFunction,
  reflectComponentType,
  Resource,
  resourceFromSnapshots,
  ResourceParamsStatus,
  ResourceSnapshot,
  runInInjectionContext,
  signal,
  untracked,
} from '@angular/core';

import {
  ActivatedRoute,
  NavigationCancellationCode,
  ResourceContext,
  ResourceResult,
  Route,
  RouteMatch,
} from '../models';
import type { NavCtx, RouterHook } from '../tokens';

declare const ngDevMode: boolean | undefined;

export const BLOCKING_SYMBOL: unique symbol = /* @__PURE__ */ Symbol(
  typeof ngDevMode === 'undefined' || ngDevMode ? '__isBlocking' : '',
);
export const SOURCE_RESOURCE_SYMBOL: unique symbol = /* @__PURE__ */ Symbol(
  typeof ngDevMode === 'undefined' || ngDevMode ? '__sourceResource' : '',
);

export interface InternalRouterResource<T = unknown> extends Resource<T> {
  [SOURCE_RESOURCE_SYMBOL]: Resource<T>;
  [BLOCKING_SYMBOL]?: boolean;
  reload(): boolean;
}

type NavLifecycleSignal =
  | { kind: 'start' }
  | { kind: 'end' }
  | { kind: 'skipped' }
  | { kind: 'cancel'; code: number }
  | { kind: 'error' };

export function nonBlocking<T, R extends Resource<T>>(res: R): R {
  (res as unknown as InternalRouterResource<T>)[BLOCKING_SYMBOL] = false;
  return res;
}

function createTransactionalResource<T>(
  source: Resource<T>,
  injector: Injector,
  subscribeLifecycle: (fn: (ev: NavLifecycleSignal) => void) => () => void,
): InternalRouterResource<T> {
  const frozenSnapshot = signal<ResourceSnapshot<T> | null>(null);
  const isRollbackRecoveryPending = signal(false);

  const unsub = subscribeLifecycle((ev) => {
    if (ev.kind === 'start') {
      isRollbackRecoveryPending.set(false);
      if (frozenSnapshot() === null) {
        frozenSnapshot.set(source.snapshot());
      }
    } else if (ev.kind === 'end') {
      frozenSnapshot.set(null);
      isRollbackRecoveryPending.set(false);
    } else if (ev.kind === 'skipped') {
      if (frozenSnapshot() !== null) {
        isRollbackRecoveryPending.set(true);
      }
    } else if (ev.kind === 'error') {
      isRollbackRecoveryPending.set(true);
    } else if (ev.kind === 'cancel') {
      const isRollback =
        ev.code !== NavigationCancellationCode.SupersededByNewNavigation &&
        ev.code !== NavigationCancellationCode.Redirect;
      if (isRollback) {
        isRollbackRecoveryPending.set(true);
      }
    }
  });

  injector.get(DestroyRef).onDestroy(unsub);

  effect(
    () => {
      if (isRollbackRecoveryPending() && !source.isLoading()) {
        isRollbackRecoveryPending.set(false);
        frozenSnapshot.set(null);
      }
    },
    { injector },
  );

  const snapshot = computed(() => frozenSnapshot() ?? source.snapshot());
  const res = resourceFromSnapshots(
    snapshot,
  ) as unknown as InternalRouterResource<T>;

  res[SOURCE_RESOURCE_SYMBOL] = source;
  res[BLOCKING_SYMBOL] =
    (source as unknown as InternalRouterResource<T>)[BLOCKING_SYMBOL] !== false;

  res.reload = function (): boolean {
    if (frozenSnapshot() !== null) return false;
    return (source as { reload?: () => boolean }).reload?.() ?? false;
  };

  return res;
}

function initializeRouteResources(
  route: ActivatedRoute,
  parentRoute: ActivatedRoute | null,
): void {
  if (route._resourceContextSignal !== undefined) return;
  const parentContextSignal = parentRoute?._resourceContextSignal;
  if (!route.routeConfig?.resources) {
    route._resourceContextSignal = parentContextSignal;
    return;
  }
  const ownRawResources = signal<ResourceResult | undefined>(undefined);
  route._ownRawResourcesSignal = ownRawResources;
  route._resourceContextSignal = computed(() => {
    const parentResources = parentContextSignal?.();
    const ownResources = ownRawResources();
    if (ownResources === undefined) {
      if (isInParamsFunction()) {
        throw ResourceParamsStatus.LOADING;
      }
      throw new Error(
        `Router resources should be accessed inside a resource's 'params' ` +
          `(e.g. 'resource({ params: ({chain}) => chain(ctx.resources()["name"]) })').`,
      );
    }
    return {
      ...parentResources,
      ...ownResources,
    };
  });
}

function waitForResource(
  resource: InternalRouterResource,
  injector: EnvironmentInjector,
  abortSignal: AbortSignal,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const underlyingRes = resource[SOURCE_RESOURCE_SYMBOL];
    let isDestroyed = false;
    let blockingEffect: EffectRef | undefined = undefined;
    let unregisterDestroy: (() => void) | undefined = undefined;

    const cleanup = () => {
      isDestroyed = true;
      blockingEffect?.destroy();
      unregisterDestroy?.();
      abortSignal.removeEventListener('abort', onDone);
    };

    const onDone = () => {
      cleanup();
      resolve();
    };

    abortSignal.addEventListener('abort', onDone, { once: true });
    unregisterDestroy = injector.get(DestroyRef).onDestroy(onDone);

    blockingEffect = effect(
      () => {
        if (isDestroyed) return;
        const status = underlyingRes.status();
        if (status === 'error') {
          cleanup();
          reject(underlyingRes.error());
        } else if (!underlyingRes.isLoading()) {
          cleanup();
          resolve();
        }
      },
      { injector, manualCleanup: true },
    );
  });
}

export function createResourceOutletBindingEffects(
  componentRef: ComponentRef<unknown>,
  route: ActivatedRoute,
  isErrorComponentActive?: boolean,
): { createdEffects: EffectRef[]; handledKeys: string[] } {
  const createdEffects: EffectRef[] = [];
  const handledKeys: string[] = [];
  const mirror = reflectComponentType(componentRef.componentType);
  const resources = route.resources;
  if (!mirror || !resources) {
    return { createdEffects, handledKeys };
  }

  for (const { templateName } of mirror.inputs) {
    if (isErrorComponentActive && templateName === 'error') continue;
    const resource = resources[templateName];
    if (!resource || !(resource as InternalRouterResource)[BLOCKING_SYMBOL]) {
      continue;
    }

    componentRef.setInput(templateName, untracked(resource.value));
    const effectRef = effect(
      () => {
        componentRef.setInput(templateName, resource.value());
      },
      { injector: componentRef.injector },
    );
    createdEffects.push(effectRef);
    handledKeys.push(templateName);
  }

  return { createdEffects, handledKeys };
}

export function createResourcesHook(): RouterHook {
  const lifecycleListeners = new Set<(ev: NavLifecycleSignal) => void>();
  const subscribeLifecycle = (fn: (ev: NavLifecycleSignal) => void) => {
    lifecycleListeners.add(fn);
    return () => lifecycleListeners.delete(fn);
  };
  const emitLifecycle = (ev: NavLifecycleSignal) => {
    for (const fn of [...lifecycleListeners]) fn(ev);
  };

  interface PendingTx {
    reusedPrev: Array<{ route: ActivatedRoute; prevMatch: RouteMatch }>;
    createdRoutes: ActivatedRoute[];
  }
  const pendingByNav = new Map<number, PendingTx>();

  const rollbackNav = (id: number) => {
    const tx = pendingByNav.get(id);
    if (!tx) return;
    pendingByNav.delete(id);
    for (const { route, prevMatch } of tx.reusedPrev) {
      route._m.set(prevMatch);
    }
    for (const route of tx.createdRoutes) {
      route._localInjector?.destroy();
      route._localInjector = undefined;
    }
  };

  const setupNewRouteResources = async (
    route: ActivatedRoute,
    match: RouteMatch,
    parentRoute: ActivatedRoute | null,
    resourcesFn: NonNullable<Route['resources']>,
    abortSignal: AbortSignal,
  ) => {
    let childInjector = route._localInjector;
    if (!childInjector) {
      childInjector = createEnvironmentInjector([], match.injector);
      route._localInjector = childInjector;
    }

    const context: ResourceContext = {
      params: route.params,
      queryParams: route.queryParams,
      fragment: route.fragment,
      data: route.data,
      resources:
        parentRoute?._resourceContextSignal ??
        signal<ResourceResult>({}).asReadonly(),
    };

    const raw = runInInjectionContext(childInjector, () =>
      resourcesFn(context),
    );
    const result = raw instanceof Promise ? await raw : raw;
    if (abortSignal.aborted || childInjector.destroyed) return;
    if (!result) {
      route._ownRawResourcesSignal?.set({});
      return;
    }

    const wrapped: ResourceResult = {};
    runInInjectionContext(childInjector, () => {
      for (const [key, res] of Object.entries(result)) {
        if (
          (typeof ngDevMode === 'undefined' || ngDevMode) &&
          (!res ||
            typeof res !== 'object' ||
            typeof (res as Partial<Resource<unknown>>).snapshot !== 'function')
        ) {
          throw new Error(
            `Invalid resource returned for key "${key}". Expected a Resource, but got ${res === null ? 'null' : typeof res}.`,
          );
        }
        wrapped[key] = createTransactionalResource(
          res,
          childInjector!,
          subscribeLifecycle,
        );
      }
    });

    route._ownResources = wrapped;
    route._ownRawResourcesSignal?.set(result);
  };

  const retryErroredResources = (route: ActivatedRoute) => {
    if (!route._ownResources) return;
    for (const r of Object.values(route._ownResources)) {
      const underlying = (r as InternalRouterResource)[SOURCE_RESOURCE_SYMBOL];
      if (underlying.status() === 'error') {
        (underlying as Partial<InternalRouterResource>).reload?.();
      }
    }
  };

  return {
    o: 4,
    k: 13,
    onStart() {
      emitLifecycle({ kind: 'start' });
    },
    onSkipped() {
      emitLifecycle({ kind: 'skipped' });
    },
    async afterMatch(ctx: NavCtx): Promise<void> {
      const { root, currRoot, signal: abortSignal, id } = ctx;
      if (!root || abortSignal.aborted) return;

      const tx: PendingTx = { reusedPrev: [], createdRoutes: [] };
      pendingByNav.set(id, tx);

      const pairs: Array<{
        match: RouteMatch;
        route: ActivatedRoute;
        parentRoute: ActivatedRoute | null;
        isNew: boolean;
      }> = [];

      const align = (
        curr: ActivatedRoute | null,
        match: RouteMatch,
        parentRoute: ActivatedRoute | null,
        isRoot: boolean,
      ) => {
        let route: ActivatedRoute;
        let isNew = false;

        if (isRoot && curr) {
          route = curr;
        } else if (curr && curr.snapshot.route === match.route) {
          route = curr;
          tx.reusedPrev.push({ route, prevMatch: route.snapshot });
          route._m.set(match);
        } else {
          route = new ActivatedRoute(match, parentRoute);
          match._activatedRoute = route;
          tx.createdRoutes.push(route);
          isNew = true;
        }

        pairs.push({ match, route, parentRoute, isNew });

        const nextChild = match.children[0] ?? null;
        if (nextChild) {
          const prevChild = isNew ? null : (route._c[0] ?? null);
          align(prevChild, nextChild, route, false);
        }
      };

      align(currRoot, root, null, true);

      const setupPromises: Promise<void>[] = [];
      for (const { match, route, parentRoute, isNew } of pairs) {
        if (
          route.routeConfig?.resources !== undefined ||
          parentRoute?._resourceContextSignal !== undefined
        ) {
          initializeRouteResources(route, parentRoute);
        }
        const resourcesFn = route.routeConfig?.resources;
        if (!resourcesFn) continue;
        if (isNew) {
          setupPromises.push(
            setupNewRouteResources(
              route,
              match,
              parentRoute,
              resourcesFn,
              abortSignal,
            ),
          );
        } else {
          retryErroredResources(route);
        }
      }

      await Promise.all(setupPromises);
      if (abortSignal.aborted) return;

      const blockingPromises: Promise<void>[] = [];
      for (const { match, route, parentRoute } of pairs) {
        if (route._resourceContextSignal) {
          route.resources ??= {
            ...parentRoute?.resources,
            ...route._ownResources,
          };
          match.resources = route.resources;
          if (route._ownResources && route._localInjector) {
            for (const res of Object.values(route._ownResources)) {
              const internalRes = res as InternalRouterResource;
              if (internalRes[BLOCKING_SYMBOL] !== false) {
                blockingPromises.push(
                  waitForResource(
                    internalRes,
                    route._localInjector,
                    abortSignal,
                  ),
                );
              }
            }
          }
        }
      }

      await Promise.all(blockingPromises);
    },
    afterActivate(ctx: NavCtx) {
      pendingByNav.delete(ctx.id);
      emitLifecycle({ kind: 'end' });
    },
    onCancel(ctx: NavCtx, code: number) {
      rollbackNav(ctx.id);
      emitLifecycle({ kind: 'cancel', code });
    },
    onError(_err: unknown, ctx: NavCtx) {
      rollbackNav(ctx.id);
      emitLifecycle({ kind: 'error' });
    },
  };
}
