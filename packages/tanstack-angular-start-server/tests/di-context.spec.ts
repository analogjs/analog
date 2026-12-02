import { Injectable, InjectionToken, inject } from '@angular/core';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@analogjs/tanstack-angular-router';
import { afterEach, describe, expect, it } from 'vitest';
import {
  START_REQUEST,
  configureAngularServerProviders,
  runInStartInjectionContext,
  runWithAngularServerContext,
} from '../src';
import { setStartEntryServerProviders } from '../src/di-context';

@Injectable({ providedIn: 'root' })
class ServerGreetingService {
  greet(name: string) {
    return `Hello from Angular DI, ${name}!`;
  }
}

const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
const OVERRIDDEN_TOKEN = new InjectionToken<string>('OVERRIDDEN_TOKEN');

describe('tanstack-angular-start-server DI bridge', () => {
  afterEach(() => {
    setStartEntryServerProviders([]);
    configureAngularServerProviders([]);
  });

  it('resolves root services and per-request START_REQUEST inside runWithAngularServerContext', async () => {
    const req = new Request('http://localhost/api/test', {
      headers: { 'x-test-user': 'Brandon' },
    });

    const result = await runWithAngularServerContext(req, async () => {
      // Simulate crossing an async boundary (e.g. middleware -> serverFn)
      await Promise.resolve();
      return runInStartInjectionContext(() => {
        const svc = inject(ServerGreetingService);
        const request = inject(START_REQUEST);
        const user = request.headers.get('x-test-user') ?? 'Guest';
        return svc.greet(user);
      });
    });

    expect(result).toBe('Hello from Angular DI, Brandon!');
  });

  it('merges start-entry shared providers with explicit server providers', async () => {
    setStartEntryServerProviders([
      { provide: API_BASE_URL, useValue: 'https://api.example.com' },
      { provide: OVERRIDDEN_TOKEN, useValue: 'from-start-entry' },
    ]);
    configureAngularServerProviders([
      { provide: OVERRIDDEN_TOKEN, useValue: 'from-server-config' },
    ]);

    const result = await runWithAngularServerContext(
      new Request('http://localhost/posts'),
      () => ({
        baseUrl: inject(API_BASE_URL),
        overridden: inject(OVERRIDDEN_TOKEN),
      }),
    );

    expect(result).toEqual({
      baseUrl: 'https://api.example.com',
      overridden: 'from-server-config',
    });
  });

  it('allows direct inject() in route beforeLoad and loader during SSR router.load()', async () => {
    setStartEntryServerProviders([
      { provide: API_BASE_URL, useValue: 'https://ssr.example.com' },
    ]);

    const rootRoute = createRootRoute({});
    const itemRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/items/$id',
      beforeLoad: () => {
        const req = inject(START_REQUEST);
        return { requestPath: new URL(req.url).pathname };
      },
      loader: ({ params, context }) => {
        const svc = inject(ServerGreetingService);
        const baseUrl = inject(API_BASE_URL);
        return {
          greeting: svc.greet(params.id),
          baseUrl,
          requestPath: context.requestPath,
        };
      },
    });

    const router = createRouter({
      routeTree: rootRoute.addChildren([itemRoute]),
      history: createMemoryHistory({ initialEntries: ['/items/99'] }),
      isServer: true,
    });

    await runWithAngularServerContext(
      new Request('http://localhost/items/99'),
      () => router.load(),
    );

    const itemMatch = router.state.matches.find(
      (m) => m.routeId === '/items/$id',
    );
    expect(itemMatch?.loaderData).toEqual({
      greeting: 'Hello from Angular DI, 99!',
      baseUrl: 'https://ssr.example.com',
      requestPath: '/items/99',
    });
  });

  it('allows direct inject() in server route handlers (function, object, and factory forms) after async boundaries', async () => {
    setStartEntryServerProviders([
      { provide: API_BASE_URL, useValue: 'https://handlers.example.com' },
    ]);

    const rootRoute = createRootRoute({});
    const directRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/api/direct',
      server: {
        handlers: {
          GET: async ({ request }: { request: Request }) => {
            const svc = inject(ServerGreetingService);
            const baseUrl = inject(API_BASE_URL);
            const req = inject(START_REQUEST);
            return Response.json({
              greeting: svc.greet('direct'),
              baseUrl,
              sameUrl: req.url === request.url,
            });
          },
        },
      },
    } as any);

    const factoryRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/api/factory',
      server: {
        handlers: ({
          createHandlers,
        }: {
          createHandlers: <T>(handlers: T) => T;
        }) =>
          createHandlers({
            POST: {
              handler: () => {
                const svc = inject(ServerGreetingService);
                const baseUrl = inject(API_BASE_URL);
                return Response.json({
                  greeting: svc.greet('factory'),
                  baseUrl,
                });
              },
            },
          }),
      },
    } as any);

    const req = new Request('http://localhost/api/direct');
    const directRes = await runWithAngularServerContext(req, async () => {
      // Simulate async middleware running before the server route handler
      await Promise.resolve();
      const handlers = (
        directRoute.options as unknown as {
          server: {
            handlers: {
              GET: (ctx: { request: Request }) => Promise<Response>;
            };
          };
        }
      ).server.handlers;
      return handlers.GET({ request: req });
    });

    expect(await directRes.json()).toEqual({
      greeting: 'Hello from Angular DI, direct!',
      baseUrl: 'https://handlers.example.com',
      sameUrl: true,
    });

    const factoryRes = await runWithAngularServerContext(
      new Request('http://localhost/api/factory', { method: 'POST' }),
      async () => {
        await Promise.resolve();
        const factory = (
          factoryRoute.options as unknown as {
            server: {
              handlers: (opts: { createHandlers: <T>(handlers: T) => T }) => {
                POST: { handler: () => Response };
              };
            };
          }
        ).server.handlers;
        const handlers = factory({ createHandlers: (d) => d });
        return handlers.POST.handler();
      },
    );

    expect(await factoryRes.json()).toEqual({
      greeting: 'Hello from Angular DI, factory!',
      baseUrl: 'https://handlers.example.com',
    });
  });

  it('allows serverProviders factory tokens to inject START_REQUEST and root services to inject shared tokens', async () => {
    const REQUEST_PATH = new InjectionToken<string>('REQUEST_PATH');
    @Injectable({ providedIn: 'root' })
    class RootTokenConsumer {
      readonly baseUrl = inject(API_BASE_URL);
    }

    setStartEntryServerProviders([
      { provide: API_BASE_URL, useValue: 'https://shared.example.com' },
      {
        provide: REQUEST_PATH,
        useFactory: () => new URL(inject(START_REQUEST).url).pathname,
      },
    ]);

    const first = await runWithAngularServerContext(
      new Request('http://localhost/first-req'),
      () => ({
        path: inject(REQUEST_PATH),
        baseUrl: inject(RootTokenConsumer).baseUrl,
      }),
    );

    const second = await runWithAngularServerContext(
      new Request('http://localhost/second-req'),
      () => ({
        path: inject(REQUEST_PATH),
        baseUrl: inject(RootTokenConsumer).baseUrl,
      }),
    );

    expect(first).toEqual({
      path: '/first-req',
      baseUrl: 'https://shared.example.com',
    });
    expect(second).toEqual({
      path: '/second-req',
      baseUrl: 'https://shared.example.com',
    });
  });
});
