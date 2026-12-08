import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  containsTree,
  DefaultUrlSerializer,
  type IsActiveMatchOptions,
  provideRouter,
  RedirectCommand,
  Router,
  RouterLink,
  RouterLinkActive,
  UrlSerializer,
  UrlTree,
} from '@angular/router';
import { describe, expect, it } from 'vitest';

import {
  buildRouteLink,
  buildUrl,
  buildUrlTree,
  resolveRoutePath,
  resolveScopedRoute,
} from './to-route';

describe('buildUrl', () => {
  describe('static routes', () => {
    it('should return static paths unchanged', () => {
      expect(buildUrl('/')).toBe('/');
      expect(buildUrl('/about')).toBe('/about');
      expect(buildUrl('/auth/login')).toBe('/auth/login');
    });
  });

  describe('dynamic params', () => {
    it('should replace a single dynamic param', () => {
      expect(buildUrl('/users/[id]', { params: { id: '42' } })).toBe(
        '/users/42',
      );
    });

    it('should replace multiple dynamic params', () => {
      expect(
        buildUrl('/categories/[categoryId]/products/[productId]', {
          params: { categoryId: 'shoes', productId: 'nike-air' },
        }),
      ).toBe('/categories/shoes/products/nike-air');
    });

    it('should encode special characters in dynamic params', () => {
      expect(buildUrl('/users/[id]', { params: { id: 'hello world' } })).toBe(
        '/users/hello%20world',
      );
    });

    it('should handle numeric-like params', () => {
      expect(buildUrl('/posts/[id]', { params: { id: '123' } })).toBe(
        '/posts/123',
      );
    });
  });

  describe('catch-all params', () => {
    it('should replace catch-all with joined segments', () => {
      expect(
        buildUrl('/docs/[...slug]', {
          params: { slug: ['api', 'auth', 'login'] },
        }),
      ).toBe('/docs/api/auth/login');
    });

    it('should replace catch-all with a single segment', () => {
      expect(
        buildUrl('/docs/[...slug]', {
          params: { slug: ['getting-started'] },
        }),
      ).toBe('/docs/getting-started');
    });

    it('should handle catch-all with string value', () => {
      expect(
        buildUrl('/docs/[...slug]', {
          params: { slug: 'single-page' },
        }),
      ).toBe('/docs/single-page');
    });

    it('should encode special characters in catch-all segments', () => {
      expect(
        buildUrl('/docs/[...slug]', {
          params: { slug: ['hello world', 'foo&bar'] },
        }),
      ).toBe('/docs/hello%20world/foo&bar');
    });

    it('should reject empty arrays for required catch-all params', () => {
      expect(() =>
        buildUrl('/docs/[...slug]', {
          params: { slug: [] },
        }),
      ).toThrow(/Missing required catch-all param "slug"/);
    });
  });

  describe('optional catch-all params', () => {
    it('should replace optional catch-all when value provided', () => {
      expect(
        buildUrl('/shop/[[...category]]', {
          params: { category: ['shoes', 'running'] },
        }),
      ).toBe('/shop/shoes/running');
    });

    it('should strip optional catch-all when no params given', () => {
      expect(buildUrl('/shop/[[...category]]')).toBe('/shop');
    });

    it('should strip optional catch-all when param is undefined', () => {
      expect(
        buildUrl('/shop/[[...category]]', {
          params: { category: undefined },
        }),
      ).toBe('/shop');
    });

    it('should handle root optional catch-all', () => {
      expect(buildUrl('/[[...slug]]')).toBe('/');
    });

    it('should handle root optional catch-all with value', () => {
      expect(
        buildUrl('/[[...slug]]', {
          params: { slug: ['docs', 'intro'] },
        }),
      ).toBe('/docs/intro');
    });
  });

  describe('query params', () => {
    it('should append query params', () => {
      expect(buildUrl('/users', { query: { page: '1', limit: '10' } })).toBe(
        '/users?page=1&limit=10',
      );
    });

    it('should handle array query params', () => {
      expect(buildUrl('/search', { query: { tag: ['js', 'ts'] } })).toBe(
        '/search?tag=js&tag=ts',
      );
    });

    it('should convert number and boolean query values to strings', () => {
      expect(
        buildUrl('/search', { query: { page: 2, archived: true, id: [1, 2] } }),
      ).toBe('/search?page=2&archived=true&id=1&id=2');
    });

    it('should skip null and undefined query params', () => {
      expect(
        buildUrl('/users', {
          query: { page: '1', filter: undefined, sort: null },
        }),
      ).toBe('/users?page=1');
    });

    it('should encode query params', () => {
      expect(buildUrl('/search', { query: { q: 'hello world' } })).toBe(
        '/search?q=hello%20world',
      );
    });

    it('should combine params and query', () => {
      expect(
        buildUrl('/users/[id]', {
          params: { id: '42' },
          query: { tab: 'settings' },
        }),
      ).toBe('/users/42?tab=settings');
    });
  });

  describe('hash', () => {
    it('should append hash', () => {
      expect(buildUrl('/about', { hash: 'team' })).toBe('/about#team');
    });

    it('should combine params, query, and hash', () => {
      expect(
        buildUrl('/users/[id]', {
          params: { id: '42' },
          query: { tab: 'profile' },
          hash: 'bio',
        }),
      ).toBe('/users/42?tab=profile#bio');
    });
  });

  describe('edge cases', () => {
    it('should clean up double slashes', () => {
      expect(buildUrl('//about//')).toBe('/about');
    });

    it('should ensure leading slash', () => {
      expect(buildUrl('about')).toBe('/about');
    });

    it('should handle empty string', () => {
      expect(buildUrl('')).toBe('/');
    });

    it('should reject missing required params', () => {
      expect(() => buildUrl('/users/[id]')).toThrow(/Missing required param/);
      expect(() => buildUrl('/docs/[...slug]')).toThrow(
        /Missing required catch-all param/,
      );
    });
  });
});

