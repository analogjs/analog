import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterRoot } from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-root',
  imports: [RouterRoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-root />`,
})
export class AppComponent {}
