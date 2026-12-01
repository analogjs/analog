import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';
import { NotFoundComponent } from '../app/components/not-found.component';
import { UserErrorComponent } from '../app/components/user-error.component';
import { fetchUser } from '../app/utils/users';

@Component({
  selector: 'app-user-not-found',
  imports: [NotFoundComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-not-found message="User not found" />`,
})
class UserNotFoundComponent {}

export const Route = createFileRoute('/users/$userId')({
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
class UserComponent {
  protected readonly user = Route.loaderData();
}
