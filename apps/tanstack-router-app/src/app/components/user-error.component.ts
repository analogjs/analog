import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DefaultError } from 'tanstack-angular-router-experimental';

@Component({
  selector: 'app-user-error',
  imports: [DefaultError],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<default-error />`,
})
export class UserErrorComponent {}
