import {
  createRouter,
  type RouterHistory,
} from 'tanstack-angular-router-experimental';
import { DefaultCatchBoundaryComponent } from './app/components/default-catch-boundary.component';
import { NotFoundComponent } from './app/components/not-found.component';
import { deferredRoute } from './app/routes/deferred.route';
import { indexRoute } from './app/routes/index.route';
import { nestedLayoutRoute } from './app/routes/nested-layout.route';
import { pathlessLayoutRoute } from './app/routes/pathless-layout.route';
import { postDeepRoute } from './app/routes/post-deep.route';
import { postRoute } from './app/routes/post.route';
import { postsIndexRoute } from './app/routes/posts-index.route';
import { postsRoute } from './app/routes/posts.route';
import { redirectRoute } from './app/routes/redirect.route';
import { rootRoute } from './app/routes/root.route';
import { routeARoute } from './app/routes/route-a.route';
import { routeBRoute } from './app/routes/route-b.route';
import { userRoute } from './app/routes/user.route';
import { usersIndexRoute } from './app/routes/users-index.route';
import { usersRoute } from './app/routes/users.route';

export const routeTree = rootRoute.addChildren([
  indexRoute,
  postsRoute.addChildren([postsIndexRoute, postRoute]),
  postDeepRoute,
  usersRoute.addChildren([usersIndexRoute, userRoute]),
  pathlessLayoutRoute.addChildren([
    nestedLayoutRoute.addChildren([routeARoute, routeBRoute]),
  ]),
  deferredRoute,
  redirectRoute,
]);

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

declare module 'tanstack-angular-router-experimental' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
