import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { createRoute } from 'tanstack-angular-router-experimental';
import { personServerFn, slowServerFn } from '../utils/deferred';
import { rootRoute } from './root.route';

export const deferredRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/deferred',
  loader: async () => {
    return {
      deferredStuff: new Promise<string>((resolve) =>
        setTimeout(() => resolve('Hello deferred!'), 2000),
      ),
      deferredPerson: slowServerFn({ data: 'Tanner Linsley' }),
      person: await personServerFn({ data: 'John Doe' }),
    };
  },
  component: () => DeferredComponent,
});

@Component({
  selector: 'app-deferred',
  imports: [AsyncPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2">
      @if (data(); as d) {
        <div data-testid="regular-person">
          {{ d.person.name }} - {{ d.person.randomNumber }}
        </div>
        @if (d.deferredPerson | async; as deferredPerson) {
          <div data-testid="deferred-person">
            {{ deferredPerson.name }} - {{ deferredPerson.randomNumber }}
          </div>
        } @else {
          <div>Loading person...</div>
        }
        @if (d.deferredStuff | async; as deferredStuff) {
          <h3 data-testid="deferred-stuff">{{ deferredStuff }}</h3>
        } @else {
          <div>Loading stuff...</div>
        }
      }
      <div>Count: {{ count() }}</div>
      <div>
        <button type="button" (click)="increment()">Increment</button>
      </div>
    </div>
  `,
})
export class DeferredComponent {
  protected readonly data = deferredRoute.loaderData();
  protected readonly count = signal(0);

  protected increment() {
    this.count.update((value) => value + 1);
  }
}
