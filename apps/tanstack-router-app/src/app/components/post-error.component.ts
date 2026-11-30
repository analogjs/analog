import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DefaultError } from 'tanstack-angular-router-experimental';

@Component({
  selector: 'app-post-error',
  imports: [DefaultError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<default-error />`,
})
export class PostErrorComponent {}
