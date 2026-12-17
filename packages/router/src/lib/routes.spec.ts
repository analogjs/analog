import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Route,
  Router,
  Routes,
  UrlSegment,
} from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { ROUTE_JSON_LD_KEY } from './json-ld';
import { RouteExport, RouteMeta } from './models';
import { createRoutes } from './routes';
import { createRoutes as createBaseRoutes } from './route-builder';
import { Files } from './route-files';
import { ROUTE_META_TAGS_KEY } from './meta-tags';
import { ANALOG_META_KEY } from './endpoints';

describe('routes', () => {
  class RouteComponent {}

  it('should return an empty array of routes when files record is empty', () => {
    const routes = createRoutes({});
    expect(routes).toEqual([]);
  });

  describe('a TSRX page route', () => {
    const files: Files = {
      '/src/app/pages/users/[id].page.tsrx': () =>
        Promise.resolve<RouteExport>({ default: RouteComponent }),
    };

    it('should derive its path like a .page.ts route', () => {
      const [route] = createRoutes(files);
      expect(route.path).toBe('users');
    });
  });

  describe('a root static route', () => {
    const files: Files = {
      '/src/app/pages/about.page.ts': () =>
        Promise.resolve<RouteExport>({
          default: RouteComponent,
          routeMeta: {
            title: 'About',
          },
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('about');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });

    it('should contain the route meta properties in the inner route', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.title).toBe('About');
    });
  });

  describe('a root redirect route without default export', () => {
    const files: Files = {
      '/src/app/pages/index.page.ts': () =>
        Promise.resolve({
          routeMeta: {
            redirectTo: '/blog',
            pathMatch: 'full',
          },
        } as unknown as RouteExport),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should return a redirect-only child route config', async () => {
      const routes = (await route.loadChildren?.()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.redirectTo).toBe('/blog');
      expect(innerRoute.pathMatch).toBe('full');
      expect(innerRoute.component).toBeUndefined();
      expect(innerRoute.children).toBeUndefined();
    });
  });

  describe('a nested static route', () => {
    const files: Files = {
      '/src/app/pages/auth/login.page.ts': () =>
        Promise.resolve<RouteExport>({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('auth');
      expect(route.children[0].path).toBe('login');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.children[0].loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a nested static route with pathless segments', () => {
    const files: Files = {
      '/src/app/pages/(foo)/auth/(bar)/login.page.ts': () =>
        Promise.resolve<RouteExport>({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('');
      expect(route.children[0].path).toBe('auth');
      expect(route.children[0].children[0].path).toBe('');
      expect(route.children[0].children[0].children[0].path).toBe('login');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes =
        (await route.children[0].children[0].children[0].loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a root dynamic route', () => {
    const files: Files = {
      '/src/app/pages/blog.[slug].page.ts': () =>
        Promise.resolve({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('blog/:slug');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a root dynamic route with multiple dynamic segments', () => {
    const files: Files = {
      '/src/app/pages/categories.[categoryId].products.[productId].page.ts':
        () => Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('categories/:categoryId/products/:productId');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a root dynamic route with multiple dynamic segments and page suffix', () => {
    const files: Files = {
      '/app/pages/[productId].[partId].page.ts': () =>
        Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe(':productId/:partId');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a nested dynamic route', () => {
    const files: Files = {
      '/src/app/pages/[categoryId]/[productId].page.ts': () =>
        Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe(':categoryId');
      expect(route.children[0].path).toBe(':productId');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.children[0].loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('an index route', () => {
    const files: Files = {
      '/src/app/pages/index.page.ts': () =>
        Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a named index route', () => {
    const files: Files = {
      '/src/app/pages/(home).page.ts': () =>
        Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a layout route', () => {
    class LayoutComponent {}

    const files: Files = {
      '/src/app/pages/products.page.ts': () =>
        Promise.resolve({ default: LayoutComponent }),
      '/src/app/pages/products/[productId].page.ts': () =>
        Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const layoutRoute = routes[0];

    describe('layout route', () => {
      it('should have a path', () => {
        expect(layoutRoute.path).toBe('products');
      });

      it('should have a loadChildren property', () => {
        expect(layoutRoute.loadChildren).toBeDefined();
        expect(typeof layoutRoute.loadChildren).toBe('function');
      });

      it('should return an array of one route config from the loadChildren property', async () => {
        const routes = (await layoutRoute.loadChildren()) as Route[];

        expect(routes.length).toBe(1);

        const innerRoute = routes.shift();

        expect(innerRoute.path).toBe('');
        expect(innerRoute.component).toBe(LayoutComponent);
      });
    });

    describe('child route', () => {
      it('should come from the layout route', async () => {
        const routes = (await layoutRoute.loadChildren()) as Route[];
        const innerRoute = routes.shift();

        expect(innerRoute.path).toBe('');
        expect(innerRoute.children).toBeDefined();

        const childRoute = innerRoute.children.shift();

        expect(childRoute.path).toBe(':productId');
        expect(childRoute.loadChildren).toBeDefined();

        const innerChildRoutes = (await childRoute.loadChildren()) as Route[];
        const innerChildRoute = innerChildRoutes[0];

        expect(innerChildRoute.path).toBe('');
        expect(innerChildRoute.component).toBe(RouteComponent);
      });
    });
  });

  describe('a pathless layout route', () => {
    class LayoutComponent {}

    const files: Files = {
      '/src/app/pages/(auth).page.ts': () =>
        Promise.resolve({ default: LayoutComponent }),
      '/src/app/pages/(auth)/login.page.ts': () =>
        Promise.resolve({ default: RouteComponent }),
    };

    const routes = createRoutes(files);
    const layoutRoute = routes[0];

    describe('layout route', () => {
      it('should have a path', () => {
        expect(layoutRoute.path).toBe('');
      });

      it('should have a loadChildren property', () => {
        expect(layoutRoute.loadChildren).toBeDefined();
        expect(typeof layoutRoute.loadChildren).toBe('function');
      });

      it('should return an array of one route config from the loadChildren property', async () => {
        const routes = (await layoutRoute.loadChildren()) as Route[];

        expect(routes.length).toBe(1);

        const innerRoute = routes.shift();

        expect(innerRoute.path).toBe('');
        expect(innerRoute.component).toBe(LayoutComponent);
      });
    });

    describe('child route', () => {
      it('should come from the layout route', async () => {
        const routes = (await layoutRoute.loadChildren()) as Route[];
        const innerRoute = routes.shift();

        expect(innerRoute.path).toBe('');
        expect(innerRoute.children).toBeDefined();

        const childRoute = innerRoute.children.shift();

        expect(childRoute.path).toBe('login');
        expect(childRoute.loadChildren).toBeDefined();

        const innerChildRoutes = (await childRoute.loadChildren()) as Route[];
        const innerChildRoute = innerChildRoutes[0];

        expect(innerChildRoute.path).toBe('');
        expect(innerChildRoute.component).toBe(RouteComponent);
      });
    });
  });

  describe('a catchall route', () => {
    const files: Files = {
      '/src/app/pages/[...not-found].page.ts': () =>
        Promise.resolve({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('**');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a catchall route with page suffix', () => {
    const files: Files = {
      '/src/app/pages/[...page-not-found].page.ts': () =>
        Promise.resolve({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a path', () => {
      expect(route.path).toBe('**');
    });

    it('should have a loadChildren property', () => {
      expect(route.loadChildren).toBeDefined();
      expect(typeof route.loadChildren).toBe('function');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await route.loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('a nested catchall route', () => {
    const files: Files = {
      '/src/app/pages/users/[...not-found].page.ts': () =>
        Promise.resolve({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const parentRoute = routes[0];

    it('should have a path', () => {
      expect(parentRoute.path).toBe('users');
      expect(parentRoute.children[0].path).toBe('**');
    });

    it('should return an array of one route config from the loadChildren property', async () => {
      const routes = (await parentRoute.children[0].loadChildren()) as Route[];

      expect(routes.length).toBe(1);

      const innerRoute = routes.shift();

      expect(innerRoute.path).toBe('');
      expect(innerRoute.component).toBe(RouteComponent);
    });
  });

  describe('an optional catchall route (root)', () => {
    const files: Files = {
      '/src/app/pages/[[...slug]].page.ts': () =>
        Promise.resolve({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const route = routes[0];

    it('should have a root path', () => {
      expect(route.path).toBe('');
    });

    it('should return base and matcher routes from loadChildren', async () => {
      const innerRoutes = (await route.loadChildren()) as Route[];
      expect(innerRoutes.length).toBe(2);

      const base = innerRoutes[0];
      expect(base.path).toBe('');
      expect(base.component).toBe(RouteComponent);

      const opt = innerRoutes[1] as unknown as { matcher: any; component: any };
      expect(opt.matcher).toBeDefined();
      expect(typeof opt.matcher).toBe('function');
      expect(opt.component).toBe(RouteComponent);

      // matcher returns null for empty remainder and consumes segments otherwise
      expect(opt.matcher([])).toBeNull();
      const match = opt.matcher([
        new UrlSegment('a', {}),
        new UrlSegment('b', {}),
      ]);
      expect(match).toBeTruthy();
      expect(match.consumed.length).toBe(2);
      expect(match.posParams.slug.path).toBe('a/b');
    });
  });

  describe('an optional catchall route (nested)', () => {
    const files: Files = {
      '/src/app/pages/docs/[[...slug]].page.ts': () =>
        Promise.resolve({
          default: RouteComponent,
        }),
    };

    const routes = createRoutes(files);
    const parent = routes[0];

    it('should have a parent path', () => {
      expect(parent.path).toBe('docs');
    });

    it('should return base and matcher routes from nested loadChildren', async () => {
      const page = parent.children![0];
      const leaf = (await page.loadChildren!()) as Route[];

      expect(leaf.length).toBe(2);

      const base = leaf[0];
      expect(base.path).toBe('');
      expect(base.component).toBe(RouteComponent);

      const opt = leaf[1] as unknown as { matcher: any; component: any };
      expect(opt.matcher).toBeDefined();
      expect(typeof opt.matcher).toBe('function');
      expect(opt.component).toBe(RouteComponent);
    });
  });

  describe('a route with meta tags', () => {
    async function setup(routeMeta: RouteMeta) {
      const files: Files = {
        '/src/app/pages/index.page.ts': () =>
          Promise.resolve({ default: RouteComponent, routeMeta }),
      };
      const moduleRoute = createRoutes(files)[0];
      const resolvedRoutes = (await moduleRoute.loadChildren?.()) as Route[];

      return { resolvedRoute: resolvedRoutes[0] };
    }

    it('should add meta tags to data dictionary when they are defined as array', async () => {
      const routeMeta: RouteMeta = {
        data: { foo: 'bar' },
        resolve: { x: () => of('y'), load: expect.anything() },
        meta: [
          { charset: 'utf-8' },
          {
            name: 'description',
            content: 'Books Description',
          },
        ],
      };
      const { resolvedRoute } = await setup(routeMeta);

      expect(resolvedRoute.data).toEqual({
        ...routeMeta.data,
        [ROUTE_META_TAGS_KEY]: routeMeta.meta,
      });
      // routeMeta.data should not be mutated
      expect(routeMeta.data).not.toBe(resolvedRoute.data);
      // routeMeta.resolve should not be changed
      expect(resolvedRoute.resolve).toStrictEqual(routeMeta.resolve);
    });

    it('should add meta tags to resolve dictionary when they are defined as resolver', async () => {
      const routeMeta: RouteMeta = {
        resolve: { foo: () => of('bar') },
        data: { x: 1, y: 2 },
        meta: () =>
          of([
            { charset: 'utf-8' },
            {
              name: 'description',
              content: 'Books Description',
            },
          ]),
      };
      const { resolvedRoute } = await setup(routeMeta);

      expect(resolvedRoute.resolve).toEqual({
        ...routeMeta.resolve,
        [ROUTE_META_TAGS_KEY]: routeMeta.meta,
        load: expect.anything(),
      });
      // routeMeta.resolve should not be mutated
      expect(routeMeta.resolve).not.toBe(resolvedRoute.resolve);
      // routeMeta.data should not be changed
      expect(resolvedRoute.data).toBe(routeMeta.data);
    });
  });

  describe('a route with JSON-LD', () => {
    async function setup(fileExport: RouteExport) {
      const files: Files = {
        '/src/app/pages/index.page.ts': () => Promise.resolve(fileExport),
      };
      const moduleRoute = createRoutes(files)[0];
      const resolvedRoutes = (await moduleRoute.loadChildren?.()) as Route[];

      return { resolvedRoute: resolvedRoutes[0] };
    }

    it('should add static JSON-LD to the route data dictionary', async () => {
      const routeMeta: RouteMeta = {
        data: { foo: 'bar' },
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: 'Hello Analog',
        },
      };
      const { resolvedRoute } = await setup({
        default: RouteComponent,
        routeMeta,
      });

      expect(resolvedRoute.data).toEqual({
        ...routeMeta.data,
        [ROUTE_JSON_LD_KEY]: routeMeta.jsonLd,
      });
      expect(routeMeta.data).not.toBe(resolvedRoute.data);
      expect(resolvedRoute.resolve).toEqual({
        load: expect.anything(),
      });
    });

    it('should add JSON-LD resolvers to the route resolve dictionary', async () => {
      const routeMeta: RouteMeta = {
        resolve: { foo: () => of('bar') },
        jsonLd: () =>
          of({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: 'AnalogJS Pro',
          }),
      };
      const { resolvedRoute } = await setup({
        default: RouteComponent,
        routeMeta,
      });

      expect(resolvedRoute.resolve).toEqual({
        ...routeMeta.resolve,
        [ROUTE_JSON_LD_KEY]: routeMeta.jsonLd,
        load: expect.anything(),
      });
    });

    it('should add JSON-LD array with multiple entries to route data', async () => {
      const jsonLdArray = [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Site',
        },
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Catalog',
        },
      ];
      const { resolvedRoute } = await setup({
        default: RouteComponent,
        routeMeta: { jsonLd: jsonLdArray },
      });

      expect(resolvedRoute.data).toEqual({
        [ROUTE_JSON_LD_KEY]: jsonLdArray,
      });
    });

    it('should add Graph-based JSON-LD to route data', async () => {
      const graph = {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', name: 'AnalogJS' },
          { '@type': 'Organization', name: 'Analog Inc' },
        ],
      };
      const { resolvedRoute } = await setup({
        default: RouteComponent,
        routeMeta: { jsonLd: graph },
      });

      expect(resolvedRoute.data).toEqual({
        [ROUTE_JSON_LD_KEY]: graph,
      });
    });
  });

  describe('routes order', () => {
    const module = () => Promise.resolve({ default: RouteComponent });

    const files: Files = {
      '/src/app/pages/[...not-found].page.ts': module,
      '/src/app/pages/static/[...not-found].page.ts': module,
      '/src/app/pages/static/[dynamic].page.ts': module,
      '/src/app/pages/[dynamic].page.ts': module,
      '/src/app/pages/static/static.page.ts': module,
      '/src/app/pages/static.page.ts': module,
      '/src/app/pages/static-2.page.ts': module,
    };

    const routes = createRoutes(files);

    it('should put root catchall route at the end', () => {
      expect(routes.at(-1).path).toBe('**');
    });

    it('should put nested catchall route at the end', async () => {
      const routeWithChildren = routes.find((route) => route.path === 'static');
      const nestedRoutes = (await routeWithChildren.loadChildren()) as Route[];

      expect(nestedRoutes[0].children.at(-1).path).toBe('**');
    });

    it('should put root dynamic route after static routes but before catchall', () => {
      expect(routes.at(-2).path).toBe(':dynamic');
    });

    it('should put nested dynamic route after static routes but before catchall', async () => {
      const routeWithChildren = routes.find((route) => route.path === 'static');
      const nestedRoutes = (await routeWithChildren.loadChildren()) as Route[];

      expect(nestedRoutes[0].children.at(-2).path).toBe(':dynamic');
    });

    it('should put static routes with fewer children first', () => {
      expect(routes[0].path).toBe('static-2');
      expect(routes[1].path).toBe('static');
    });
  });

  describe('a route without default export', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should log a warning when default export is falsy', async () => {
      const fileName = '/src/app/pages/index.page.ts';
      const files: Files = {
        [fileName]: () => Promise.resolve({} as unknown as RouteExport),
      };

      const routes = createRoutes(files);
      const route = routes[0];

      const spy = vi.spyOn(console, 'warn');

      await route.loadChildren?.();

      expect(spy).toHaveBeenCalledWith(
        `[Analog] Missing default export at ${fileName}`,
      );
    });

    it('should not log a warning default export is falsy with a redirect', async () => {
      const fileName = '/src/app/pages/index.page.ts';
      const files: Files = {
        [fileName]: () =>
          Promise.resolve({
            routeMeta: { redirectTo: '/home' },
          } as unknown as RouteExport),
      };

      const routes = createRoutes(files);
      const route = routes[0];

      const spy = vi.spyOn(console, 'warn');

      await route.loadChildren?.();

      expect(spy).not.toHaveBeenCalledWith(
        `[Analog] Missing default export at ${fileName}`,
      );
    });
  });

  describe('merged page and content route ordering', () => {
    class PageComponent {}
    class ContentComponent {}

    const pageModule = () =>
      Promise.resolve<RouteExport>({ default: PageComponent });
    const contentModule = () =>
      Promise.resolve<RouteExport>({ default: ContentComponent });

    it('should interleave static content routes before dynamic page routes at the same level', () => {
      // Regression: before the merge fix, content routes were appended after
      // page routes. With first-match-wins, /blog/:slug would shadow /blog/my-post.
      const files: Files = {
        '/src/app/pages/blog/[slug].page.ts': pageModule,
        '/src/content/blog/my-post.md': contentModule,
      };

      const routes = createRoutes(files);
      const blogRoute = routes.find((r) => r.path === 'blog');

      expect(blogRoute).toBeDefined();
      expect(blogRoute!.children!.length).toBe(2);
      // Static 'my-post' must sort before dynamic ':slug'
      expect(blogRoute!.children![0].path).toBe('my-post');
      expect(blogRoute!.children![1].path).toBe(':slug');
    });

    it('should sort sibling routes from different sources by segment name', () => {
      const files: Files = {
        '/src/app/pages/docs/getting-started.page.ts': pageModule,
        '/src/content/docs/changelog.md': contentModule,
        '/src/app/pages/docs/api.page.ts': pageModule,
      };

      const routes = createRoutes(files);
      const docsRoute = routes.find((r) => r.path === 'docs');

      expect(docsRoute).toBeDefined();
      expect(docsRoute!.children!.map((c) => c.path)).toEqual([
        'api',
        'changelog',
        'getting-started',
      ]);
    });

    it('should put content catchall routes at the end alongside page catchalls', () => {
      const files: Files = {
        '/src/app/pages/[dynamic].page.ts': pageModule,
        '/src/app/pages/static.page.ts': pageModule,
        '/src/content/[...not-found].md': contentModule,
      };

      const routes = createRoutes(files);

      expect(routes[0].path).toBe('static');
      expect(routes[1].path).toBe(':dynamic');
      expect(routes[2].path).toBe('**');
    });
  });

  describe('duplicate route precedence', () => {
    class AppRouteComponent {}
    class SharedRouteComponent {}
    class SharedRouteComponentB {}
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
        /* noop */
      });
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('prefers app-local page routes over additional/shared page routes', async () => {
      const files: Files = {
        '/libs/shared/feature/src/pages/blog/[slug].page.ts': () =>
          Promise.resolve<RouteExport>({ default: SharedRouteComponent }),
        '/src/app/pages/blog/[slug].page.ts': () =>
          Promise.resolve<RouteExport>({ default: AppRouteComponent }),
      };

      const routes = createBaseRoutes(
        files,
        (_filename, fileLoader) => fileLoader as () => Promise<RouteExport>,
      );
      const blogRoute = routes.find((r) => r.path === 'blog');
      const route = blogRoute?.children?.find(
        (child) => child.path === ':slug',
      );

      expect(blogRoute).toBeDefined();
      expect(route).toBeDefined();
      const loadedRoutes = (await route!.loadChildren?.()) as Route[];

      expect(loadedRoutes[0].component).toBe(AppRouteComponent);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Only "/src/app/pages/blog/[slug].page.ts" will be used.',
        ),
      );
    });

    it('keeps last-wins behavior for collisions within the same priority bucket', async () => {
      const files: Files = {
        '/libs/shared/feature-a/src/pages/blog/[slug].page.ts': () =>
          Promise.resolve<RouteExport>({ default: SharedRouteComponent }),
        '/libs/shared/feature-b/src/pages/blog/[slug].page.ts': () =>
          Promise.resolve<RouteExport>({ default: SharedRouteComponentB }),
      };

      const routes = createBaseRoutes(
        files,
        (_filename, fileLoader) => fileLoader as () => Promise<RouteExport>,
      );
      const blogRoute = routes.find((r) => r.path === 'blog');
      const route = blogRoute?.children?.find(
        (child) => child.path === ':slug',
      );

      expect(blogRoute).toBeDefined();
      expect(route).toBeDefined();
      const loadedRoutes = (await route!.loadChildren?.()) as Route[];

      expect(loadedRoutes[0].component).toBe(SharedRouteComponentB);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Only "/libs/shared/feature-b/src/pages/blog/[slug].page.ts" will be used.',
        ),
      );
    });
  });

  describe('merged route resolver dispatch', () => {
    class PageComponent {}

    it('should dispatch to the correct resolver per filename', async () => {
      const resolvedPage: RouteExport = { default: PageComponent };
      const resolvedContent: RouteExport = {
        default: PageComponent,
        routeMeta: { data: { _analogContent: '<p>Hello</p>' } },
      };

      const files: Record<string, () => Promise<unknown>> = {
        '/src/app/pages/blog/about.page.ts': () =>
          Promise.resolve(resolvedPage),
        '/src/content/blog/post.md': () => Promise.resolve('# Hello'),
      };

      const resolverMap = new Map<string, boolean>();
      const routes = createBaseRoutes(files, (filename, fileLoader) => {
        const isContent = filename.endsWith('.md');
        resolverMap.set(filename, isContent);
        if (isContent) {
          // Simulate toMarkdownModule: return a factory that produces a RouteExport
          return () => Promise.resolve(resolvedContent);
        }
        return fileLoader as () => Promise<RouteExport>;
      });

      // Trigger loadChildren to exercise the resolvers
      const blogRoute = routes.find((r) => r.path === 'blog');
      expect(blogRoute).toBeDefined();

      for (const child of blogRoute!.children!) {
        if (child.loadChildren) {
          await child.loadChildren();
        }
      }

      // Verify each file was dispatched to the correct resolver
      expect(resolverMap.get('/src/app/pages/blog/about.page.ts')).toBe(false);
      expect(resolverMap.get('/src/content/blog/post.md')).toBe(true);
    });
  });

  describe('route path collision warning', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should warn when two files resolve to the same route path', () => {
      const spy = vi.spyOn(console, 'warn');

      // Both files resolve to rawPath 'about' at level 0
      const files: Files = {
        '/src/app/pages/about.page.ts': () =>
          Promise.resolve({ default: class {} }),
        '/src/content/about.md': () => Promise.resolve({ default: class {} }),
      };

      createRoutes(files);

      expect(spy).toHaveBeenCalledWith(
        expect.stringContaining('resolve to the same route path'),
      );
    });

    it('should not warn when files resolve to different route paths', () => {
      const spy = vi.spyOn(console, 'warn');

      const files: Files = {
        '/src/app/pages/about.page.ts': () =>
          Promise.resolve({ default: class {} }),
        '/src/content/blog.md': () => Promise.resolve({ default: class {} }),
      };

      createRoutes(files);

      expect(spy).not.toHaveBeenCalledWith(
        expect.stringContaining('resolve to the same route path'),
      );
    });
  });

  describe('page endpoints for grouped routes', () => {
    async function endpointFor(filename: string) {
      const files: Files = {
        [filename]: () => Promise.resolve<RouteExport>({ default: class {} }),
      };

      // The metadata lands on the routes `loadChildren` resolves to, so walk
      // the tree and load every branch until one reports an endpoint.
      const findEndpoint = async (
        candidates: Route[],
      ): Promise<string | undefined> => {
        for (const route of candidates) {
          const endpoint = (
            route as Route & {
              [ANALOG_META_KEY]?: { endpoint: string };
            }
          )[ANALOG_META_KEY]?.endpoint;

          if (endpoint) {
            return endpoint;
          }

          if (route.loadChildren) {
            const loaded = (await route.loadChildren()) as Route[];
            const fromLoaded = await findEndpoint(loaded);
            if (fromLoaded) {
              return fromLoaded;
            }
          }

          if (route.children) {
            const fromChildren = await findEndpoint(route.children);
            if (fromChildren) {
              return fromChildren;
            }
          }
        }

        return undefined;
      };

      return findEndpoint(
        createBaseRoutes(
          files,
          (_filename, fileLoader) => fileLoader as () => Promise<RouteExport>,
        ),
      );
    }

    it('should strip a group in the last segment', async () => {
      expect(await endpointFor('/src/app/pages/(home).page.ts')).toBe(
        '/pages/-home-',
      );
    });

    // The handlers are mounted with every group stripped, so a group before
    // the last segment has to be stripped here too or the request lands on a
    // path nothing answers.
    it('should map a TSRX page to its .server.ts endpoint', async () => {
      expect(await endpointFor('/src/app/pages/(auth)/sign-up.page.tsrx')).toBe(
        '/pages/-auth-/sign-up',
      );
    });

    it('should strip a group before the last segment', async () => {
      expect(await endpointFor('/src/app/pages/(auth)/sign-up.page.ts')).toBe(
        '/pages/-auth-/sign-up',
      );
    });
  });

  describe('navigating with index routes', () => {
    @Component({ template: '' })
    class HomePage {}

    @Component({ template: '' })
    class AboutPage {}

    @Component({ template: '' })
    class ProductsPage {}

    @Component({ template: '' })
    class ProductPage {}

    @Component({ template: '' })
    class Layout {}

    @Component({ template: '' })
    class SignUpPage {}

    @Component({ template: '' })
    class DocsPage {}

    @Component({ template: '' })
    class NotFoundPage {}

    @Component({ template: '' })
    class ModalPage {}

    function setup(
      pages: Record<string, Partial<RouteExport>>,
      extraRoutes: Routes = [],
    ) {
      const loaded: string[] = [];
      const files = Object.fromEntries(
        Object.entries(pages).map(([filename, routeExport]) => [
          filename,
          () => {
            loaded.push(filename);
            return Promise.resolve(routeExport as RouteExport);
          },
        ]),
      );

      TestBed.configureTestingModule({
        providers: [provideRouter([...extraRoutes, ...createRoutes(files)])],
      });
      const router = TestBed.inject(Router);

      const activeComponents = () => {
        const components: unknown[] = [];
        const visit = (route: ActivatedRouteSnapshot) => {
          if (route.component) components.push(route.component);
          route.children.forEach(visit);
        };
        visit(router.routerState.snapshot.root);
        return components;
      };

      return { router, loaded, activeComponents };
    }

    it.each([
      '/src/app/pages/index.page.ts',
      '/src/app/pages/(home).page.ts',
      '/src/content/index.md',
    ])('should only load %s at the root URL', async (home) => {
      const about = '/src/app/pages/about.page.ts';
      const { router, loaded, activeComponents } = setup({
        [home]: { default: HomePage },
        [about]: { default: AboutPage },
      });

      await router.navigateByUrl('/about');
      expect(loaded).toEqual([about]);
      expect(activeComponents()).toEqual([AboutPage]);

      await router.navigateByUrl('/?query=1#fragment');
      expect(loaded).toEqual([about, home]);
      expect(activeComponents()).toEqual([HomePage]);
    });

    it('should only load a nested index page at its own URL', async () => {
      const index = '/src/app/pages/products/index.page.ts';
      const product = '/src/app/pages/products/[id].page.ts';
      const { router, loaded, activeComponents } = setup({
        [index]: { default: ProductsPage },
        [product]: { default: ProductPage },
      });

      await router.navigateByUrl('/products/1');
      expect(loaded).toEqual([product]);
      expect(activeComponents()).toEqual([ProductPage]);

      await router.navigateByUrl('/products');
      expect(activeComponents()).toEqual([ProductsPage]);
    });

    it('should keep the home page active next to a named outlet', async () => {
      const { router, activeComponents } = setup(
        { '/src/app/pages/index.page.ts': { default: HomePage } },
        [{ path: 'details', outlet: 'modal', component: ModalPage }],
      );

      await router.navigateByUrl('/(modal:details)');
      expect(activeComponents()).toEqual([HomePage, ModalPage]);
    });

    it('should not load the home page for a named outlet on another page', async () => {
      const about = '/src/app/pages/about.page.ts';
      const { router, loaded, activeComponents } = setup(
        {
          '/src/app/pages/index.page.ts': { default: HomePage },
          [about]: { default: AboutPage },
        },
        [{ path: 'details', outlet: 'modal', component: ModalPage }],
      );

      await router.navigateByUrl('/about(modal:details)');
      expect(loaded).toEqual([about]);
      expect(activeComponents()).toEqual([AboutPage, ModalPage]);
    });

    it('should match the children of a pathless layout', async () => {
      const { router, activeComponents } = setup({
        '/src/app/pages/(auth).page.ts': { default: Layout },
        '/src/app/pages/(auth)/index.page.ts': { default: HomePage },
        '/src/app/pages/(auth)/sign-up.page.ts': { default: SignUpPage },
      });

      await router.navigateByUrl('/sign-up');
      expect(activeComponents()).toEqual([Layout, SignUpPage]);

      await router.navigateByUrl('/');
      expect(activeComponents()).toEqual([Layout, HomePage]);
    });

    it('should follow a redirect from an index page', async () => {
      const { router, loaded } = setup({
        '/src/app/pages/index.page.ts': {
          routeMeta: { redirectTo: '/about', pathMatch: 'full' },
        },
        '/src/app/pages/about.page.ts': { default: AboutPage },
      });

      await router.navigateByUrl('/about');
      expect(loaded).toEqual(['/src/app/pages/about.page.ts']);

      await router.navigateByUrl('/');
      expect(router.url).toBe('/about');
    });

    it('should match a root optional catch-all with and without segments', async () => {
      const { router, activeComponents } = setup({
        '/src/app/pages/[[...slug]].page.ts': { default: DocsPage },
      });

      await router.navigateByUrl('/guides/routing');
      expect(router.url).toBe('/guides/routing');
      expect(activeComponents()).toEqual([DocsPage]);

      await router.navigateByUrl('/');
      expect(router.url).toBe('/');
      expect(activeComponents()).toEqual([DocsPage]);
    });

    it('should fall through to a catch-all without loading the index page', async () => {
      const notFound = '/src/app/pages/[...not-found].page.ts';
      const { router, loaded, activeComponents } = setup({
        '/src/app/pages/index.page.ts': { default: HomePage },
        [notFound]: { default: NotFoundPage },
      });

      await router.navigateByUrl('/missing/page');
      expect(loaded).toEqual([notFound]);
      expect(activeComponents()).toEqual([NotFoundPage]);
    });
  });
});
