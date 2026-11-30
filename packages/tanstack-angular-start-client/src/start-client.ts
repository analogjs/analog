import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
} from '@angular/core';
import { RouterRoot } from 'tanstack-angular-router-experimental';

declare global {
  interface Window {
    $_TSR?: {
      h?: () => void;
    };
  }
}

@Component({
  selector: 'app-root,start-client,StartClient',
  imports: [RouterRoot],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-root />`,
})
export class StartClient {
  constructor() {
    afterNextRender(() => {
      queueMicrotask(() => {
        window.$_TSR?.h?.();
      });
    });
  }
}
