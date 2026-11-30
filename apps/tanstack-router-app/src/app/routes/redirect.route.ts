import { createRoute, redirect } from 'tanstack-angular-router-experimental';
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
