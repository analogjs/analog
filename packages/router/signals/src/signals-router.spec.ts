import {
  HashLocationStrategy,
  LocationStrategy,
  ViewportScroller,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Input,
  signal,
  type Type,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { EMPTY, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type {
  EventType as EventTypeT,
  RouteMatch,
  RouterEvent,
  Routes,
} from './index';

// Import from the built secondary entry point so AOT-compiled signal input() and
// contentChildren() metadata on RouterOutlet / RouterLink / RouterLinkActive is verified.
const {
  ActivatedRoute,
  createRoutes,
  EventType,
  FormAction,
  injectLoad,
  injectLoadData,
  injectNavigate,
  injectParams,
  injectQuery,
  injectRouteData,
  isActive,
  LinkTo,
  NavigationCancellationCode,
  provideFileRouter,
  provideRouter,
  RedirectCommand,
  ROUTE_JSON_LD_KEY,
  ROUTE_META_TAGS_KEY,
  Router,
  ROUTER_OUTLET_DATA,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
  TitleStrategy,
  toRoute,
  withComponentInputBinding,
  withDisabledInitialNavigation,
  withEnabledBlockingInitialNavigation,
  withErrorBoundaries,
  withExtraRoutes,
  withGuards,
  withHashLocation,
  withInMemoryScrolling,
  withJsonLd,
  withMetaTags,
  withNavigationErrorHandler,
  withNavigationEvents,
  withRequestContext,
  withResolvers,
  withRouterConfig,
  withTitleStrategy,
} = await vi.importActual<typeof import('./index')>('@analogjs/router/signals');

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a
      id="home-link"
      routerLink="/home"
      routerLinkActive="active"
      [routerLinkActiveOptions]="{ exact: true }"
      >Home</a
    >
    <a
      id="user-link"
      [routerLink]="['/users', 42]"
      [queryParams]="{ tab: 'bio' }"
      fragment="top"
      routerLinkActive="active"
      >User</a
    >
    <router-outlet [routerOutletData]="'shell-ctx'" />
  `,
})
class AppShell {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="home">Home Page</p>`,
})
class HomePage {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p id="user">
      User {{ route.params()['id'] }} tab={{
        route.queryParams()['tab']
      }}
      frag={{ route.fragment() }} outlet={{ outletData() }}
    </p>
  `,
})
class UserPage {
  readonly route = inject(ActivatedRoute);
  readonly outletData = inject(ROUTER_OUTLET_DATA);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="bound">
    id={{ idVal() }} tab={{ tabVal() }} label={{ labelVal() }}
  </p>`,
})
class BoundPage {
  readonly idVal = signal<string | undefined>(undefined);
  readonly tabVal = signal<string | undefined>(undefined);
  readonly labelVal = signal<string | undefined>(undefined);

