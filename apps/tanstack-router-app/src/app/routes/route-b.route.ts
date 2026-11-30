import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createRoute } from '@analogjs/tanstack-angular-router';
import { nestedLayoutRoute } from './nested-layout.route';

@Component({
  selector: 'app-route-b',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>I'm B!</div>`,
})
export class RouteBComponent {}

export const routeBRoute = createRoute({
  getParentRoute: () => nestedLayoutRoute,
  path: '/route-b',
  component: () => RouteBComponent,
});