// Test buildRouteLink directly (same logic as toRoute, without generic constraints).
describe('buildRouteLink', () => {
  it('should return path only for static routes', () => {
    expect(buildRouteLink('/about')).toEqual({
      path: ['/', 'about'],
      queryParams: null,
      fragment: undefined,
    });
  });

  it('should resolve dynamic params in path', () => {
    const result = buildRouteLink('/users/[id]', { params: { id: '42' } });
    expect(result.path).toEqual(['/', 'users', '42']);
    expect(result.queryParams).toBeNull();
    expect(result.fragment).toBeUndefined();
  });

  it.each([0, 42, -1, 1.5])(
    'normalizes numeric parameter %s to a string',
    (id) => {
      expect(buildRouteLink('/users/[id]', { params: { id } }).path).toEqual([
        '/',
        'users',
        String(id),
      ]);
      expect(buildUrl('/users/[id]', { params: { id } })).toBe(`/users/${id}`);
    },
  );

  it('normalizes numeric catch-all segments without mutating the input', () => {
    const slug = ['a/b', 0, 42];
    expect(buildUrl('/docs/[...slug]', { params: { slug } })).toBe(
      '/docs/a%2Fb/0/42',
    );
    expect(slug).toEqual(['a/b', 0, 42]);
  });

  it('should separate query params from path', () => {
    const result = buildRouteLink('/users', {
      query: { page: '1', limit: '10' },
    });
    expect(result.path).toEqual(['/', 'users']);
    expect(result.queryParams).toEqual({ page: '1', limit: '10' });
  });

  it('should separate fragment from path', () => {
    const result = buildRouteLink('/about', { hash: 'team' });
    expect(result.path).toEqual(['/', 'about']);
    expect(result.fragment).toBe('team');
  });

  it('should handle params, query, and hash together', () => {
    expect(
      buildRouteLink('/users/[id]', {
        params: { id: '42' },
        query: { tab: 'profile' },
        hash: 'bio',
      }),
    ).toEqual({
      path: ['/', 'users', '42'],
      queryParams: { tab: 'profile' },
      fragment: 'bio',
    });
  });

  it('passes undefined query values through for Angular to omit or remove', () => {
    const result = buildRouteLink('/users', {
      query: { page: '1', filter: undefined },
    });
    expect(result.queryParams).toStrictEqual({ page: '1', filter: undefined });
  });

  it('should handle array query params', () => {
    const result = buildRouteLink('/search', {
      query: { tag: ['js', 'ts'] },
    });
    expect(result.queryParams).toEqual({ tag: ['js', 'ts'] });
  });
});

