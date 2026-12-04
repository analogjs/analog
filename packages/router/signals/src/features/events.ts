import { inject, InjectionToken, Provider } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { EventType, NavigationCancellationCode, RouterEvent } from '../models';
import { Router } from '../router';
import { EventsFeatureImpl, ROUTER_HOOKS, RouterHook } from '../tokens';

const EVENTS_IMPL = /* @__PURE__ */ new InjectionToken<
  EventsFeatureImpl & { hooked?: boolean }
>('@analogjs/router/signals EVENTS_IMPL');

function createEventsImpl(): EventsFeatureImpl & { hooked?: boolean } {
  const listeners = new Set<(e: RouterEvent) => void>();
  let subject: Subject<RouterEvent> | undefined;
  return {
    emit(event: RouterEvent): void {
      for (const fn of [...listeners]) fn(event);
      subject?.next(event);
    },
    listen(fn: (e: RouterEvent) => void): () => void {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    asObservable(): Observable<RouterEvent> {
      subject ??= new Subject<RouterEvent>();
      return subject.asObservable();
    },
    clear(): void {
      listeners.clear();
      subject?.unsubscribe();
      subject = undefined;
    },
  };
}

export function provideEventsHook(): Provider[] {
  return [
    { provide: EVENTS_IMPL, useFactory: createEventsImpl },
    {
      provide: ROUTER_HOOKS,
      multi: true,
      useFactory: (): RouterHook => {
        const impl = inject(EVENTS_IMPL);
        if (impl.hooked) return {};
        impl.hooked = true;
        let router: Router | undefined;
        const emit = (e: RouterEvent) => {
          if (router) {
            router._emitEvent(e);
          } else {
            impl.emit(e);
          }
        };
        const hook: RouterHook = {
          o: 1,
          k: 4,
          events: impl,
          onStart: (ctx) => {
            router ??= ctx.envInjector.get(Router);
            emit({
              type: EventType.NavigationStart,
              id: ctx.id,
              url: ctx.urlStr,
              trigger: ctx.trigger,
              restoredState: ctx.restoredState,
            });
          },
          onSkipped: (ctx) => {
            router ??= ctx.envInjector.get(Router);
            emit({
              type: EventType.NavigationSkipped,
              id: ctx.id,
              url: ctx.urlStr,
            });
          },
          onRecognized: (ctx) => {
            emit({
              type: EventType.RoutesRecognized,
              id: ctx.id,
              url: ctx.urlStr,
              urlAfterRedirects: ctx.finalStr!,
              root: ctx.root!,
            });
          },
          afterActivate: (ctx) => {
            emit({
              type: EventType.NavigationEnd,
              id: ctx.id,
              url: ctx.urlStr,
              urlAfterRedirects: ctx.finalStr!,
            });
          },
          onCancel: (ctx, code, reason = '') => {
            router ??= ctx.envInjector.get(Router);
            emit({
              type: EventType.NavigationCancel,
              id: ctx.id,
              url: ctx.urlStr,
              code: code as NavigationCancellationCode,
              reason,
            });
          },
          onError: (error, ctx) => {
            router ??= ctx.envInjector.get(Router);
            emit({
              type: EventType.NavigationError,
              id: ctx.id,
              url: ctx.urlStr,
              error,
            });
          },
        };
        return hook;
      },
    },
  ];
}
