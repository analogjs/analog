import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';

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
class UsersIndexComponent {}

export const Route = createFileRoute('/users/')({
  component: () => UsersIndexComponent,
});
