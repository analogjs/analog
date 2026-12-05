import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  inject,
  Injector,
  runInInjectionContext,
} from '@angular/core';

import type { RouteMatch } from '../models';
import type { NavCtx, RouterHook } from '../tokens';

declare const ngDevMode: boolean | undefined;

export interface ViewTransitionInfo {
  transition: ViewTransition;
  from: RouteMatch;
  to: RouteMatch;
}

export interface ViewTransitionsFeatureOptions {
  skipInitialTransition?: boolean;
  onViewTransitionCreated?: (transitionInfo: ViewTransitionInfo) => void;
}

function createRenderPromise(injector: Injector): Promise<void> {
  return new Promise<void>((resolve) => {
    afterNextRender({ read: () => setTimeout(resolve) }, { injector });
  });
}

export function createViewTransitionsHook(
  options: ViewTransitionsFeatureOptions = {},
): RouterHook {
  const injector = inject(Injector);
  const doc = inject(DOCUMENT);
  let skipNext = !!options.skipInitialTransition;

  return {
    o: 10,
    beforeActivate(ctx: NavCtx): Promise<void> | undefined {
      if (!ctx.root) return;
      const from = ctx.currRoot.snapshot;
      const to = ctx.root;

      const startViewTransition = (
        doc as Document & {
          startViewTransition?: (cb: () => Promise<void>) => ViewTransition;
        }
      ).startViewTransition?.bind(doc);

      if (!startViewTransition || skipNext) {
        skipNext = false;
        return new Promise<void>((resolve) => setTimeout(resolve));
      }

      let resolveStarted!: () => void;
      const viewTransitionStarted = new Promise<void>((resolve) => {
        resolveStarted = resolve;
      });

      const transition = startViewTransition(() => {
        resolveStarted();
        return createRenderPromise(injector);
      });

      const logErr = (error: unknown) => {
        if (typeof ngDevMode === 'undefined' || ngDevMode) {
          console.error(error);
        }
      };
      transition.updateCallbackDone?.catch(logErr);
      transition.ready?.catch(logErr);
      transition.finished?.catch(logErr);

      if (options.onViewTransitionCreated) {
        runInInjectionContext(injector, () =>
          options.onViewTransitionCreated!({ transition, from, to }),
        );
      }

      return viewTransitionStarted;
    },
  };
}
