import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createRoute } from '@analogjs/tanstack-angular-router';
import { nestedLayoutRoute } from './nested-layout.route';

@Component({
  selector: 'app-route-a',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>I'm A!</div>`,
})
export class RouteAComponent {}

export const routeARoute = createRoute({
  getParentRoute: () => nestedLayoutRoute,
  path: '/route-a',
  component: () => RouteAComponent,
});
