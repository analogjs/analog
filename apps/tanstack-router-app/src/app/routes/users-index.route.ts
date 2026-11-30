import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createRoute } from '@analogjs/tanstack-angular-router';
import { usersRoute } from './users.route';

@Component({
  selector: 'app-users-index',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      Select a user or
      <a href="/api/users" class="text-blue-800 hover:text-blue-600 underline">
        view as JSON
      </a>
    </div>
  `,
})
export class UsersIndexComponent {}

export const usersIndexRoute = createRoute({
  getParentRoute: () => usersRoute,
  path: '/',
  component: () => UsersIndexComponent,
});
