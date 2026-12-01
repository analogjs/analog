import { createFileRoute, redirect } from '@analogjs/tanstack-angular-router';

export const Route = createFileRoute('/redirect')({
  beforeLoad: () => {
    throw redirect({
      to: '/posts',
    });
  },
});
