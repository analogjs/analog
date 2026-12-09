import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  afterNextRender,
  inject,
  untracked,
} from '@angular/core';
import { trimPathRight } from '@tanstack/router-core';
import { injectRouter } from './router';

import type { OnInit } from '@angular/core';

@Directive()
export class Transitioner implements OnInit {
  private router = injectRouter();
  private destroyRef = inject(DestroyRef);
  private document = inject(DOCUMENT);
  private cdr = inject(ChangeDetectorRef);

  private mountLoadForRouter = { router: this.router, mounted: false };

  constructor() {
    if (!this.router.isServer) {
      this.router.startTransition = async (fn) => {
        fn();
        this.cdr.detectChanges();
        return true;
      };
    }

    // Try to load the initial location
    afterNextRender(() => {
      untracked(() => {
        const window = this.document.defaultView;
        if (
          (typeof window !== 'undefined' && this.router.ssr) ||
          (this.mountLoadForRouter.router === this.router &&
            this.mountLoadForRouter.mounted) ||
          this.router.stores.resolvedLocation.get()?.href ===
            this.router.latestLocation.href
        ) {
          return;
        }
        this.mountLoadForRouter = { router: this.router, mounted: true };
        const tryLoad = async () => {
          try {
            await this.router.load();
          } catch (err) {
            console.error(err);
          }
        };
        void tryLoad();
      });
    });
  }

  ngOnInit() {
    if (this.router.isServer) {
      return;
    }

    // Subscribe to location changes
    // and try to load the new location
    const unsub = this.router.history.subscribe(() => this.router.load());

    const nextLocation = this.router.buildLocation({
      to: this.router.latestLocation.pathname,
      search: true,
      params: true,
      hash: true,
      state: true,
      _includeValidateSearch: true,
    });

    if (
      trimPathRight(this.router.latestLocation.href) !==
      trimPathRight(nextLocation.href)
    ) {
      void this.router.commitLocation({ ...nextLocation, replace: true });
    }

    this.destroyRef.onDestroy(() => unsub());
  }
}
