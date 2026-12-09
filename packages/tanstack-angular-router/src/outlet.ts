import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  EnvironmentInjector,
  InjectionToken,
  Injector,
  ViewContainerRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { isNotFound } from '@tanstack/router-core';
import {
  BehaviorSubject,
  catchError,
  combineLatest,
  distinctUntilChanged,
  filter,
  from,
  map,
  of,
  switchMap,
  take,
  throwError,
} from 'rxjs';
import invariant from 'tiny-invariant';
import warning from 'tiny-warning';
import { DefaultError } from './default-error';
import { DefaultNotFound } from './default-not-found';
import { isDevMode } from './is-dev-mode';
import { ERROR_COMPONENT_CONTEXT, NOT_FOUND_COMPONENT_CONTEXT } from './route';
import { injectRouter } from './router';
import { routerState$ } from './router-state';
import { pick, shallow } from './utils';

import type { ComponentRef, OnInit, Type } from '@angular/core';
import type { Observable, Subscription } from 'rxjs';

function resolveRouteComponent$(
  componentFn?:
    | ((() => Type<any>) & { preload?: () => Promise<Type<any>> })
    | null
    | false,
): Observable<Type<any> | undefined> {
  if (!componentFn) {
    return of(undefined);
  }
  const resolved = componentFn();
  if (resolved) {
    return of(resolved);
  }
  if (typeof componentFn.preload === 'function') {
    return from(componentFn.preload());
  }
  return of(undefined);
}

@Directive()
export class OnRendered {}

export const MATCH_ID = new InjectionToken<string>('MATCH_ID');

