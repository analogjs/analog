import { DOCUMENT, Location } from '@angular/common';
import { SpyLocation } from '@angular/common/testing';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  Injectable,
  Input,
  resource,
  type Resource,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import {
  ActivatedRoute,
  injectDebugRoutes,
  injectResources,
  injectRouteResources,
  nonBlocking,
  NoPreloading,
  PreloadAllModules,
  PreloadingStrategy,
  provideRouter,
  RedirectCommand,
  Router,
  RouterOutlet,
  withAutoCleanupInjectors,
  withComponentInputBinding,
  withDebugRoutes,
  withDebugTracing,
  withDisabledInitialNavigation,
  withErrorBoundaries,
  withExperimentalAutoCleanupInjectors,
  withGuards,
  withPreloading,
  withRouterResources,
  withViewTransitions,
  type Route,
  type ViewTransitionInfo,
} from '../index';
import { DEBUG_ROUTES as DEBUG_ROUTES_TOKEN } from '../analog/debug';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `<router-outlet
    (activate)="activated.push($event)"
    (deactivate)="deactivated.push($event)"
  ></router-outlet>`,
})
class ShellComponent {
  activated: unknown[] = [];
  deactivated: unknown[] = [];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="ok">ok</p>`,
})
class OkComponent {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="redirected">redirected</p>`,
})
class RedirectedComponent {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="err">err:{{ error?.message }}</p>`,
})
class ErrorFallbackComponent {
  @Input() error?: Error;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="boom">boom</p>`,
})
class ThrowingComponent {
  constructor() {
    throw new Error('boom-ctor');
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="redir-boom">redir</p>`,
})
class ThrowingRedirectComponent {
  constructor() {
    const router = inject(Router);
    throw new RedirectCommand(router.parseUrl('/redirected'));
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="wrapped-redir">wrapped</p>`,
})
class ThrowingWrappedRedirectComponent {
  constructor() {
    const router = inject(Router);
    throw new Error('wrapped', {
      cause: new RedirectCommand(router.parseUrl('/redirected')),
    });
  }
}

