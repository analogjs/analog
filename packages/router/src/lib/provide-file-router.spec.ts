import {
  APP_BOOTSTRAP_LISTENER,
  ApplicationRef,
  Component,
  ComponentRef,
  PLATFORM_ID,
  TransferState,
  makeStateKey,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import {
  HttpClient,
  HttpRequest,
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { ROUTES, Router } from '@angular/router';
import { $fetch } from 'ofetch';
import { lastValueFrom } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import {
  BASE_URL,
  INTERNAL_FETCH,
  REQUEST,
  type ServerRequest,
} from '../../tokens/src';

import { makeCacheKey } from './cache-key';
import { RouteExport } from './models';
import { ROUTE_JSON_LD_KEY } from './json-ld';
import { ROUTE_META_TAGS_KEY } from './meta-tags';
import {
  ANALOG_EXTRA_ROUTE_FILE_SOURCES,
  ExtraRouteFileSource,
} from './route-files';
import { provideFileRouter, withExtraRoutes } from './provide-file-router';
import { withContentRoutes } from '../../content/src/lib/with-content-routes';

@Component({
  selector: 'analogjs-stub-route-host',
  standalone: true,
  template: '',
})
class StubComponent {}

function stubModule(): Promise<RouteExport> {
  return Promise.resolve({ default: StubComponent });
}

describe('provideFileRouter integration', () => {
  it('should produce routes from extra file sources via DI', () => {
    const source: ExtraRouteFileSource = {
      files: {
        '/src/content/hello.md': () => stubModule(),
        '/src/content/docs/guide.md': () => stubModule(),
      },
      resolveModule: (_filename, fileLoader) =>
        fileLoader as () => Promise<RouteExport>,
    };

    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(),
        provideLocationMocks(),
        {
          provide: ANALOG_EXTRA_ROUTE_FILE_SOURCES,
          multi: true,
          useValue: source,
        },
      ],
    });

    const allRoutes = TestBed.inject(ROUTES);
    // ROUTES is a multi-token — flatten all provided arrays
    const flatRoutes = allRoutes.flat();

    // Content routes should be present in the merged output
    const helloRoute = flatRoutes.find((r) => r.path === 'hello');
    const docsRoute = flatRoutes.find((r) => r.path === 'docs');

    expect(helloRoute).toBeDefined();
    expect(docsRoute).toBeDefined();
    expect(docsRoute!.children).toBeDefined();
    expect(docsRoute!.children![0].path).toBe('guide');
  });

  it('should produce empty routes when no extra sources and no page files', () => {
    // ANALOG_ROUTE_FILES is {} in the test environment (not replaced by Vite),
    // so with no extra sources the factory should produce an empty array.
    // The __analog/routes debug route is auto-injected in dev mode but is
    // not a file route — filter it out when asserting on file-based routes.
    TestBed.configureTestingModule({
      providers: [provideFileRouter(), provideLocationMocks()],
    });

    const allRoutes = TestBed.inject(ROUTES);
    const flatRoutes = allRoutes
      .flat()
      .filter((r) => r.path !== '__analog/routes');

    expect(flatRoutes).toEqual([]);
  });

  it('should merge extra sources with correct route ordering', () => {
    const source: ExtraRouteFileSource = {
      files: {
        '/src/content/blog/[slug].md': () => stubModule(),
        '/src/content/blog/about.md': () => stubModule(),
        '/src/content/blog/[...not-found].md': () => stubModule(),
      },
      resolveModule: (_filename, fileLoader) =>
        fileLoader as () => Promise<RouteExport>,
    };

    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(),
        provideLocationMocks(),
        {
          provide: ANALOG_EXTRA_ROUTE_FILE_SOURCES,
          multi: true,
          useValue: source,
        },
      ],
    });

    const allRoutes = TestBed.inject(ROUTES);
    const flatRoutes = allRoutes.flat();
    const blogRoute = flatRoutes.find((r) => r.path === 'blog');

    expect(blogRoute).toBeDefined();
    expect(blogRoute!.children!.map((c) => c.path)).toEqual([
      'about', // static first
      ':slug', // dynamic second
      '**', // catchall last
    ]);
  });

  it('should allow withExtraRoutes to take priority over file routes', () => {
    const source: ExtraRouteFileSource = {
      files: {
        '/src/content/hello.md': () => stubModule(),
      },
      resolveModule: (_filename, fileLoader) =>
        fileLoader as () => Promise<RouteExport>,
    };

    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(
          withExtraRoutes([{ path: 'custom', component: StubComponent }]),
        ),
        provideLocationMocks(),
        {
          provide: ANALOG_EXTRA_ROUTE_FILE_SOURCES,
          multi: true,
          useValue: source,
        },
      ],
    });

    const allRoutes = TestBed.inject(ROUTES);
    // allRoutes is array-of-arrays from multi-provider
    // withExtraRoutes should appear before file routes
    const firstBatch = allRoutes[0];
    const customRoute = firstBatch?.find?.((r) => r.path === 'custom');

    expect(customRoute).toBeDefined();
  });

  it('should not throw when withContentRoutes() is passed as a feature', () => {
    // withContentRoutes() provides ANALOG_EXTRA_ROUTE_FILE_SOURCES through
    // the feature mechanism. In tests, ANALOG_CONTENT_ROUTE_FILES is {} (not
    // replaced by Vite), so no content routes are produced. This test verifies
    // the DI wiring doesn't throw — the feature's providers are correctly
    // registered and the factory can inject them.
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(withContentRoutes()),
        provideLocationMocks(),
      ],
    });

    const allRoutes = TestBed.inject(ROUTES);
    const flatRoutes = allRoutes
      .flat()
      .filter((r) => r.path !== '__analog/routes');

    // Both ANALOG_ROUTE_FILES and ANALOG_CONTENT_ROUTE_FILES are {} in tests
    expect(flatRoutes).toEqual([]);
  });

  it('should auto-inject __analog/routes debug route in dev mode', () => {
    TestBed.configureTestingModule({
      providers: [provideFileRouter(), provideLocationMocks()],
    });

    const allRoutes = TestBed.inject(ROUTES);
    const flatRoutes = allRoutes.flat();
    const debugRoute = flatRoutes.find((r) => r.path === '__analog/routes');

    // In dev mode (tests run with import.meta.env.DEV = true), the debug
    // route is automatically registered without needing withDebugRoutes().
    expect(debugRoute).toBeDefined();
    expect(debugRoute!.loadComponent).toBeTypeOf('function');
  });

  it('does not warn about withContentRoutes() when no content files exist', () => {
    // ANALOG_CONTENT_FILE_COUNT is 0 in tests (not replaced by Vite).
    const spy = vi.spyOn(console, 'warn');
    TestBed.configureTestingModule({
      providers: [provideFileRouter(), provideLocationMocks()],
    });

    TestBed.inject(ROUTES);

    expect(spy).not.toHaveBeenCalledWith(
      expect.stringContaining('withContentRoutes() is not configured'),
    );
    spy.mockRestore();
  });

  it('should register meta tag and JSON-LD listeners before first navigation', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(
          withExtraRoutes([
            {
              path: '',
              component: StubComponent,
              data: {
                [ROUTE_META_TAGS_KEY]: [
                  { name: 'description', content: 'Provide File Router Home' },
                ],
                [ROUTE_JSON_LD_KEY]: {
                  '@context': 'https://schema.org',
                  '@type': 'WebPage',
                  name: 'Provide File Router Home',
                },
              },
            },
          ]),
        ),
        provideLocationMocks(),
      ],
    });

    const router = TestBed.inject(Router);
    const document = TestBed.inject(DOCUMENT);

    await router.navigateByUrl('/');

    expect(
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute('content'),
    ).toBe('Provide File Router Home');
    expect(
      document
        .querySelector('script[data-analog-json-ld]')
        ?.textContent?.includes('Provide File Router Home'),
    ).toBe(true);
  });

  it('should apply requestContextInterceptor with a plain provideHttpClient()', () => {
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    TestBed.inject(HttpClient).get('/api/hello').subscribe();

    TestBed.inject(HttpTestingController)
      .expectOne(new URL('/api/hello', window.location.origin).href)
      .flush({});
  });

  it('stops restoring transferred responses once the app is stable', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(),
        provideLocationMocks(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const url = '/api/hello';
    TestBed.inject(TransferState).set(
      makeStateKey<unknown>(
        `analog_${makeCacheKey(new HttpRequest('GET', url), url)}`,
      ),
      { body: { cached: true } },
    );

    for (const listener of TestBed.inject(APP_BOOTSTRAP_LISTENER)) {
      listener({} as ComponentRef<unknown>);
    }
    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.inject(HttpClient).get(url).subscribe();

    TestBed.inject(HttpTestingController)
      .expectOne(new URL(url, window.location.origin).href)
      .flush({});
  });

  it('forwards incoming request cookies to /_analog/ page endpoints during SSR', async () => {
    let seenHeaders: Headers | undefined;
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(),
        provideLocationMocks(),
        provideHttpClient(),
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: BASE_URL, useValue: 'http://localhost:3000' },
        {
          provide: REQUEST,
          useValue: {
            headers: { cookie: 'authToken=ok' },
          } as unknown as ServerRequest,
        },
        {
          provide: INTERNAL_FETCH,
          useValue: $fetch.create(
            {},
            {
              fetch: async (_url, init) => {
                seenHeaders = new Headers(init?.headers);
                return Response.json({ loaded: true });
              },
            },
          ),
        },
      ],
    });

    const data = await lastValueFrom(
      TestBed.inject(HttpClient).get(
        'http://localhost:3000/api/_analog/pages/admin/index',
        { headers: { 'x-trace': '1' } },
      ),
    );

    expect(data).toEqual({ loaded: true });
    expect(seenHeaders?.get('cookie')).toBe('authToken=ok');
    expect(seenHeaders?.get('x-trace')).toBe('1');
  });
});
