import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  afterNextRender,
  effect,
  inject,
} from '@angular/core';
import { RouterRoot, routerState } from '@analogjs/tanstack-angular-router';
import { syncDocumentHead, type HeadMatchLike } from './head-sync';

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
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly matches = routerState({
    select: (state) => state.matches as ReadonlyArray<HeadMatchLike>,
  });

  constructor() {
    if (this.isBrowser) {
      effect(() => {
        syncDocumentHead(this.document, this.matches());
      });
    }

    afterNextRender(() => {
      queueMicrotask(() => {
        window.$_TSR?.h?.();
      });
    });
  }
}
