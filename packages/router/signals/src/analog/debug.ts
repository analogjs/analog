import { inject, InjectionToken } from '@angular/core';

import { ANALOG_ROUTE_FILES } from '../../../src/lib/route-files';
import { Route, ROUTES } from '../models';
import { createRoutes } from './route-builder';

export type DebugRoute = {
  path: string;
  filename: string;
  isLayout: boolean;
  children?: DebugRoute[];
};

export const DEBUG_ROUTES: InjectionToken<(Route & DebugRoute)[]> =
  /* @__PURE__ */ new InjectionToken<(Route & DebugRoute)[]>(
    '@analogjs/router/signals debug routes',
    {
      providedIn: 'root',
      factory() {
        return createRoutes(
          ANALOG_ROUTE_FILES,
          (_, loader) => loader as () => Promise<any>,
          true,
        ) as (Route & DebugRoute)[];
      },
    },
  );

export function injectDebugRoutes(): (Route & DebugRoute)[] {
  return inject(DEBUG_ROUTES);
}

export function createDebugRoutesConfig(): Route[] {
  return [
    {
      path: '__analog/routes',
      loadComponent: () => import('./debug.page'),
    },
  ];
}

export { ROUTES };
