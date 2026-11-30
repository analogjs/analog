import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createRoute } from 'tanstack-angular-router-experimental';
import { rootRoute } from './root.route';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2">
      <h3>Welcome Home!!!</h3>
    </div>
  `,
})
export class HomeComponent {}

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => HomeComponent,
});