describe('@analogjs/router/signals modern parity features', () => {
  describe('withErrorBoundaries', () => {
    it('renders route errorComponent with error input and invokes onError', async () => {
      const onError = vi.fn();
      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              { path: '', component: OkComponent },
              {
                path: 'fail',
                component: ThrowingComponent,
                errorComponent: ErrorFallbackComponent,
              },
            ],
            withDisabledInitialNavigation(),
            withErrorBoundaries({ onError }),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      await router.navigateByUrl('/fail');
      await fixture.whenStable();

      expect(fixture.nativeElement.textContent).toContain('err:boom-ctor');
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0].message).toBe('boom-ctor');

      // Navigating away from an error component must not emit deactivate for it.
      await router.navigateByUrl('/');
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).toContain('ok');
      expect(fixture.componentInstance.deactivated).toHaveLength(0);
    });

    it('falls back to defaultErrorComponent when route has no errorComponent', async () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [{ path: 'fail', component: ThrowingComponent }],
            withDisabledInitialNavigation(),
            withErrorBoundaries({
              defaultErrorComponent: ErrorFallbackComponent,
            }),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      await router.navigateByUrl('/fail');
      await fixture.whenStable();

      expect(fixture.nativeElement.textContent).toContain('err:boom-ctor');
    });

    it('redirects when a RedirectCommand is thrown directly or via error.cause', async () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              { path: 'direct', component: ThrowingRedirectComponent },
              { path: 'wrapped', component: ThrowingWrappedRedirectComponent },
              { path: 'redirected', component: RedirectedComponent },
            ],
            withDisabledInitialNavigation(),
            withErrorBoundaries(),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      await router.navigateByUrl('/direct');
      await new Promise((r) => setTimeout(r, 10));
      await fixture.whenStable();
      expect(router.url()).toBe('/redirected');
      expect(fixture.nativeElement.textContent).toContain('redirected');

      await router.navigateByUrl('/wrapped');
      await new Promise((r) => setTimeout(r, 10));
      await fixture.whenStable();
      expect(router.url()).toBe('/redirected');
    });
  });

  describe('withViewTransitions', () => {
    it('calls document.startViewTransition and onViewTransitionCreated, honoring skipInitialTransition', async () => {
      const created: ViewTransitionInfo[] = [];
      const startViewTransition = vi.fn((cb: () => Promise<void>) => {
        const updateCallbackDone = Promise.resolve().then(() => cb());
        return {
          updateCallbackDone,
          ready: Promise.resolve(),
          finished: updateCallbackDone,
          skipTransition: vi.fn(),
        } as unknown as ViewTransition;
      });

      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              { path: '', component: OkComponent },
              { path: 'next', component: RedirectedComponent },
            ],
            withDisabledInitialNavigation(),
            withViewTransitions({
              skipInitialTransition: true,
              onViewTransitionCreated: (info) => created.push(info),
            }),
          ),
        ],
      });

      const doc = TestBed.inject(DOCUMENT) as Document & {
        startViewTransition?: typeof startViewTransition;
      };
      const orig = doc.startViewTransition;
      doc.startViewTransition = startViewTransition;

      try {
        const fixture = TestBed.createComponent(ShellComponent);
        const router = TestBed.inject(Router);
        await fixture.whenStable();

        // First navigation skipped due to skipInitialTransition: true
        await router.navigateByUrl('/');
        await fixture.whenStable();
        expect(startViewTransition).not.toHaveBeenCalled();

        // Second navigation uses startViewTransition
        await router.navigateByUrl('/next');
        await fixture.whenStable();
        expect(startViewTransition).toHaveBeenCalledTimes(1);
        expect(created).toHaveLength(1);
        expect(created[0].to).toBeTruthy();
        expect(fixture.nativeElement.textContent).toContain('redirected');
      } finally {
        doc.startViewTransition = orig;
      }
    });
  });

  describe('withPreloading', () => {
    it('preloads lazy loadComponent and loadChildren with PreloadAllModules', async () => {
      const loadCmp = vi.fn(async () => RedirectedComponent);
      const loadKids = vi.fn(async () => [
        { path: 'leaf', loadComponent: loadCmp },
      ]);

      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              { path: '', component: OkComponent },
              { path: 'lazy', loadChildren: loadKids },
            ],
            withDisabledInitialNavigation(),
            withPreloading(PreloadAllModules),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      await router.navigateByUrl('/');
      await new Promise((r) => setTimeout(r, 20));

      expect(loadKids).toHaveBeenCalledTimes(1);
      expect(loadCmp).toHaveBeenCalledTimes(1);

      // Subsequent navigation reuses the preloaded component without calling loadComponent again
      await router.navigateByUrl('/lazy/leaf');
      await fixture.whenStable();
      expect(loadCmp).toHaveBeenCalledTimes(1);
      expect(fixture.nativeElement.textContent).toContain('redirected');
    });

    it('does not preload when using NoPreloading or selective custom strategy', async () => {
      const loadA = vi.fn(async () => OkComponent);
      const loadB = vi.fn(async () => RedirectedComponent);

      @Injectable({ providedIn: 'root' })
      class SelectivePreload extends PreloadingStrategy {
        preload(route: Route, load: () => Promise<unknown>) {
          return route.data?.['preload'] ? load() : Promise.resolve(null);
        }
      }

      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              { path: '', component: OkComponent },
              { path: 'a', loadComponent: loadA, data: { preload: true } },
              { path: 'b', loadComponent: loadB },
            ],
            withDisabledInitialNavigation(),
            withPreloading(SelectivePreload),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();
      await router.navigateByUrl('/');
      await new Promise((r) => setTimeout(r, 20));

      expect(loadA).toHaveBeenCalledTimes(1);
      expect(loadB).not.toHaveBeenCalled();

      // Verify NoPreloading returns null
      expect(await new NoPreloading().preload({}, loadB)).toBeNull();
    });
  });

  describe('withDebugTracing', () => {
    it('logs router events to console', async () => {
      const groupSpy = vi
        .spyOn(console, 'group')
        .mockImplementation(() => undefined);
      const logSpy = vi
        .spyOn(console, 'log')
        .mockImplementation(() => undefined);
      const groupEndSpy = vi
        .spyOn(console, 'groupEnd')
        .mockImplementation(() => undefined);

      try {
        TestBed.configureTestingModule({
          providers: [
            { provide: Location, useClass: SpyLocation },
            provideRouter(
              [{ path: '', component: OkComponent }],
              withDisabledInitialNavigation(),
              withDebugTracing(),
            ),
          ],
        });

        const fixture = TestBed.createComponent(ShellComponent);
        const router = TestBed.inject(Router);
        await fixture.whenStable();

        await router.navigateByUrl('/');
        expect(groupSpy).toHaveBeenCalledWith('Router Event: NavigationStart');
        expect(groupSpy).toHaveBeenCalledWith('Router Event: NavigationEnd');
        expect(logSpy).toHaveBeenCalled();
        expect(groupEndSpy).toHaveBeenCalled();
      } finally {
        groupSpy.mockRestore();
        logSpy.mockRestore();
        groupEndSpy.mockRestore();
      }
    });
  });

  describe('withAutoCleanupInjectors', () => {
    it('destroys unused route EnvironmentInjectors when navigating away', async () => {
      const destroyed: string[] = [];

      @Injectable()
      class RouteScopedService {
        constructor() {
          inject(DestroyRef).onDestroy(() => destroyed.push('scoped'));
        }
      }

      @Component({
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<p>scoped</p>`,
      })
      class ScopedComponent {
        readonly svc = inject(RouteScopedService);
      }

      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              { path: '', component: OkComponent },
              {
                path: 'scoped',
                component: ScopedComponent,
                providers: [RouteScopedService],
              },
            ],
            withDisabledInitialNavigation(),
            withAutoCleanupInjectors(),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      await router.navigateByUrl('/scoped');
      await fixture.whenStable();
      expect(destroyed).toEqual([]);

      await router.navigateByUrl('/');
      await fixture.whenStable();
      expect(destroyed).toEqual(['scoped']);
      expect(withExperimentalAutoCleanupInjectors().ɵkind).toBe(
        withAutoCleanupInjectors().ɵkind,
      );
    });
  });

  describe('withRouterResources & injectResources', () => {
    it('awaits blocking resources, binds unwrapped values and nonBlocking Resource inputs, and inherits parent resources', async () => {
      let resolveSlow!: (v: string) => void;
      const slowPromise = new Promise<string>((r) => {
        resolveSlow = r;
      });

      @Component({
        changeDetection: ChangeDetectionStrategy.OnPush,
        imports: [RouterOutlet],
        template: `<div class="layout">{{ theme }}|<router-outlet /></div>`,
      })
      class LayoutComponent {
        @Input() theme?: string;
      }

      @Component({
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<span class="page"
          >{{ post }}|{{ slow?.value() ?? 'loading' }}|{{
            fromInject().theme?.value()
          }}</span
        >`,
      })
      class PageComponent {
        @Input() post?: string;
        @Input() slow?: Resource<string | undefined>;
        readonly res = injectResources();
        readonly resAlias = injectRouteResources();
        fromInject() {
          return this.res as Record<string, Resource<unknown>>;
        }
      }

      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              {
                path: 'blog',
                component: LayoutComponent,
                resources: () => ({
                  theme: resource({ loader: async () => 'dark' }),
                }),
                children: [
                  {
                    path: ':slug',
                    component: PageComponent,
                    resources: (ctx) => ({
                      post: resource({
                        params: () => ctx.params()['slug'],
                        loader: async ({ params }) => `post:${params}`,
                      }),
                      slow: nonBlocking(
                        resource({ loader: () => slowPromise }),
                      ),
                    }),
                  },
                ],
              },
            ],
            withDisabledInitialNavigation(),
            withRouterResources(),
            withComponentInputBinding(),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      const navOk = await router.navigateByUrl('/blog/hello');
      // Use detectChanges() while nonBlocking slowPromise is still pending
      // because Angular's resource() holds a PendingTask until resolved.
      fixture.detectChanges();

      expect(navOk).toBe(true);
      expect(fixture.nativeElement.textContent).toContain('dark|');
      expect(fixture.nativeElement.textContent).toContain(
        'post:hello|loading|dark',
      );

      // Resolving the non-blocking resource updates reactively
      resolveSlow('loaded-slow');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'post:hello|loaded-slow|dark',
      );

      // Param change on reused route updates blocking resource & input
      await router.navigateByUrl('/blog/world');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'post:world|loaded-slow|dark',
      );
    });

    it('rolls back reused route resources when a subsequent navigation is rejected or errors', async () => {
      @Component({
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<p>{{ item }}</p>`,
      })
      class ItemComponent {
        @Input() item?: string;
        readonly route = inject(ActivatedRoute);
      }

      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          provideRouter(
            [
              {
                path: 'items/:id',
                component: ItemComponent,
                resources: (ctx) => ({
                  item: resource({
                    params: () => ctx.params()['id'],
                    loader: async ({ params }) => {
                      if (params === 'bad') throw new Error('load-failed');
                      return `item-${params}`;
                    },
                  }),
                }),
              },
              {
                path: 'guarded',
                component: OkComponent,
                canActivate: [() => false],
              },
            ],
            withDisabledInitialNavigation(),
            withGuards(),
            withRouterResources(),
            withComponentInputBinding(),
          ),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      await router.navigateByUrl('/items/1');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('item-1');

      // Guard rejection keeps current route & resource intact
      const blocked = await router.navigateByUrl('/guarded');
      await fixture.whenStable();
      fixture.detectChanges();
      expect(blocked).toBe(false);
      expect(fixture.nativeElement.textContent).toContain('item-1');

      // Resource load error rolls back reused route params & restores item-1
      await expect(router.navigateByUrl('/items/bad')).rejects.toThrow(
        'load-failed',
      );
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('item-1');
    });
  });

  describe('withDebugRoutes & injectDebugRoutes', () => {
    it('registers __analog/routes and renders collected routes from DEBUG_ROUTES', async () => {
      TestBed.configureTestingModule({
        providers: [
          { provide: Location, useClass: SpyLocation },
          {
            provide: DEBUG_ROUTES_TOKEN,
            useValue: [
              {
                path: 'about',
                filename: '/src/app/pages/about.page.ts',
                isLayout: false,
              },
            ],
          },
          provideRouter([], withDisabledInitialNavigation(), withDebugRoutes()),
        ],
      });

      const fixture = TestBed.createComponent(ShellComponent);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      expect(
        TestBed.runInInjectionContext(() => injectDebugRoutes()),
      ).toHaveLength(1);

      await router.navigateByUrl('/__analog/routes');
      await fixture.whenStable();

      expect(fixture.nativeElement.textContent).toContain('Routes');
      expect(fixture.nativeElement.textContent).toContain('/about');
      expect(fixture.nativeElement.textContent).toContain('about.page.ts');
    });
  });
});
