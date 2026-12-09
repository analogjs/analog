import {
  EnvironmentInjector,
  inject,
  Injectable,
  Injector,
  runInInjectionContext,
} from '@angular/core';

import type { MaybeAsync, Route, Routes } from '../models';
import { Router } from '../router';
import { RouterHook, unwrapAsync, unwrapDefault } from '../tokens';

export abstract class PreloadingStrategy {
  abstract preload(
    route: Route,
    load: () => Promise<unknown>,
  ): MaybeAsync<unknown>;
}

@Injectable({ providedIn: 'root' })
export class PreloadAllModules implements PreloadingStrategy {
  preload(_route: Route, load: () => Promise<unknown>): Promise<unknown> {
    return load().catch(() => null);
  }
}

@Injectable({ providedIn: 'root' })
export class NoPreloading implements PreloadingStrategy {
  preload(_route: Route, _load: () => Promise<unknown>): Promise<null> {
    return Promise.resolve(null);
  }
}

export function createPreloadingHook(): RouterHook {
  const injector = inject(Injector);
  const envInjector = inject(EnvironmentInjector);
  const strategy = inject(PreloadingStrategy);
  const inFlight = new WeakSet<Route>();

  const preloadRoute = async (route: Route): Promise<void> => {
    if (inFlight.has(route)) return;

    const needsChildren = !!route.loadChildren && !route._loadedRoutes;
    const needsComponent = !!route.loadComponent && !route._loadedComponent;

    if (needsChildren || needsComponent) {
      inFlight.add(route);
      try {
        await unwrapAsync(
          strategy.preload(route, async () => {
            if (needsChildren && route.loadChildren && !route._loadedRoutes) {
              const loaded = await unwrapAsync<any>(
                runInInjectionContext(envInjector, () => route.loadChildren!()),
              );
              route._loadedRoutes = unwrapDefault(loaded);
            }
            if (
              needsComponent &&
              route.loadComponent &&
              !route._loadedComponent
            ) {
              const loaded = await unwrapAsync<any>(
                runInInjectionContext(envInjector, () =>
                  route.loadComponent!(),
                ),
              );
              route._loadedComponent = unwrapDefault(loaded);
            }
            return route._loadedRoutes ?? route._loadedComponent ?? null;
          }),
        );
      } catch {
        // Preloading errors are non-fatal; actual navigation will retry and report them.
      } finally {
        inFlight.delete(route);
      }
    }

    const nested = [...(route.children ?? []), ...(route._loadedRoutes ?? [])];
    for (const child of nested) {
      await preloadRoute(child);
    }
  };

  const preloadAll = (routes: Routes) => {
    void (async () => {
      for (const route of routes) {
        if (envInjector.destroyed) return;
        await preloadRoute(route);
      }
    })();
  };

  return {
    o: 20,
    afterActivate() {
      preloadAll(injector.get(Router).config);
    },
  };
}
