import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  Link,
  Outlet,
  createFileRoute,
} from '@analogjs/tanstack-angular-router';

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
class NestedLayoutComponent {}

export const Route = createFileRoute('/_pathlessLayout/_nested-layout')({
  component: () => NestedLayoutComponent,
});