@Component({
  selector: 'route-match,RouteMatch',
  template: ``,
  hostDirectives: [OnRendered],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RouteMatch implements OnInit {
  matchId = input.required<string>();

  private isDevMode = isDevMode();
  private router = injectRouter();
  private vcr = inject(ViewContainerRef);
  private injector = inject(Injector);
  private environmentInjector = inject(EnvironmentInjector);
  private destroyRef = inject(DestroyRef);

  private matchIdSubject = new BehaviorSubject<string | undefined>(undefined);
  matchId$ = this.matchIdSubject.pipe(
    filter((id): id is string => Boolean(id)),
    distinctUntilChanged(),
  );
  private resetKey$ = routerState$({
    select: (s) => s.location.state.__TSR_key ?? s.location.href,
  });
  private matches$ = routerState$({ select: (s) => s.matches });
  private routeId$ = combineLatest([this.matchId$, this.matches$]).pipe(
    map(
      ([matchId, matches]) =>
        matches.find((d) => d.id === matchId)?.routeId as string,
    ),
    distinctUntilChanged(shallow),
  );

  private route$ = this.routeId$.pipe(
    map((routeId) => this.router.routesById[routeId]),
    distinctUntilChanged(shallow),
  );
  private pendingComponent$ = this.route$.pipe(
    map(
      (route) =>
        route.options.pendingComponent ||
        this.router.options.defaultPendingComponent,
    ),
    distinctUntilChanged(shallow),
  );
  private errorComponent$ = this.route$.pipe(
    map(
      (route) =>
        route.options.errorComponent ||
        this.router.options.defaultErrorComponent,
    ),
    distinctUntilChanged(shallow),
  );
  private onCatch$ = this.route$.pipe(
    map((route) => route.options.onCatch || this.router.options.defaultOnCatch),
    distinctUntilChanged(shallow),
  );

  private matchIndex$ = combineLatest([this.matchId$, this.matches$]).pipe(
    map(([matchId, matches]) => matches.findIndex((d) => d.id === matchId)),
    distinctUntilChanged(shallow),
  );
  private matchState$ = combineLatest([this.matchIndex$, this.matches$]).pipe(
    map(([matchIndex, matches]) => matches[matchIndex]),
    filter((match) => !!match),
    map((match) => ({
      routeId: match.routeId as string,
      match: pick(match, ['id', 'status', 'error']),
    })),
  );

  private matchRoute$ = this.matchState$.pipe(
    map(({ routeId }) => this.router.routesById[routeId]),
    distinctUntilChanged(shallow),
  );
  private match$ = this.matchState$.pipe(
    map(({ match }) => match),
    distinctUntilChanged((a, b) => a.id === b.id && a.status === b.status),
  );

  private run$ = this.routeId$.pipe(
    switchMap((routeId) => {
      invariant(
        routeId,
        `Could not find routeId for matchId "${this.matchId()}". Please file an issue!`,
      );
      return combineLatest([
        this.match$,
        this.matchRoute$,
        this.resetKey$,
      ]).pipe(
        switchMap(([match, route]) => {
          if (match.status === 'notFound') {
            invariant(isNotFound(match.error), 'Expected a notFound error');
            const notFoundFn =
              route.options.notFoundComponent ||
              this.router.options.defaultNotFoundComponent;
            if (!notFoundFn && this.isDevMode) {
              warning(
                route.options.notFoundComponent,
                `A notFoundError was encountered on the route with ID "${route.id}", but a notFoundComponent option was not configured, nor was a router level defaultNotFoundComponent configured. Consider configuring at least one of these to avoid TanStack Router's overly generic defaultNotFoundComponent (<p>Page not found</p>)`,
              );
            }
            return resolveRouteComponent$(notFoundFn).pipe(
              map((resolvedNotFound) => {
                const notFoundCmp = resolvedNotFound || DefaultNotFound;
                this.cmp = undefined;
                this.renderedMatchId = undefined;
                this.cmpRef = undefined;
                const injector = this.router.getRouteInjector(
                  route.id + '-not-found',
                  this.injector,
                  [{ provide: NOT_FOUND_COMPONENT_CONTEXT, useValue: {} }],
                );
                return {
                  component: notFoundCmp,
                  injector,
                  environmentInjector: null,
                  clearView: true,
                } as const;
              }),
            );
          }

          if (match.status === 'pending') {
            return this.pendingComponent$.pipe(
              take(1),
              switchMap((pendingComponent) =>
                resolveRouteComponent$(pendingComponent),
              ),
              map((pendingCmp) => {
                if (!pendingCmp) return null;
                this.cmp = undefined;
                this.renderedMatchId = undefined;
                this.cmpRef = undefined;
                return {
                  component: pendingCmp,
                  injector: null,
                  environmentInjector: null,
                  clearView: true,
                } as const;
              }),
            );
          }

          if (match.status === 'error') {
            return this.errorComponent$.pipe(
              take(1),
              switchMap((errorComponent) =>
                resolveRouteComponent$(errorComponent).pipe(
                  map((resolvedError) => {
                    this.cmp = undefined;
                    this.renderedMatchId = undefined;
                    this.cmpRef = undefined;
                    const errorCmp = resolvedError || DefaultError;
                    const injector = this.router.getRouteInjector(
                      route.id + '-error',
                      this.injector,
                      [
                        {
                          provide: ERROR_COMPONENT_CONTEXT,
                          useValue: {
                            error: match.error,
                            info: { componentStack: '' },
                            reset: () => void this.router.invalidate(),
                          },
                        },
                      ],
                    );
                    return {
                      component: errorCmp,
                      injector,
                      environmentInjector: null,
                      clearView: true,
                    } as const;
                  }),
                ),
              ),
            );
          }

          return resolveRouteComponent$(route.options.component).pipe(
            map((resolvedComponent) => {
              const successComponent = resolvedComponent || Outlet;

              if (
                this.cmp === successComponent &&
                this.renderedMatchId === match.id
              ) {
                return { clearView: false } as const;
              }

              this.cmpRef = undefined;
              this.cmp = successComponent;
              this.renderedMatchId = match.id;
              const injector = this.router.getRouteInjector(
                route.id,
                this.injector,
              );
              const environmentInjector = this.router.getRouteEnvInjector(
                route.id,
                this.environmentInjector,
                [],
                this.router,
              );

              return {
                component: successComponent,
                injector: Injector.create({
                  providers: [{ provide: MATCH_ID, useValue: match.id }],
                  parent: injector,
                }),
                environmentInjector,
                clearView: true,
              } as const;
            }),
            catchError((error) =>
              this.onCatch$.pipe(
                take(1),
                map((onCatch) => {
                  if (onCatch) onCatch(error);
                  console.error(error);
                  this.cmp = undefined;
                  this.cmpRef = undefined;
                  this.renderedMatchId = undefined;
                  const injector = this.router.getRouteInjector(
                    route.id + '-error',
                    this.injector,
                    [
                      {
                        provide: ERROR_COMPONENT_CONTEXT,
                        useValue: {
                          error,
                          info: { componentStack: '' },
                          reset: () => void this.router.invalidate(),
                        },
                      },
                    ],
                  );
                  return {
                    component: DefaultError,
                    injector,
                    environmentInjector: null,
                    clearView: true,
                  } as const;
                }),
              ),
            ),
          );
        }),
      );
    }),
    catchError((error) =>
      this.onCatch$.pipe(
        take(1),
        switchMap((onCatch) => throwError(() => [error, onCatch])),
      ),
    ),
  );

  private cmp?: Type<any>;
  private renderedMatchId?: string;
  private cmpRef?: ComponentRef<any>;
  private subscription?: Subscription;

  constructor() {
    effect(() => {
      this.matchIdSubject.next(this.matchId());
    });

    this.destroyRef.onDestroy(() => {
      this.subscription?.unsubscribe();
      this.matchIdSubject.complete();
      this.vcr.clear();
      this.cmp = undefined;
      this.renderedMatchId = undefined;
      this.cmpRef = undefined;
    });
  }

  ngOnInit() {
    this.matchIdSubject.next(this.matchId());
    this.subscription = this.run$.subscribe({
      next: (runData) => {
        if (!runData) return;
        if (!runData.clearView) {
          this.cmpRef?.changeDetectorRef.markForCheck();
          return;
        }
        const { component, injector, environmentInjector } = runData;
        this.vcr.clear();

        this.cmpRef = this.vcr.createComponent(component, {
          injector: injector || undefined,
          environmentInjector: environmentInjector || undefined,
        });
        this.cmpRef.changeDetectorRef.markForCheck();
      },
      error: (error) => {
        if (Array.isArray(error)) {
          const [errorToThrow, onCatch] = error;
          if (onCatch) onCatch(errorToThrow);
          console.error(errorToThrow);
          return;
        }
        console.error(error);
      },
    });
  }
}

@Component({
  selector: 'outlet,Outlet',
  template: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Outlet implements OnInit {
  private matchId = inject(MATCH_ID);
  private router = injectRouter();
  private vcr = inject(ViewContainerRef);
  private destroyRef = inject(DestroyRef);
  private isDevMode = isDevMode();

  protected readonly defaultPendingComponent =
    this.router.options.defaultPendingComponent?.();

  private matches$ = routerState$({ select: (s) => s.matches });
  private routeId$ = this.matches$.pipe(
    map(
      (matches) =>
        matches.find((d) => d.id === this.matchId)?.routeId as string,
    ),
    distinctUntilChanged(shallow),
  );
  private route$ = this.routeId$.pipe(
    map((routeId) => this.router.routesById[routeId]),
    distinctUntilChanged(shallow),
  );
  private parentGlobalNotFound$ = this.matches$.pipe(
    map((matches) => {
      const parentMatch = matches.find((d) => d.id === this.matchId);
      if (!parentMatch) {
        warning(
          false,
          `Could not find parent match for matchId "${this.matchId}". Please file an issue!`,
        );
        return false;
      }
      return Boolean(parentMatch._notFound);
    }),
  );

  private childMatchId$ = this.matches$.pipe(
    map((matches) => {
      const index = matches.findIndex((d) => d.id === this.matchId);
      if (index === -1) return null;
      return matches[index + 1]?.id;
    }),
    distinctUntilChanged(shallow),
  );

  private renderedId?: string;
  private cmpRef?: ComponentRef<any>;

  private run$ = combineLatest([
    this.parentGlobalNotFound$,
    this.childMatchId$,
  ]).pipe(
    switchMap(([parentGlobalNotFound, childMatchId]) => {
      if (parentGlobalNotFound) {
        return this.route$.pipe(
          switchMap((route) => {
            const targetNotFound =
              route.options.notFoundComponent ||
              this.router.options.defaultNotFoundComponent;

            return resolveRouteComponent$(targetNotFound).pipe(
              map((resolvedNotFound) => {
                let notFoundCmp = resolvedNotFound;

                if (!notFoundCmp) {
                  if (!route.options.notFoundComponent && this.isDevMode) {
                    warning(
                      route.options.notFoundComponent,
                      `A notFoundError was encountered on the route with ID "${route.id}", but a notFoundComponent option was not configured, nor was a router level defaultNotFoundComponent configured. Consider configuring at least one of these to avoid TanStack Router's overly generic defaultNotFoundComponent (<p>Page not found</p>)`,
                    );
                  }
                  notFoundCmp = DefaultNotFound;
                }

                this.renderedId = route.id + '-not-found';
                const injector = this.router.getRouteInjector(
                  route.id + '-not-found',
                  this.vcr.injector,
                  [{ provide: NOT_FOUND_COMPONENT_CONTEXT, useValue: {} }],
                );
                return {
                  component: notFoundCmp,
                  injector,
                  clearView: true,
                  childMatchId: null,
                } as const;
              }),
            );
          }),
        );
      }

      if (!childMatchId) {
        if (!this.renderedId && !this.cmpRef) {
          return of(null);
        }
        this.renderedId = undefined;
        this.cmpRef = undefined;
        return of({
          component: null,
          injector: null,
          clearView: true,
          childMatchId: null,
        } as const);
      }

      if (this.renderedId === childMatchId) {
        return of({ clearView: false } as const);
      }

      this.cmpRef = undefined;

      this.renderedId = childMatchId;
      return of({
        component: RouteMatch,
        injector: null,
        clearView: true,
        childMatchId,
      } as const);
    }),
    catchError((error) => throwError(() => error)),
  );

  private subscription?: Subscription;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.subscription?.unsubscribe();
      this.vcr.clear();
      this.cmpRef = undefined;
      this.renderedId = undefined;
    });
  }

  ngOnInit() {
    this.subscription = this.run$.subscribe({
      next: (runData) => {
        if (!runData) return;
        if (!runData.clearView) {
          this.cmpRef?.changeDetectorRef.markForCheck();
          return;
        }
        const { component, injector, childMatchId } = runData;
        this.vcr.clear();
        if (!component) return;
        this.cmpRef = this.vcr.createComponent(component, {
          injector: injector || undefined,
        });
        if (childMatchId) {
          this.cmpRef.setInput('matchId', childMatchId);
        }
        this.cmpRef.changeDetectorRef.markForCheck();
      },
      error: (error) => {
        console.error(error);
      },
    });
  }
}
