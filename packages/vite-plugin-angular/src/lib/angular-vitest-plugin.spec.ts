import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { createAngularBuildContext } from './angular-build-context';
import {
  angularVitestPlugin,
  angularVitestSourcemapPlugin,
} from './angular-vitest-plugin';
import { defineConfig, resolveConfig } from 'vite';

describe('angularVitestPlugin', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  function registerKeyGenerator(
    plugin: ReturnType<typeof angularVitestPlugin>,
    useLegacyApi = false,
  ) {
    let generator:
      | ((ctx: {
          id: string;
          sourceCode: string;
        }) => string | false | undefined)
      | undefined;
    const configureVitest = (plugin as any).configureVitest as
      | ((ctx: any) => void)
      | undefined;
    const defineCacheKeyGenerator = vi.fn((cb) => {
      generator = cb;
    });
    const experimental_defineCacheKeyGenerator = vi.fn((cb) => {
      generator = cb;
    });
    configureVitest?.(
      useLegacyApi
        ? { experimental_defineCacheKeyGenerator }
        : { defineCacheKeyGenerator, experimental_defineCacheKeyGenerator },
    );
    return {
      generator,
      defineCacheKeyGenerator,
      experimental_defineCacheKeyGenerator,
    };
  }

  /* Setting the pool to vmThreads by default to avoid issues related to global conflicts when using JSDOM.
   * This also aligns with the default pool setting in Jest.
   * This is not ideal as vmThreads comes with its own set of issues, but it's the best option we have for now.
   * Cf. https://github.com/vitest-dev/vitest/issues/4685
   * Cf. https://vitest.dev/config/#vmthreads */
  it('should set pool to vmThreads', async () => {
    const config = await resolveConfig(
      defineConfig({
        plugins: [angularVitestPlugin()],
      }),
      'serve',
    );
    expect(config.test?.pool).toBe('vmThreads');
  });

  it('should not override pool option if already set by user', async () => {
    const config = await resolveConfig(
      defineConfig({
        plugins: [angularVitestPlugin()],
        test: {
          pool: 'threads',
        },
      }),
      'serve',
    );
    expect(config.test?.pool).toBe('threads');
  });

  it('should noExternal all vitest-angular setup entrypoints', async () => {
    const config = await resolveConfig(
      defineConfig({
        plugins: [angularVitestPlugin()],
      }),
      'serve',
    );

    expect(config.ssr?.noExternal).toEqual(
      expect.arrayContaining([
        '@analogjs/vitest-angular/setup-testbed',
        '@analogjs/vitest-angular/setup-zone',
        '@analogjs/vitest-angular/setup-snapshots',
        '@analogjs/vitest-angular/setup-serializers',
      ]),
    );
  });

  it('disables fsModuleCache for project sources in AOT (jit: false) while keeping node_modules cached', async () => {
    const ctx = createAngularBuildContext({ jit: false });
    const plugin = angularVitestPlugin(ctx);
    const {
      generator,
      defineCacheKeyGenerator,
      experimental_defineCacheKeyGenerator,
    } = registerKeyGenerator(plugin);

    expect(defineCacheKeyGenerator).toHaveBeenCalledTimes(1);
    expect(experimental_defineCacheKeyGenerator).not.toHaveBeenCalled();
    expect(generator).toBeTypeOf('function');

    expect(
      generator!({ id: '/workspace/src/hello.component.ts', sourceCode: '' }),
    ).toBe(false);
    expect(
      generator!({
        id: 'C:\\workspace\\src\\hello.component.ts',
        sourceCode: '',
      }),
    ).toBe(false);
    expect(
      generator!({
        id: '/workspace/node_modules/@angular/core/fesm2022/testing.mjs',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      generator!({
        id: 'C:\\workspace\\node_modules\\@angular\\core\\fesm2022\\testing.mjs',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      generator!({
        id: '\0virtual:@analogjs/vite-plugin-angular:raw:abc',
        sourceCode: '',
      }),
    ).toBeUndefined();
  });

  it('includes tsconfig compilerOptions and plugin options in the JIT cache key and refreshes on tsconfig change', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'analog-vitest-cache-key-'));
    tempDirs.push(dir);
    const tsconfigPath = join(dir, 'tsconfig.json');
    writeFileSync(
      tsconfigPath,
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          useDefineForClassFields: false,
        },
      }),
      'utf-8',
    );

    const resolvedConfig = await resolveConfig(
      { configFile: false, root: dir },
      'serve',
    );
    const ctx = createAngularBuildContext({
      jit: true,
      tsconfig: tsconfigPath,
      workspaceRoot: dir,
    });
    const plugin = angularVitestPlugin(ctx);
    (plugin.configResolved as (c: typeof resolvedConfig) => void)(
      resolvedConfig,
    );

    const changeListeners: Array<(file: string) => void> = [];
    (plugin.configureServer as (server: unknown) => void)({
      watcher: {
        on: (event: string, fn: (file: string) => void) => {
          if (event === 'change') changeListeners.push(fn);
        },
        off: vi.fn(),
      },
      httpServer: { once: vi.fn() },
    });

    const { generator } = registerKeyGenerator(plugin);
    const keyBefore = generator!({
      id: join(dir, 'src/cls.ts'),
      sourceCode: 'export class Box { x?: string; }',
    });
    expect(typeof keyBefore).toBe('string');
    expect(
      generator!({
        id: join(dir, 'node_modules/@angular/core/fesm2022/core.mjs'),
        sourceCode: '',
      }),
    ).toBeUndefined();

    writeFileSync(
      tsconfigPath,
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          useDefineForClassFields: true,
        },
      }),
      'utf-8',
    );
    for (const listener of changeListeners) {
      listener(tsconfigPath);
    }

    const keyAfter = generator!({
      id: join(dir, 'src/cls.ts'),
      sourceCode: 'export class Box { x?: string; }',
    });
    expect(typeof keyAfter).toBe('string');
    expect(keyAfter).not.toBe(keyBefore);
  });

  it('applies AOT opt-out and JIT cache keys to linked TypeScript sources under node_modules while caching regular packages', () => {
    const aotPlugin = angularVitestPlugin(
      createAngularBuildContext({ jit: false }),
    );
    const { generator: aotGenerator } = registerKeyGenerator(aotPlugin);

    // Linked library TypeScript sources (e.g. resolve.preserveSymlinks: true)
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/@myorg/my-lib/src/example.component.ts',
        sourceCode: '',
      }),
    ).toBe(false);
    expect(
      aotGenerator!({
        id: 'C:\\workspace\\node_modules\\@myorg\\my-lib\\src\\example.component.ts',
        sourceCode: '',
      }),
    ).toBe(false);
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/@myorg/my-lib/src/example.component.mts?v=1',
        sourceCode: '',
      }),
    ).toBe(false);
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/@myorg/my-lib/src/example.component.cts',
        sourceCode: '',
      }),
    ).toBe(false);

    // Regular node_modules JS, FESM, declaration, and non-TS assets stay cached
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/@angular/core/fesm2022/testing.mjs',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/rxjs/dist/esm/index.js',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/@types/node/index.d.ts',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/@myorg/my-lib/index.d.mts',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      aotGenerator!({
        id: '/workspace/node_modules/my.ts-utils/index.js',
        sourceCode: '',
      }),
    ).toBeUndefined();

    const jitPlugin = angularVitestPlugin(
      createAngularBuildContext({ jit: true }),
    );
    const { generator: jitGenerator } = registerKeyGenerator(jitPlugin);
    const appKey = jitGenerator!({
      id: '/workspace/src/app.component.ts',
      sourceCode: '',
    });
    expect(typeof appKey).toBe('string');
    expect(
      jitGenerator!({
        id: '/workspace/node_modules/@myorg/my-lib/src/example.component.ts',
        sourceCode: '',
      }),
    ).toBe(appKey);
    expect(
      jitGenerator!({
        id: '/workspace/node_modules/@angular/core/fesm2022/core.mjs',
        sourceCode: '',
      }),
    ).toBeUndefined();
    expect(
      jitGenerator!({
        id: '/workspace/node_modules/@types/node/index.d.ts',
        sourceCode: '',
      }),
    ).toBeUndefined();
  });

  it('falls back to experimental_defineCacheKeyGenerator on Vitest 4', () => {
    const ctx = createAngularBuildContext({ jit: false });
    const plugin = angularVitestPlugin(ctx);
    const { generator, experimental_defineCacheKeyGenerator } =
      registerKeyGenerator(plugin, true);

    expect(experimental_defineCacheKeyGenerator).toHaveBeenCalledTimes(1);
    expect(
      generator!({ id: '/workspace/src/hello.component.ts', sourceCode: '' }),
    ).toBe(false);
  });
});

describe('angularVitestSourcemapPlugin', () => {
  it('should match queried TypeScript module ids', () => {
    const plugin = angularVitestSourcemapPlugin();
    const filter =
      typeof plugin.transform === 'object'
        ? plugin.transform.filter
        : undefined;
    const idFilter =
      filter && typeof filter === 'object' && 'id' in filter ? filter.id : null;

    expect(idFilter).toBeInstanceOf(RegExp);
    expect((idFilter as RegExp).test('/src/app.component.ts')).toBe(true);
    expect((idFilter as RegExp).test('/src/app.component.ts?inline')).toBe(
      true,
    );
    expect((idFilter as RegExp).test('/src/app.component.tsx')).toBe(false);
  });

  it('should skip inline virtual modules', async () => {
    const plugin = angularVitestSourcemapPlugin();
    const handler =
      typeof plugin.transform === 'object'
        ? plugin.transform.handler
        : undefined;

    expect(handler).toBeTypeOf('function');
    await expect(
      handler?.('export const template = ""', '/src/app.component.ts?inline'),
    ).resolves.toBeUndefined();
  });
});
