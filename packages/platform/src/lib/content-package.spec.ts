import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { contentPlugin } from './content-plugin.js';
import { routerPlugin } from './router-plugin.js';

describe('compiled content package discovery', () => {
  const workspaceRoot = resolve(import.meta.dirname, '../../../..');
  const root = resolve(workspaceRoot, 'apps/docs-analog');
  const fesmDir = resolve(workspaceRoot, 'packages/content/dist/fesm2022');
  const contentLoaderChunk = readdirSync(fesmDir).find(
    (file) => file.startsWith('content-list-loader') && file.endsWith('.mjs'),
  );
  if (!contentLoaderChunk) {
    throw new Error(`Could not find content-list-loader chunk in ${fesmDir}`);
  }
  const code = readFileSync(resolve(fesmDir, contentLoaderChunk), 'utf8');

  it('populates the content list after library bundling', () => {
    const plugin = contentPlugin().find(
      (plugin) => plugin.name === 'analog-content-glob-routes',
    )!;
    (plugin.config as any)({ root });

    const result = (plugin.transform as any).handler(code);

    expect(result?.code).toContain('introduction.md?analog-content-list=true');
    expect(result?.code).not.toContain('ANALOG_CONTENT_FILE_LIST = {};');
    expect(result?.code).toContain('() => ANALOG_CONTENT_FILE_LIST');
  });

  it('populates the content loaders after library bundling', () => {
    const plugin = routerPlugin().find(
      (plugin) => plugin.name === 'analog-glob-routes',
    )!;
    (plugin.config as any)({ root });

    const result = (plugin.transform as any).handler(code);

    expect(result?.code).toContain('introduction.md?analog-content-file=true');
    expect(result?.code).not.toContain('ANALOG_CONTENT_ROUTE_FILES = {};');
    expect(result?.code).toContain('() => ANALOG_CONTENT_ROUTE_FILES');
  });
});
