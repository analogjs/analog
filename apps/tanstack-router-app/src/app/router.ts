import {
  createRouter,
  type RouterHistory,
} from 'tanstack-angular-router-experimental';
import { DefaultCatchBoundaryComponent } from './components/default-catch-boundary.component';
import { NotFoundComponent } from './components/not-found.component';
import { deferredRoute } from './routes/deferred.route';
import { indexRoute } from './routes/index.route';
import { nestedLayoutRoute } from './routes/nested-layout.route';
import { pathlessLayoutRoute } from './routes/pathless-layout.route';
import { postDeepRoute } from './routes/post-deep.route';
import { postRoute } from './routes/post.route';
import { postsIndexRoute } from './routes/posts-index.route';
import { postsRoute } from './routes/posts.route';
import { redirectRoute } from './routes/redirect.route';
import { rootRoute } from './routes/root.route';
import { routeARoute } from './routes/route-a.route';
import { routeBRoute } from './routes/route-b.route';
import { userRoute } from './routes/user.route';
import { usersIndexRoute } from './routes/users-index.route';
import { usersRoute } from './routes/users.route';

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

export const router = createAppRouter();

declare module 'tanstack-angular-router-experimental' {
  interface Register {
    router: typeof router;
  }
}
