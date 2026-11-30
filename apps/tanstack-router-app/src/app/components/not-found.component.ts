import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Link } from 'tanstack-angular-router-experimental';

@Component({
  selector: 'app-not-found',
  imports: [Link],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2 p-2">
      <div class="text-gray-600 dark:text-gray-400">
        <p>{{ message() }}</p>
      </div>
      <p class="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          (click)="goBack()"
          class="bg-emerald-500 text-white px-2 py-1 rounded-sm uppercase font-black text-sm"
        >
          Go back
        </button>
        <a
          link="/"
          class="bg-cyan-600 text-white px-2 py-1 rounded-sm uppercase font-black text-sm"
        >
          Start Over
        </a>
      </p>
    </div>
  `,
})
export class NotFoundComponent {
  readonly message = input('The page you are looking for does not exist.');

  protected goBack() {
    window.history.back();
  }
}
