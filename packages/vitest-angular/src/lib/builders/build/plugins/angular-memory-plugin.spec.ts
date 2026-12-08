import { describe, expect, it, vi } from 'vitest';
import { createAngularMemoryPlugin } from './angular-memory-plugin';

describe('createAngularMemoryPlugin', () => {
  it('opts pre-bundled in-memory spec modules out of Vitest fsModuleCache', async () => {
    const outputFiles = new Map([
      [
        'spec-src-app-hello.spec.js',
        { contents: Buffer.from('export const ok = true;'), hash: 'h1' },
      ],
      [
        'chunk-ABC.mjs',
        { contents: Buffer.from('export const chunk = 1;'), hash: 'h2' },
      ],
    ]);

    const plugin = await createAngularMemoryPlugin({
      workspaceRoot: '/workspace',
      outputFiles,
    });
    plugin.config({ root: 'apps/demo' });

    let generator:
      | ((ctx: { id: string; sourceCode: string }) => false | undefined)
      | undefined;
    const defineCacheKeyGenerator = vi.fn((cb) => {
      generator = cb;
    });
    plugin.configureVitest({ defineCacheKeyGenerator });

    expect(defineCacheKeyGenerator).toHaveBeenCalledTimes(1);
    expect(
      generator!({
        id: '/workspace/apps/demo/src/app/hello.spec.ts',
        sourceCode: '',
      }),
    ).toBe(false);
    expect(
      generator!({
        id: 'chunk-ABC.mjs',
        sourceCode: '',
      }),
    ).toBe(false);
    expect(
      generator!({
        id: '/workspace/node_modules/@angular/core/fesm2022/testing.mjs',
        sourceCode: '',
      }),
    ).toBeUndefined();
  });
});
