import { describe, expect, it, vi } from 'vitest';
import { UnitTestTree } from '@angular-devkit/schematics/testing';
import { HostTree } from '@angular-devkit/schematics';

import { visitWorkspaceFiles } from './visit-workspace-files';

describe('visitWorkspaceFiles', () => {
  it('visits workspace and config dot-dir files while skipping non-source directories', () => {
    const tree = new UnitTestTree(new HostTree());
    tree.create('/package.json', '{}');
    tree.create('/apps/app/src/app/app.config.ts', '');
    tree.create('/src/app/pages/coverage/index.page.ts', '');
    tree.create('/apps/coverage/project.json', '{}');
    tree.create('/.storybook/main.ts', '');
    tree.create('/node_modules/vite/package.json', '{}');
    tree.create('/apps/app/node_modules/.vite/deps.js', '');
    tree.create('/.git/objects/pack', '');
    tree.create('/.nx/cache/entry.json', '{}');
    tree.create('/.angular/cache/entry.js', '');
    tree.create('/dist/apps/app/main.js', '');
    tree.create('/tmp/scratch.ts', '');
    tree.create('/coverage/lcov.info', '');

    const visited: string[] = [];
    visitWorkspaceFiles(tree, (filePath) => visited.push(filePath));

    expect(visited.sort()).toEqual([
      '/.storybook/main.ts',
      '/apps/app/src/app/app.config.ts',
      '/apps/coverage/project.json',
      '/package.json',
      '/src/app/pages/coverage/index.page.ts',
    ]);
  });

  it('prunes ignored directories instead of descending into them', () => {
    const tree = new UnitTestTree(new HostTree());
    tree.create('/package.json', '{}');
    tree.create('/node_modules/pkg/index.js', '');
    tree.create('/dist/out.js', '');

    const dirSpy = vi.spyOn(tree.root, 'dir');
    visitWorkspaceFiles(tree, () => undefined);

    expect(dirSpy).not.toHaveBeenCalledWith('node_modules');
    expect(dirSpy).not.toHaveBeenCalledWith('dist');
  });
});