describe('Angular link serialization', () => {
  it('keeps each param value in a single segment', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const router = TestBed.inject(Router);
    for (const id of ['hello world', 'a/b', '%', '(aux)', '..']) {
      const link = buildRouteLink('/users/[id]', { params: { id } });
      const tree = router.createUrlTree(link.path);
      expect(tree.root.children['primary'].segments[1].path).toBe(id);
    }
  });
});

describe('resolveRoutePath', () => {
  it.each([
    ['/users/[id]', '.', '/users/[id]'],
    ['/users/[id]', './posts', '/users/[id]/posts'],
    ['/users/[id]', '..', '/users'],
    ['/users/[id]', '../new', '/users/new'],
    ['/users/[id]/posts/[postId]', '../../settings', '/users/[id]/settings'],
    ['/about', '..', '/'],
    ['/', './about', '/about'],
    ['/users/[id]', '/about', '/about'],
  ])('resolves %s + %s to %s', (from, to, expected) => {
    expect(resolveRoutePath(from, to)).toBe(expected);
  });
});

describe('resolveScopedRoute', () => {
  const current = { id: '42', postId: '7', slug: ['a', 'b'] };

  it('inherits params from leading segments shared with the current route', () => {
    const { path, options } = resolveScopedRoute(
      '/users/[id]/posts/[postId]',
      '../../settings',
      current,
    );
    expect(buildUrl(path, options)).toBe('/users/42/settings');
  });

  it('does not inherit same-named params after the paths diverge', () => {
    const { path, options } = resolveScopedRoute(
      '/users/[id]',
      '/posts/[id]',
      current,
      { params: { id: 'p1' } },
    );
    expect(buildUrl(path, options)).toBe('/posts/p1');
    expect(() => {
      const scoped = resolveScopedRoute('/users/[id]', '/posts/[id]', current);
      buildUrl(scoped.path, scoped.options);
    }).toThrow('Missing required param "id"');
  });

  it('lets explicit params, query, and hash override inherited values', () => {
    const { path, options } = resolveScopedRoute('/users/[id]', '.', current, {
      params: { id: 43 },
      query: { tab: 'bio' },
      hash: 'top',
    });
    expect(buildUrl(path, options)).toBe('/users/43?tab=bio#top');
  });

  it('inherits catch-all segments', () => {
    const { path, options } = resolveScopedRoute(
      '/docs/[...slug]',
      '.',
      current,
    );
    expect(buildUrl(path, options)).toBe('/docs/a/b');
  });
});

