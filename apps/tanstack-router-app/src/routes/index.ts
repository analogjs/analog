import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2">
      <h3>Welcome Home!!!</h3>
    </div>
  `,
})
class HomeComponent {}

export const Route = createFileRoute('/')({
  component: () => HomeComponent,
});
