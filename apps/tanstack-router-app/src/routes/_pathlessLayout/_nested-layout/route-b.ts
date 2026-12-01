import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-route-b',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>I'm B!</div>`,
})
class RouteBComponent {}

export const Route = createFileRoute('/_pathlessLayout/_nested-layout/route-b')(
  {
    component: () => RouteBComponent,
  },
);