// Test buildUrlTree directly (same logic as toUrlTree, without generic constraints).
describe('buildUrlTree', () => {
  const exactMatchOptions: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'exact',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };

  it('builds a root UrlTree with no primary outlet child matching router.parseUrl("/")', () => {
    const rootTree = buildUrlTree('/');
    expect(rootTree).toBeInstanceOf(UrlTree);
    expect(rootTree.root.segments).toEqual([]);
    expect(rootTree.root.numberOfChildren).toBe(0);
    expect(rootTree.queryParams).toEqual({});
    expect(rootTree.fragment).toBeNull();

    const optionalRoot = buildUrlTree('/[[...slug]]');
    expect(optionalRoot.root.numberOfChildren).toBe(0);

    const parsedRoot = new DefaultUrlSerializer().parse('/');
    expect(containsTree(parsedRoot, rootTree, exactMatchOptions)).toBe(true);
    expect(containsTree(parsedRoot, optionalRoot, exactMatchOptions)).toBe(
      true,
    );
  });

  it('normalizes query params by omitting null/undefined and stringifying values', () => {
    const tree = buildUrlTree('/items/[id]', {
      params: { id: 'a b/c' },
      query: {
        page: 2,
        archived: true,
        tag: ['first', 42],
        skip: undefined,
        omit: null,
        ['__proto__']: 'visible',
      },
      hash: 'detail',
    });

    expect(tree.root.children['primary'].segments.map((s) => s.path)).toEqual([
      'items',
      'a b/c',
    ]);
    expect(tree.queryParams).toEqual({
      page: '2',
      archived: 'true',
      tag: ['first', '42'],
      ['__proto__']: 'visible',
    });
    expect(Object.hasOwn(tree.queryParams, '__proto__')).toBe(true);
    expect(tree.fragment).toBe('detail');
    expect(new DefaultUrlSerializer().serialize(tree)).toBe(
      '/items/a%20b%2Fc?page=2&archived=true&tag=first&tag=42&__proto__=visible#detail',
    );
  });

  it('preserves empty-string fragment and converts omitted fragment to null', () => {
    expect(buildUrlTree('/about', { hash: '' }).fragment).toBe('');
    expect(buildUrlTree('/about').fragment).toBeNull();
  });

  it('keeps special-character param values in a single segment', () => {
    for (const id of ['hello world', 'a/b', '%', '(aux)', '..']) {
      const tree = buildUrlTree('/users/[id]', { params: { id } });
      expect(tree.root.children['primary'].segments[1].path).toBe(id);
    }
  });

  it('works directly with RouterLink, RouterLinkActive, isActive, navigateByUrl, guards, and RedirectCommand', async () => {
    @Component({ standalone: true, template: 'dummy' })
    class DummyPage {}

    const loginTree = buildUrlTree('/login', { query: { next: '/admin' } });
    const homeTree = buildUrlTree('/');
    const userTree = buildUrlTree('/users/[id]', {
      params: { id: 42 },
      query: { page: 2, archived: true },
      hash: 'bio',
    });

    @Component({
      standalone: true,
      imports: [RouterLink, RouterLinkActive],
      template: `
        <a
          id="home"
          [routerLink]="homeTree"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          >Home</a
        >
        <a id="user" [routerLink]="userTree" routerLinkActive="active">User</a>
      `,
    })
    class HostComponent {
      readonly homeTree = homeTree;
      readonly userTree = userTree;
    }

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: DummyPage },
          { path: 'login', component: DummyPage },
          { path: 'users/:id', component: DummyPage },
          {
            path: 'guarded-tree',
            component: DummyPage,
            canActivate: [() => loginTree],
          },
          {
            path: 'guarded-redirect',
            component: DummyPage,
            canActivate: [() => new RedirectCommand(userTree)],
          },
        ]),
      ],
    });

    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const homeAnchor = fixture.nativeElement.querySelector(
      '#home',
    ) as HTMLAnchorElement;
    const userAnchor = fixture.nativeElement.querySelector(
      '#user',
    ) as HTMLAnchorElement;
    expect(homeAnchor.getAttribute('href')).toBe('/');
    expect(userAnchor.getAttribute('href')).toBe(
      '/users/42?page=2&archived=true#bio',
    );

    await router.navigateByUrl(homeTree);
    fixture.detectChanges();
    expect(router.isActive(homeTree, exactMatchOptions)).toBe(true);
    expect(homeAnchor.classList.contains('active')).toBe(true);
    expect(userAnchor.classList.contains('active')).toBe(false);

    await router.navigateByUrl(userTree);
    fixture.detectChanges();
    expect(router.url).toBe('/users/42?page=2&archived=true#bio');
    expect(
      router.isActive(userTree, {
        paths: 'exact',
        queryParams: 'exact',
        fragment: 'exact',
        matrixParams: 'ignored',
      }),
    ).toBe(true);
    expect(homeAnchor.classList.contains('active')).toBe(false);
    expect(userAnchor.classList.contains('active')).toBe(true);

    await router.navigateByUrl('/guarded-tree');
    expect(router.url).toBe('/login?next=%2Fadmin');

    await router.navigateByUrl('/guarded-redirect');
    expect(router.url).toBe('/users/42?page=2&archived=true#bio');
  });

  it('honors a custom UrlSerializer via router.serializeUrl()', () => {
    class CustomUrlSerializer extends DefaultUrlSerializer {
      override serialize(tree: UrlTree): string {
        return `/custom${super.serialize(tree)}`;
      }
    }

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: UrlSerializer, useClass: CustomUrlSerializer },
      ],
    });
    const router = TestBed.inject(Router);
    const tree = buildUrlTree('/users/[id]', {
      params: { id: 42 },
      query: { tab: 'profile' },
    });
    expect(router.serializeUrl(tree)).toBe('/custom/users/42?tab=profile');
  });
});
