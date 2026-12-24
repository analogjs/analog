import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRouter } from 'radix3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getPageHandlers } from './get-page-handlers';

describe('getPageHandlers', () => {
  let workspaceRoot: string;

  beforeEach(() => {
    workspaceRoot = mkdtempSync(join(tmpdir(), 'analog-page-handlers-'));
    mkdirSync(join(workspaceRoot, 'src/app/pages/users'), { recursive: true });
    writeFileSync(
      join(workspaceRoot, 'src/app/pages/users/[id].server.ts'),
      'export const load = async () => ({});',
    );
  });

  afterEach(() => {
    rmSync(workspaceRoot, { recursive: true, force: true });
  });

  it('registers page endpoints under the default /api prefix', () => {
    const [handler] = getPageHandlers({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: '.',
    });

    expect(handler.route).toBe('/api/_analog/pages/users/:id');
  });

  it('registers page endpoints under a custom API prefix', () => {
    const [handler] = getPageHandlers({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: '.',
      apiPrefix: '/services',
    });

    expect(handler.route).toBe('/services/_analog/pages/users/:id');
  });

  const writePageEndpoints = (files: string[]) => {
    for (const file of files) {
      const path = join(workspaceRoot, 'src/app/pages', file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, 'export const load = async () => ({});');
    }
  };

  it('matches dynamic params with hyphens', () => {
    writePageEndpoints([
      '[...slug].server.ts',
      'shops/[shop-id]/items.[item-id].server.ts',
    ]);

    const handlers = getPageHandlers({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: '.',
    });
    const router = createRouter({
      routes: Object.fromEntries(
        handlers.map(({ route, handler }) => [route, { handler }]),
      ),
    });

    expect(router.lookup('/api/_analog/pages/shops/1/items/2')).toEqual({
      handler: expect.stringContaining('items.[item-id].server.ts'),
      params: { 'shop-id': '1', 'item-id': '2' },
    });
  });

  it('rewrites route groups in every segment', () => {
    writePageEndpoints([
      '(marketing).server.ts',
      '(group)/page/index.server.ts',
      '(a)/b/(c)/d.server.ts',
    ]);

    const routes = getPageHandlers({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: '.',
    }).map(({ route }) => route);

    expect(routes.sort()).toEqual([
      '/api/_analog/pages/-a-/b/-c-/d',
      '/api/_analog/pages/-group-/page/index',
      '/api/_analog/pages/-marketing-',
      '/api/_analog/pages/users/:id',
    ]);
  });

  it('rewrites dot-delimited route groups', () => {
    writePageEndpoints([
      'foo.(group).server.ts',
      '(a).(b).server.ts',
      '(group)/foo.(bar).server.ts',
    ]);

    const routes = getPageHandlers({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: '.',
    }).map(({ route }) => route);

    expect(routes.sort()).toEqual([
      '/api/_analog/pages/-a-/-b-',
      '/api/_analog/pages/-group-/foo/-bar-',
      '/api/_analog/pages/foo/-group-',
      '/api/_analog/pages/users/:id',
    ]);
  });

  it('rewrites adjacent nested route groups, dynamic params, and catch-all routes', () => {
    writePageEndpoints([
      '(a)/(b)/page.server.ts',
      '(group)/(sub)/(home).server.ts',
      '[...slug].server.ts',
      '(group)/users/[id].server.ts',
    ]);

    const routes = getPageHandlers({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: '.',
    }).map(({ route }) => route);

    expect(routes.sort()).toEqual([
      '/api/_analog/pages/**:slug',
      '/api/_analog/pages/-a-/-b-/page',
      '/api/_analog/pages/-group-/-sub-/-home-',
      '/api/_analog/pages/-group-/users/:id',
      '/api/_analog/pages/users/:id',
    ]);
  });
});
