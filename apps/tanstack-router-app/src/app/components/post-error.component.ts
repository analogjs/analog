import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DefaultError } from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-post-error',
  imports: [DefaultError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<default-error />`,
})
export class PostErrorComponent {}
