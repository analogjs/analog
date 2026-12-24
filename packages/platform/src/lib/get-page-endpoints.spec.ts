import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { normalizePath } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getPageEndpoints } from './get-page-endpoints';
import { getPageHandlers } from './nitro/get-page-handlers';

const files = [
  'index.server.ts',
  'users/[id].server.ts',
  'products/[...slug].server.ts',
  '(auth)/login.server.ts',
];

describe('getPageEndpoints', () => {
  let workspaceRoot: string;

  beforeEach(() => {
    workspaceRoot = mkdtempSync(join(tmpdir(), 'analog-page-endpoints-'));
    for (const file of files) {
      const path = join(workspaceRoot, 'src/app/pages', file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, 'export const load = async () => ({});');
    }
  });

  afterEach(() => {
    rmSync(workspaceRoot, { recursive: true, force: true });
  });

  const args = () => ({ workspaceRoot, sourceRoot: 'src', rootDir: '.' });

  it('maps page files to prefix-free routes', () => {
    const endpoints = getPageEndpoints(args());

    expect(endpoints.map((e) => e.route).sort()).toEqual([
      '/pages/-auth-/login',
      '/pages/index',
      '/pages/products/**:slug',
      '/pages/users/:id',
    ]);
    expect(
      normalizePath(
        endpoints.find((e) => e.route === '/pages/users/:id')!.file,
      ),
    ).toBe(
      normalizePath(join(workspaceRoot, 'src/app/pages/users/[id].server.ts')),
    );
  });

  it('mounts Nitro handlers under /api/_analog', () => {
    expect(getPageHandlers(args())).toContainEqual(
      expect.objectContaining({
        route: '/api/_analog/pages/users/:id',
        lazy: true,
      }),
    );
  });

  it('maps dot-delimited and nested route groups', () => {
    const expected: Record<string, string> = {
      'foo.(group).server.ts': '/pages/foo/-group-',
      '(a).(b).server.ts': '/pages/-a-/-b-',
      '(group)/foo.(bar).server.ts': '/pages/-group-/foo/-bar-',
      '(a)/(b)/page.server.ts': '/pages/-a-/-b-/page',
      '(group)/(sub)/(home).server.ts': '/pages/-group-/-sub-/-home-',
      '[...slug].server.ts': '/pages/**:slug',
      '(group)/users/[id].server.ts': '/pages/-group-/users/:id',
      '(group).[...slug].server.ts': '/pages/-group-/**:slug',
    };

    const pagesDir = join(workspaceRoot, 'src/app/pages');
    for (const file of Object.keys(expected)) {
      const path = join(pagesDir, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, 'export const load = async () => ({});');
    }

    const routesByFile = Object.fromEntries(
      getPageEndpoints(args()).map(({ file, route }) => [
        normalizePath(relative(pagesDir, file)),
        route,
      ]),
    );

    expect(routesByFile).toMatchObject(expected);
  });

  it('maps dynamic params with hyphens', () => {
    const pagesDir = join(workspaceRoot, 'src/app/pages');
    for (const file of [
      'shops/[shop-id]/items.[item-id].server.ts',
      'docs-pages/[...page-slug].server.ts',
      'orders/[id]-detail/[id-detail].server.ts',
    ]) {
      const path = join(pagesDir, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, 'export const load = async () => ({});');
    }

    const endpointRoutes = getPageEndpoints(args()).map(({ route }) => route);
    expect(endpointRoutes).toContain('/pages/shops/:shop-id/items/:item-id');
    expect(endpointRoutes).toContain('/pages/docs-pages/**:page-slug');

    // Nitro v3 param names can't contain hyphens.
    const nitroRoutes = getPageHandlers(args()).map(({ route }) => route);
    expect(nitroRoutes).toContain(
      '/api/_analog/pages/shops/:shop_id/items/:item_id',
    );
    expect(nitroRoutes).toContain('/api/_analog/pages/docs-pages/**:page_slug');
    // `-detail` is a suffix here, not a part of the param name.
    expect(nitroRoutes).toContain(
      '/api/_analog/pages/orders/:id-detail/:id_detail',
    );
  });

  it('ignores brackets above the pages directory in param names', () => {
    const root = join(workspaceRoot, '[checkout]');
    const path = join(root, 'src/app/pages/products/[product-id].server.ts');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, 'export const load = async () => ({});');

    const handlers = getPageHandlers({ ...args(), workspaceRoot: root });
    expect(handlers.map(({ route }) => route)).toEqual([
      '/api/_analog/pages/products/:product_id',
    ]);
  });
});
