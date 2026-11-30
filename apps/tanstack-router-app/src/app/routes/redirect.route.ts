import { createRoute, redirect } from '@analogjs/tanstack-angular-router';
import { rootRoute } from './root.route';

export const redirectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/redirect',
  beforeLoad: () => {
    throw redirect({
      to: '/posts',
    });
  },
});
