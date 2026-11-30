import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Outlet, createRoute } from 'tanstack-angular-router-experimental';
import { rootRoute } from './root.route';

@Component({
  selector: 'app-pathless-layout',
  imports: [Outlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2">
      <div class="border-b">I'm a layout</div>
      <div>
        <outlet />
      </div>
    </div>
  `,
})
export class PathlessLayoutComponent {}

export const pathlessLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_pathlessLayout',
  component: () => PathlessLayoutComponent,
});
