import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Outlet, createFileRoute } from '@analogjs/tanstack-angular-router';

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
class PathlessLayoutComponent {}

export const Route = createFileRoute('/_pathlessLayout')({
  component: () => PathlessLayoutComponent,
});
