import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-route-a',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>I'm A!</div>`,
})
class RouteAComponent {}

export const Route = createFileRoute('/_pathlessLayout/_nested-layout/route-a')(
  {
    component: () => RouteAComponent,
  },
);
