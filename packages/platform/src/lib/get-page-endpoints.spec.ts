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

  it('ignores directories above the app whose name starts with `pages`', () => {
    const nestedRoot = join(workspaceRoot, 'pages-demo');
    const nestedFiles = [
      'src/app/pages/users/[id].server.ts',
      'libs/shared/pages/about.server.ts',
    ];
    for (const file of nestedFiles) {
      const path = join(nestedRoot, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, 'export const load = async () => ({});');
    }

    const routes = getPageEndpoints({
      workspaceRoot: nestedRoot,
      sourceRoot: 'src',
      rootDir: '.',
      additionalPagesDirs: ['/libs/shared/pages'],
    }).map(({ route }) => route);

    expect(routes.sort()).toEqual(['/pages/about', '/pages/users/:id']);
  });

  it('keeps the app as the base for directories whose name starts with `..`', () => {
    const file = join(
      workspaceRoot,
      'pages-demo/app/..shared/pages/about.server.ts',
    );
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, 'export const load = async () => ({});');

    const routes = getPageEndpoints({
      workspaceRoot,
      sourceRoot: 'src',
      rootDir: 'pages-demo/app',
      additionalPagesDirs: ['/pages-demo/app/..shared/pages'],
    }).map(({ route }) => route);

    expect(routes).toEqual(['/pages/about']);
  });
});