  @Input() set id(v: string | undefined) {
    this.idVal.set(v);
  }
  @Input() set tab(v: string | undefined) {
    this.tabVal.set(v);
  }
  @Input() set label(v: string | undefined) {
    this.labelVal.set(v);
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `<section id="layout">Layout:<router-outlet /></section>`,
})
class LayoutPage {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span id="child">Child {{ route.params()['slug'] }}</span>`,
})
class ChildPage {
  readonly route = inject(ActivatedRoute);
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="loaded">{{ data().message }}</p>`,
})
class LoadedPage {
  readonly data = injectLoad<() => Promise<{ message: string }>>();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="typed-loaded">
    {{ paramId() }}|{{ allParams()['id'] }}|{{ rawLoad().message }}|{{
      loadData().message
    }}
  </p>`,
})
class TypedOverloadPage {
  readonly paramId = injectParams('id');
  readonly allParams = (
    injectParams as (path: string) => () => Record<string, unknown>
  )('/items/[id]');
  readonly rawLoad = (
    injectLoad as (path: string) => () => { message: string }
  )('/items/[id]');
  readonly loadData = (
    injectLoadData as (path: string) => () => { message: string }
  )('/items/[id]');
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinkTo, RouterLinkActive],
  template: `
    <a
      id="typed-link"
      [linkTo]="dest()"
      [from]="fromPath()"
      routerLinkActive="active"
      >Link</a
    >
    <p id="typed-state">
      {{ params()['id'] }}|{{ query()['tab'] }}|{{ data()['role'] }}
    </p>
  `,
})
class TypedRoutingPage {
  readonly dest = signal<any>({
    path: './posts',
    query: { tab: 'new' },
    hash: 'top',
  });
  readonly fromPath = signal<any>('/users/[id]');
  readonly params = (
    injectParams as (path: string) => () => Record<string, unknown>
  )('/users/[id]');
  readonly query = (
    injectQuery as (path: string) => () => Record<string, unknown>
  )('/users/[id]');
  readonly data = (
    injectRouteData as (path: string) => () => Record<string, unknown>
  )('/users/[id]');
  readonly navigate = (
    injectNavigate as (
      from: string,
    ) => (target: string, ...args: unknown[]) => Promise<boolean>
  )('/users/[id]');
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="catchall">
    {{ JSON.stringify(params()['slug'] ?? null) }}
  </p>`,
})
class CatchAllPage {
  protected readonly JSON = JSON;
  readonly params = (
    injectParams as (path: string) => () => Record<string, unknown>
  )('/docs/[[...slug]]');
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormAction],
  template: `
    <form
      id="contact-form"
      method="post"
      (onSuccess)="onSuccess($event)"
      (onError)="onError($event)"
    >
      <input name="email" value="test@analogjs.org" />
      <button type="submit">Send</button>
    </form>
  `,
})
class FormPage {
  success: unknown;
  error: unknown;
  onSuccess(res: unknown) {
    this.success = res;
  }
  onError(err: unknown) {
    this.error = err;
  }
}

