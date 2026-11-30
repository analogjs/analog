import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  DefaultError,
  ERROR_COMPONENT_CONTEXT,
  Link,
  injectRouter,
  location,
} from 'tanstack-angular-router-experimental';

@Component({
  selector: 'app-default-catch-boundary',
  imports: [DefaultError, Link],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="min-w-0 flex-1 p-4 flex flex-col items-center justify-center gap-6"
    >
      <default-error />
      <div class="flex gap-2 items-center flex-wrap">
        <button
          type="button"
          (click)="tryAgain()"
          class="px-2 py-1 bg-gray-600 dark:bg-gray-700 rounded-sm text-white uppercase font-extrabold"
        >
          Try Again
        </button>
        @if (isRoot()) {
          <a
            link="/"
            class="px-2 py-1 bg-gray-600 dark:bg-gray-700 rounded-sm text-white uppercase font-extrabold"
          >
            Home
          </a>
        } @else {
          <a
            link="/"
            (click)="goBack($event)"
            class="px-2 py-1 bg-gray-600 dark:bg-gray-700 rounded-sm text-white uppercase font-extrabold"
          >
            Go Back
          </a>
        }
      </div>
    </div>
  `,
})
export class DefaultCatchBoundaryComponent {
  private readonly router = injectRouter();
  private readonly errorContext = inject(ERROR_COMPONENT_CONTEXT);
  protected readonly isRoot = location({
    select: (loc) => loc.pathname === '/',
  });

  constructor() {
    console.error('DefaultCatchBoundary Error:', this.errorContext.error);
  }

  protected tryAgain() {
    void this.router.invalidate();
  }

  protected goBack(event: MouseEvent) {
    event.preventDefault();
    window.history.back();
  }
}
