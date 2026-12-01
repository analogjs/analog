import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  Link,
  Outlet,
  createFileRoute,
} from '@analogjs/tanstack-angular-router';
import { fetchUsers } from '../app/utils/users';

export const Route = createFileRoute('/users')({
  loader: () => fetchUsers(),
  component: () => UsersComponent,
});

@Component({
  selector: 'app-users',
  imports: [Link, Outlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2 flex gap-2">
      <ul class="list-disc pl-4">
        @for (user of usersWithMissing(); track user.id) {
          <li class="whitespace-nowrap">
            <a
              [link]="{ to: '/users/$userId', params: { userId: user.userId } }"
              linkActive="text-black font-bold"
              class="block py-1 text-blue-800 hover:text-blue-600"
            >
              <div>{{ user.name }}</div>
            </a>
          </li>
        }
      </ul>
      <hr />
      <outlet />
    </div>
  `,
})
class UsersComponent {
  private readonly users = Route.loaderData();
  protected readonly usersWithMissing = computed(() => [
    ...(this.users() ?? []).map((user) => ({
      ...user,
      userId: String(user.id),
    })),
    {
      id: 'i-do-not-exist',
      userId: 'i-do-not-exist',
      name: 'Non-existent User',
      email: '',
    },
  ]);
}