describe('@analogjs/router/signals', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function setup(
    routes: Routes,
    features: Parameters<typeof provideRouter>[1][] = [],
  ) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withDisabledInitialNavigation(), ...features),
      ],
    });
    const fixture = TestBed.createComponent(AppShell);
    const router = TestBed.inject(Router);
    await fixture.whenStable();
    return { fixture, router };
  }

  it('navigates between routes, updates ActivatedRoute signals, outlet data, and RouterLinkActive', async () => {
    const { fixture, router } = await setup([
      { path: 'home', component: HomePage },
      { path: 'users/:id', component: UserPage },
    ]);

    const activeUser = TestBed.runInInjectionContext(() =>
      isActive('/users/42', router, { paths: 'exact', queryParams: 'ignored' }),
    );

    expect(await router.navigateByUrl('/home')).toBe(true);
    await fixture.whenStable();

    expect(router.url()).toBe('/home');
    expect(fixture.nativeElement.querySelector('#home')?.textContent).toBe(
      'Home Page',
    );
    expect(
      fixture.nativeElement
        .querySelector('#home-link')
        .classList.contains('active'),
    ).toBe(true);
    expect(activeUser()).toBe(false);

    fixture.nativeElement.querySelector('#user-link').click();
    await fixture.whenStable();

    expect(router.url()).toBe('/users/42?tab=bio#top');
    expect(
      fixture.nativeElement.querySelector('#user')?.textContent?.trim(),
    ).toBe('User 42 tab=bio frag=top outlet=shell-ctx');
    expect(
      fixture.nativeElement
        .querySelector('#home-link')
        .classList.contains('active'),
    ).toBe(false);
    expect(
      fixture.nativeElement
        .querySelector('#user-link')
        .classList.contains('active'),
    ).toBe(true);
    expect(activeUser()).toBe(true);
  });

  it('supports lazy loadComponent, loadChildren, redirects, and nested outlets', async () => {
    const { fixture, router } = await setup([
      { path: '', pathMatch: 'full', redirectTo: 'blog/hello' },
      {
        path: 'blog',
        loadComponent: () => Promise.resolve({ default: LayoutPage }),
        loadChildren: () =>
          Promise.resolve([
            {
              path: ':slug',
              loadComponent: () => Promise.resolve(ChildPage),
            },
          ]),
      },
    ]);

    expect(await router.navigateByUrl('/')).toBe(true);
    await fixture.whenStable();

    expect(router.url()).toBe('/blog/hello');
    expect(
      fixture.nativeElement.querySelector('#layout')?.textContent,
    ).toContain('Layout:');
    expect(fixture.nativeElement.querySelector('#child')?.textContent).toBe(
      'Child hello',
    );
  });

  it('runs guards (sync, Promise, Observable, RedirectCommand, canDeactivate) with withGuards()', async () => {
    let allowLeave = false;
    const { fixture, router } = await setup(
      [
        { path: 'login', component: HomePage },
        {
          path: 'secret',
          component: UserPage,
          canActivate: [
            () => of(new RedirectCommand(router.parseUrl('/login'))),
          ],
        },
        {
          path: 'edit',
          component: HomePage,
          canDeactivate: [() => Promise.resolve(allowLeave)],
        },
      ],
      [withGuards()],
    );

    expect(await router.navigateByUrl('/secret')).toBe(true);
    await fixture.whenStable();
    expect(router.url()).toBe('/login');

    expect(await router.navigateByUrl('/edit')).toBe(true);
    await fixture.whenStable();
    expect(router.url()).toBe('/edit');

    expect(await router.navigateByUrl('/login')).toBe(false);
    expect(router.url()).toBe('/edit');

    allowLeave = true;
    expect(await router.navigateByUrl('/login')).toBe(true);
    await fixture.whenStable();
    expect(router.url()).toBe('/login');
  });

  it('resolves sync, Promise, Observable data and cancels on EMPTY with withResolvers()', async () => {
    const events: RouterEvent[] = [];
    const { fixture, router } = await setup(
      [
        {
          path: 'loaded',
          component: LoadedPage,
          resolve: {
            load: () => of({ message: 'Hello from Observable' }),
          },
        },
        {
          path: 'empty',
          component: HomePage,
          resolve: {
            data: () => EMPTY,
          },
        },
      ],
      [withResolvers(), withNavigationEvents()],
    );

    const unsub = router.onEvent((e) => events.push(e));

    expect(await router.navigateByUrl('/loaded')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#loaded')?.textContent).toBe(
      'Hello from Observable',
    );

    expect(await router.navigateByUrl('/empty')).toBe(false);
    const cancel = events.find((e) => e.type === EventType.NavigationCancel);
    expect(cancel).toMatchObject({
      type: EventType.NavigationCancel,
      code: NavigationCancellationCode.NoDataFromResolver,
    });
    unsub();
  });

  it('binds params, queryParams, and resolved data to signal inputs with withComponentInputBinding()', async () => {
    const { fixture, router } = await setup(
      [
        {
          path: 'items/:id',
          component: BoundPage,
          resolve: {
            label: (route) => `item-${route.params['id']}`,
          },
        },
      ],
      [withResolvers(), withComponentInputBinding()],
    );

    expect(await router.navigateByUrl('/items/7?tab=specs')).toBe(true);
    await fixture.whenStable();
    expect(
      fixture.nativeElement.querySelector('#bound')?.textContent?.trim(),
    ).toBe('id=7 tab=specs label=item-7');

    expect(await router.navigateByUrl('/items/99?tab=reviews')).toBe(true);
    await fixture.whenStable();
    expect(
      fixture.nativeElement.querySelector('#bound')?.textContent?.trim(),
    ).toBe('id=99 tab=reviews label=item-99');
  });

  it('updates document title with withTitleStrategy() and meta tags with withMetaTags()', async () => {
    class PrefixedTitleStrategy extends TitleStrategy {
      private readonly title = inject(Title);
      override updateTitle(root: RouteMatch): void {
        const built = this.buildTitle(root);
        if (built) this.title.setTitle(`Analog | ${built}`);
      }
    }

    const { fixture, router } = await setup(
      [
        {
          path: 'about',
          component: HomePage,
          title: 'About',
          data: {
            [ROUTE_META_TAGS_KEY]: [
              { name: 'description', content: 'About Analog' },
              { property: 'og:title', content: 'About OG' },
            ],
          },
        },
        {
          path: 'home',
          component: HomePage,
          title: () => Promise.resolve('Home Dynamic'),
          data: {
            [ROUTE_META_TAGS_KEY]: [
              { name: 'description', content: 'Home Analog' },
            ],
          },
        },
      ],
      [
        withResolvers(),
        withTitleStrategy(PrefixedTitleStrategy),
        withMetaTags(),
      ],
    );

    const title = TestBed.inject(Title);
    const meta = TestBed.inject(Meta);

    expect(await router.navigateByUrl('/about')).toBe(true);
    await fixture.whenStable();
    expect(title.getTitle()).toBe('Analog | About');
    expect(meta.getTag('name="description"')?.content).toBe('About Analog');
    expect(meta.getTag('property="og:title"')?.content).toBe('About OG');

    expect(await router.navigateByUrl('/home')).toBe(true);
    await fixture.whenStable();
    expect(title.getTitle()).toBe('Analog | Home Dynamic');
    expect(meta.getTag('name="description"')?.content).toBe('Home Analog');
    expect(meta.getTag('property="og:title"')).toBeNull();
  });

  it('emits events to both router.onEvent and router.events Observable with withNavigationEvents()', async () => {
    const { router } = await setup(
      [{ path: 'home', component: HomePage }],
      [withNavigationEvents()],
    );

    const obsTypes: EventTypeT[] = [];
    const sub = router.events.subscribe((e) => obsTypes.push(e.type));

    await router.navigateByUrl('/home');
    expect(obsTypes).toEqual([
      EventType.NavigationStart,
      EventType.RoutesRecognized,
      EventType.NavigationEnd,
    ]);
    expect(router.lastEvent()?.type).toBe(EventType.NavigationEnd);
    sub.unsubscribe();
  });

  it('handles navigation errors and recovers via RedirectCommand with withNavigationErrorHandler()', async () => {
    const onError = vi.fn((_err: unknown, url) => {
      if (url.toString() === '/missing') {
        return new RedirectCommand(TestBed.inject(Router).parseUrl('/home'));
      }
      return undefined;
    });

    const { fixture, router } = await setup(
      [{ path: 'home', component: HomePage }],
      [
        withNavigationErrorHandler(onError),
        withRouterConfig({ resolveNavigationPromiseOnError: true }),
      ],
    );

    expect(await router.navigateByUrl('/missing')).toBe(true);
    await fixture.whenStable();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(router.url()).toBe('/home');
  });

  it('loads an index page only at its own URL', async () => {
    const loaded: string[] = [];
    const page = (name: string, component: Type<unknown>) => () => {
      loaded.push(name);
      return Promise.resolve({ default: component });
    };
    const routes = createRoutes(
      {
        '/src/app/pages/(home).page.ts': page('home', HomePage),
        '/src/app/pages/about.page.ts': page('about', ChildPage),
      },
      (_filename, fileLoader) => fileLoader,
    );

    const { router } = await setup(routes);

    expect(await router.navigateByUrl('/about')).toBe(true);
    expect(loaded).toEqual(['about']);

    expect(await router.navigateByUrl('/')).toBe(true);
    expect(loaded).toEqual(['about', 'home']);
  });

  it('builds Analog file-based routes with createRoutes() including groups, params, optional catch-alls, and routeMeta', async () => {
    const routes = createRoutes(
      {
        '/src/app/pages/index.page.ts': async () => ({
          default: HomePage,
          routeMeta: {
            title: 'Landing',
            meta: [{ name: 'description', content: 'Landing page' }],
          },
        }),
        '/src/app/pages/(auth)/login.page.ts': async () => ({
          default: HomePage,
          routeMeta: { title: 'Sign In' },
        }),
        '/src/app/pages/blog.page.ts': async () => ({
          default: LayoutPage,
        }),
        '/src/app/pages/blog/[slug].page.ts': async () => ({
          default: ChildPage,
          routeMeta: { title: 'Post' },
        }),
        '/src/app/pages/docs/[[...slug]].page.ts': async () => ({
          default: ChildPage,
        }),
      },
      (_filename, loader) => loader,
    );

    const { fixture, router } = await setup(routes, [
      withResolvers(),
      withTitleStrategy(),
      withMetaTags(),
    ]);

    const title = TestBed.inject(Title);
    const meta = TestBed.inject(Meta);

    expect(await router.navigateByUrl('/')).toBe(true);
    await fixture.whenStable();
    expect(title.getTitle()).toBe('Landing');
    expect(meta.getTag('name="description"')?.content).toBe('Landing page');

    expect(await router.navigateByUrl('/login')).toBe(true);
    await fixture.whenStable();
    expect(title.getTitle()).toBe('Sign In');

    expect(await router.navigateByUrl('/blog/analog-signals')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#child')?.textContent).toBe(
      'Child analog-signals',
    );

    // Optional catch-all matches both /docs and /docs/a/b/c
    expect(await router.navigateByUrl('/docs')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#child')?.textContent).toBe(
      'Child ',
    );

    expect(await router.navigateByUrl('/docs/guides/routing/signals')).toBe(
      true,
    );
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#child')?.textContent).toBe(
      'Child guides/routing/signals',
    );
  });

  it('wires provideFileRouter() with withExtraRoutes() and includes resolvers by default', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(
          withDisabledInitialNavigation(),
          withExtraRoutes([
            {
              path: 'extra',
              component: LoadedPage,
              resolve: {
                load: () =>
                  Promise.resolve({ message: 'Default resolver works' }),
              },
            },
          ]),
        ),
      ],
    });

    const fixture = TestBed.createComponent(AppShell);
    const router = TestBed.inject(Router);
    await fixture.whenStable();

    expect(await router.navigateByUrl('/extra')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#loaded')?.textContent).toBe(
      'Default resolver works',
    );
  });

  it('injects, updates, and removes JSON-LD script tags with withJsonLd()', async () => {
    const { fixture, router } = await setup(
      [
        {
          path: 'product',
          component: HomePage,
          data: {
            [ROUTE_JSON_LD_KEY]: {
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: 'Phone XL',
            },
          },
        },
        { path: 'plain', component: HomePage },
      ],
      [withJsonLd()],
    );

    expect(await router.navigateByUrl('/product')).toBe(true);
    await fixture.whenStable();
    const scripts = document.querySelectorAll('script[data-analog-json-ld]');
    expect(scripts.length).toBe(1);
    expect(JSON.parse(scripts[0].textContent ?? '')).toMatchObject({
      '@type': 'Product',
      name: 'Phone XL',
    });

    expect(await router.navigateByUrl('/plain')).toBe(true);
    await fixture.whenStable();
    expect(
      document.querySelectorAll('script[data-analog-json-ld]').length,
    ).toBe(0);
  });

  it('warns in dev mode when route features or events are used without their with*() providers', async () => {
    const warnSpy = vi
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined);
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    try {
      const { router } = await setup([
        {
          path: 'guarded',
          component: HomePage,
          title: 'Secret',
          canActivate: [() => true],
          resolve: { data: () => 'ok' },
          data: {
            [ROUTE_META_TAGS_KEY]: [{ name: 'description', content: 'desc' }],
            [ROUTE_JSON_LD_KEY]: {
              '@context': 'https://schema.org',
              '@type': 'WebPage',
            },
          },
        },
      ]);

      const unsub = router.onEvent(() => undefined);
      unsub();
      const evSub = router.events.subscribe(() => undefined);
      evSub.unsubscribe();
      await router.navigateByUrl('/guarded');

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('withGuards()'),
      );
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('withResolvers()'),
      );
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('withTitleStrategy()'),
      );
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('withMetaTags()'),
      );
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('withJsonLd()'),
      );
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('withNavigationEvents()'),
      );
    } finally {
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('supports route-path overloads on injectParams, injectLoad, and injectLoadData', async () => {
    const { fixture, router } = await setup(
      [
        {
          path: 'items/:id',
          component: TypedOverloadPage,
          resolve: {
            load: (route) =>
              Promise.resolve({ message: `loaded-${route.params['id']}` }),
          },
        },
        {
          path: 'items-response/:id',
          component: HomePage,
          resolve: {
            load: () => new Response('redirect'),
          },
        },
      ],
      [withResolvers()],
    );

    expect(await router.navigateByUrl('/items/42')).toBe(true);
    await fixture.whenStable();
    expect(
      fixture.nativeElement.querySelector('#typed-loaded')?.textContent?.trim(),
    ).toBe('42|42|loaded-42|loaded-42');

    expect(await router.navigateByUrl('/items/99')).toBe(true);
    await fixture.whenStable();
    expect(
      fixture.nativeElement.querySelector('#typed-loaded')?.textContent?.trim(),
    ).toBe('99|99|loaded-99|loaded-99');
  });

  it('registers HTTP request context interceptors only when withRequestContext() is enabled', async () => {
    const feature = withRequestContext();
    expect(feature.ɵkind).toBe(102);
    expect(feature.ɵproviders.length).toBe(3);

    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(
          withDisabledInitialNavigation(),
          withRequestContext(),
          withExtraRoutes([{ path: 'ok', component: HomePage }]),
        ),
      ],
    });
    const router = TestBed.inject(Router);
    expect(await router.navigateByUrl('/ok')).toBe(true);
  });

  it('supports typed routing: toRoute, LinkTo, scoped injectNavigate, injectQuery, injectRouteData, and catch-all injectParams', async () => {
    const built = (toRoute as (path: string, opts?: unknown) => any)(
      '/users/[id]',
      { params: { id: 42 }, query: { tab: 'bio' }, hash: 'top' },
    );
    expect(built).toEqual({
      path: ['/', 'users', '42'],
      queryParams: { tab: 'bio' },
      fragment: 'top',
    });

    const docsRoutes = createRoutes(
      {
        '/src/app/pages/docs/[[...slug]].page.ts': async () => ({
          default: CatchAllPage,
        }),
      },
      (_filename, loader) => loader,
    );

    const { fixture, router } = await setup(
      [
        { path: 'users', component: HomePage },
        {
          path: 'users/:id',
          component: TypedRoutingPage,
          data: { role: 'admin' },
        },
        { path: 'users/:id/posts', component: ChildPage },
        ...docsRoutes,
      ],
      [withResolvers()],
    );

    expect(await router.navigateByUrl('/users/42?tab=profile')).toBe(true);
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('#typed-state')?.textContent?.trim(),
    ).toBe('42|profile|admin');
    const linkEl = fixture.nativeElement.querySelector(
      '#typed-link',
    ) as HTMLAnchorElement;
    expect(linkEl.getAttribute('href')).toBe('/users/42/posts?tab=new#top');

    // Navigate via clicking [linkTo]
    linkEl.click();
    await fixture.whenStable();
    expect(router.url()).toBe('/users/42/posts?tab=new#top');

    // Return to /users/42 and test scoped injectNavigate with relative targets & updater fns
    expect(await router.navigateByUrl('/users/42?tab=profile')).toBe(true);
    await fixture.whenStable();
    const outletCmp = fixture.debugElement.children.find(
      (c) => c.componentInstance instanceof TypedRoutingPage,
    )?.componentInstance as TypedRoutingPage;
    expect(
      await outletCmp.navigate('.', {
        params: (prev: { id: string }) => ({ id: Number(prev.id) + 1 }),
        query: (prev: { tab: string }) => ({ tab: `${prev.tab}-next` }),
      }),
    ).toBe(true);
    await fixture.whenStable();
    expect(router.url()).toBe('/users/43?tab=profile-next');
    expect(
      fixture.nativeElement.querySelector('#typed-state')?.textContent?.trim(),
    ).toBe('43|profile-next|admin');

    expect(await outletCmp.navigate('..')).toBe(true);
    await fixture.whenStable();
    expect(router.url()).toBe('/users');

    // Optional catch-all returns string[] when segments exist and undefined when empty
    expect(await router.navigateByUrl('/docs')).toBe(true);
    await fixture.whenStable();
    expect(
      fixture.nativeElement.querySelector('#catchall')?.textContent?.trim(),
    ).toBe('null');

    expect(await router.navigateByUrl('/docs/guides/routing/signals')).toBe(
      true,
    );
    await fixture.whenStable();
    expect(
      fixture.nativeElement.querySelector('#catchall')?.textContent?.trim(),
    ).toBe('["guides","routing","signals"]');
  });

  it('provides HashLocationStrategy with withHashLocation()', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'home', component: HomePage }],
          withDisabledInitialNavigation(),
          withHashLocation(),
        ),
      ],
    });
    expect(TestBed.inject(LocationStrategy)).toBeInstanceOf(
      HashLocationStrategy,
    );
  });

  it('scrolls to top on navigation with withInMemoryScrolling()', async () => {
    const { fixture, router } = await setup(
      [
        { path: 'home', component: HomePage },
        { path: 'users/:id', component: UserPage },
      ],
      [withInMemoryScrolling({ scrollPositionRestoration: 'top' })],
    );

    const scroller = TestBed.inject(ViewportScroller);
    const scrollSpy = vi
      .spyOn(scroller, 'scrollToPosition')
      .mockImplementation(() => undefined);

    try {
      expect(await router.navigateByUrl('/home')).toBe(true);
      await fixture.whenStable();
      await vi.waitFor(() => {
        expect(scrollSpy).toHaveBeenCalledWith([0, 0]);
      });
    } finally {
      scrollSpy.mockRestore();
    }
  });

  it('registers blocking initial navigation with withEnabledBlockingInitialNavigation()', () => {
    const feature = withEnabledBlockingInitialNavigation();
    expect(feature.ɵkind).toBe(10);
    expect(feature.ɵproviders.length).toBe(3);
  });

  it('submits FormAction forms and emits onSuccess', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    try {
      TestBed.configureTestingModule({
        providers: [
          provideFileRouter(
            withDisabledInitialNavigation(),
            withExtraRoutes([{ path: 'contact', component: FormPage }]),
          ),
        ],
      });
      const fixture = TestBed.createComponent(AppShell);
      const router = TestBed.inject(Router);
      await fixture.whenStable();

      expect(await router.navigateByUrl('/contact')).toBe(true);
      await fixture.whenStable();

      const form = fixture.nativeElement.querySelector(
        '#contact-form',
      ) as HTMLFormElement;
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );

      const formCmp = fixture.debugElement.children.find(
        (c) => c.componentInstance instanceof FormPage,
      )?.componentInstance as FormPage;

      await vi.waitFor(() => {
        expect(formCmp.success).toEqual({ ok: true });
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('only sets the error input on error components that declare it', async () => {
    @Component({
      standalone: true,
      selector: 'app-error-no-input',
      template: 'Error caught',
    })
    class ErrorCmpNoInput {}

    @Component({
      standalone: true,
      selector: 'app-throws',
      template: '',
    })
    class ThrowsCmp {
      constructor() {
        throw new Error('Throws!');
      }
    }

    const { fixture, router } = await setup(
      [
        {
          path: 'throws',
          component: ThrowsCmp,
          errorComponent: ErrorCmpNoInput,
        },
      ],
      [withErrorBoundaries()],
    );

    expect(await router.navigateByUrl('/throws')).toBe(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Error caught');
  });
});
