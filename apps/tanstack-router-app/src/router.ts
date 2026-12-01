import {
  createRouter,
  type RouterHistory,
} from '@analogjs/tanstack-angular-router';
import { DefaultCatchBoundaryComponent } from './app/components/default-catch-boundary.component';
import { NotFoundComponent } from './app/components/not-found.component';
import { routeTree } from './routeTree.gen';

export { routeTree };

export function createAppRouter(options?: { history?: RouterHistory }) {
  return createRouter({
    routeTree,
    history: options?.history,
    defaultPreload: 'intent',
    defaultErrorComponent: () => DefaultCatchBoundaryComponent,
    defaultNotFoundComponent: () => NotFoundComponent,
    scrollRestoration: true,
  });
}

export function getRouter() {
  return createAppRouter();
}

declare module '@analogjs/tanstack-angular-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
