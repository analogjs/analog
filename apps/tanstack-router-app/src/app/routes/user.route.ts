import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createRoute } from 'tanstack-angular-router-experimental';
import { NotFoundComponent } from '../components/not-found.component';
import { UserErrorComponent } from '../components/user-error.component';
import { fetchUser } from '../utils/users';
import { usersRoute } from './users.route';

@Component({
  selector: 'app-user-not-found',
  imports: [NotFoundComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-not-found message="User not found" />`,
})
export class UserNotFoundComponent {}

export const userRoute = createRoute({
  getParentRoute: () => usersRoute,
  path: '$userId',
  loader: ({ params: { userId } }) => fetchUser({ data: userId }),
  errorComponent: () => UserErrorComponent,
  notFoundComponent: () => UserNotFoundComponent,
  component: () => UserComponent,
});

@Component({
  selector: 'app-user',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (user(); as currentUser) {
      <div class="space-y-2">
        <h4 class="text-xl font-bold underline">{{ currentUser.name }}</h4>
        <div class="text-sm">{{ currentUser.email }}</div>
        <div>
          <a
            [href]="'/api/users/' + currentUser.id"
            class="text-blue-800 hover:text-blue-600 underline"
          >
            View as JSON
          </a>
        </div>
      </div>
    }
  `,
})
export class UserComponent {
  protected readonly user = userRoute.loaderData();
}
