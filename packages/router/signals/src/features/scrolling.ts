import { ViewportScroller } from '@angular/common';
import { inject, NgZone, untracked } from '@angular/core';

import { EventType, NavigationTrigger } from '../models';
import { Router } from '../router';
import type { ScrollerFeatureImpl } from '../tokens';

export interface InMemoryScrollingOptions {
  scrollPositionRestoration?: 'disabled' | 'enabled' | 'top';
  anchorScrolling?: 'disabled' | 'enabled';
}

export function createScroller(
  options: InMemoryScrollingOptions = {},
): ScrollerFeatureImpl {
  const restoration = options.scrollPositionRestoration || 'disabled';
  const anchorScrolling = options.anchorScrolling || 'disabled';
  const scroller = inject(ViewportScroller);
  const zone = inject(NgZone);
  const router = inject(Router);

  const positions: Record<number, [number, number]> = {};
  let lastId = 0;
  let lastTrigger: NavigationTrigger = 'imperative';
  let restoredId = 0;
  let unsub: (() => void) | undefined;

  const scheduleScroll = (anchor: string | null) => {
    const scrollBehavior = untracked(router.currentNavigation)?.extras.scroll;
    if (scrollBehavior === 'manual') return;
    const position =
      lastTrigger === 'popstate' ? (positions[restoredId] ?? null) : null;

    zone.runOutsideAngular(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve);
        if (typeof requestAnimationFrame !== 'undefined') {
          requestAnimationFrame(resolve);
        }
      });
      zone.run(() => {
        if (position) {
          if (restoration === 'top') {
            scroller.scrollToPosition([0, 0], { behavior: 'instant' });
          } else if (restoration === 'enabled') {
            scroller.scrollToPosition(position, { behavior: 'instant' });
          }
        } else if (anchor && anchorScrolling === 'enabled') {
          scroller.scrollToAnchor(anchor);
        } else if (restoration !== 'disabled') {
          scroller.scrollToPosition([0, 0]);
        }
        router._emitEvent({ type: EventType.Scroll, position, anchor });
      });
    });
  };

  return {
    init() {
      if (restoration !== 'disabled') {
        scroller.setHistoryScrollRestoration('manual');
      }
      unsub = router.onEvent((e) => {
        if (e.type === EventType.NavigationStart) {
          positions[lastId] = scroller.getScrollPosition();
          lastTrigger = e.trigger;
          restoredId = e.restoredState?.navigationId ?? 0;
        } else if (e.type === EventType.NavigationEnd) {
          lastId = e.id;
          scheduleScroll(router.parseUrl(e.urlAfterRedirects).fragment);
        }
      });
    },
    destroy() {
      unsub?.();
      unsub = undefined;
    },
  };
}
