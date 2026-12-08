import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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

  it('rewrites route groups in every segment', () => {
    for (const file of [
      '(marketing).server.ts',
      '(group)/page/index.server.ts',
      '(a)/b/(c)/d.server.ts',
    ]) {
      const path = join(workspaceRoot, 'src/app/pages', file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, 'export const load = async () => ({});');
    }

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
});
