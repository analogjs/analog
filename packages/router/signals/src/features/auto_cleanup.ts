import { inject, Injector } from '@angular/core';

import type { ActivatedRoute, Route, Routes } from '../models';
import { Router } from '../router';
import type { NavCtx, RouterHook } from '../tokens';

function collectActiveRoutes(node: ActivatedRoute, out: Set<Route>): void {
  const cfg = node.snapshot.route;
  if (cfg) out.add(cfg);
  for (const child of node._c) {
    collectActiveRoutes(child, out);
  }
}

function destroyUnusedInjectors(
  routes: Routes,
  activeRoutes: Set<Route>,
  forceDestroy: boolean,
): void {
  for (const route of routes) {
    const shouldDestroy =
      forceDestroy || (!!route._injector && !activeRoutes.has(route));

    if (route.children) {
      destroyUnusedInjectors(route.children, activeRoutes, shouldDestroy);
    }
    if (route.loadChildren && route._loadedRoutes) {
      destroyUnusedInjectors(route._loadedRoutes, activeRoutes, shouldDestroy);
    }

    if (shouldDestroy && route._injector) {
      route._injector.destroy();
      route._injector = undefined;
    }
  }
}

export function createAutoCleanupHook(): RouterHook {
  const injector = inject(Injector);

  return {
    o: 15,
    afterActivate(ctx: NavCtx): void {
      const activeRoutes = new Set<Route>();
      collectActiveRoutes(ctx.currRoot, activeRoutes);
      destroyUnusedInjectors(injector.get(Router).config, activeRoutes, false);
    },
  };
}
