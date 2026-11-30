import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  Link,
  Outlet,
  createRoute,
} from 'tanstack-angular-router-experimental';
import { pathlessLayoutRoute } from './pathless-layout.route';

@Component({
  selector: 'app-nested-layout',
  imports: [Link, Outlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <div>I'm a nested layout</div>
      <div class="flex gap-2 border-b">
        <a link="/route-a" linkActive="font-bold">Go to route A</a>
        <a link="/route-b" linkActive="font-bold">Go to route B</a>
      </div>
      <div>
        <outlet />
      </div>
    </div>
  `,
})
export class NestedLayoutComponent {}

export const nestedLayoutRoute = createRoute({
  getParentRoute: () => pathlessLayoutRoute,
  id: '_nested-layout',
  component: () => NestedLayoutComponent,
});
