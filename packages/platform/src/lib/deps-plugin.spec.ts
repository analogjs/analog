import { resolveConfig, type Plugin, type UserConfig } from 'vite';
import { describe, it, expect } from 'vitest';

import { depsPlugin } from './deps-plugin.js';

const angularPlugin = (name = '@analogjs/vite-plugin-angular'): Plugin => ({
  name,
});

const runDepsConfig = (
  userConfig?: UserConfig,
  options?: Parameters<typeof depsPlugin>[0],
) => {
  const plugins = depsPlugin(options);
  return (plugins[0].config as (config?: UserConfig) => Promise<any>)(
    userConfig,
  );
};

describe('depsPlugin oxc config', () => {
  it('leaves Vite transform enabled when no Angular compiler plugin is present', async () => {
    const result = await runDepsConfig({
      plugins: [{ name: 'nitro:main' }],
    });

    expect(result).not.toHaveProperty('oxc');
    expect(result).not.toHaveProperty('esbuild');
  });

  it('keeps Vite built-in oxc active through resolveConfig without an Angular compiler plugin', async () => {
    const { oxc } = await resolveConfig(
      {
        configFile: false,
        plugins: [depsPlugin(), { name: 'nitro:main' }],
      },
      'serve',
    );

    expect(oxc).not.toBe(false);
    expect((oxc as { exclude?: unknown } | undefined)?.exclude).toBeUndefined();
  });

  it.each([
    '@analogjs/vite-plugin-angular',
    '@analogjs/vite-plugin-angular-fast-compile',
    '@analogjs/vite-plugin-angular-compilation-api',
    '@analogjs/vite-plugin-angular-ngp',
  ])(
    'excludes ts/js files when %s is present in userConfig.plugins',
    async (pluginName) => {
      const result = await runDepsConfig({
        plugins: [angularPlugin(pluginName)],
      });

      expect(result).not.toHaveProperty('esbuild');
      expect(result.oxc).toEqual({ exclude: ['**/*.ts', '**/*.js'] });
    },
  );

  it('detects Angular compiler plugins in nested arrays, async plugin options, and alongside falsy entries', async () => {
    const nestedResult = await runDepsConfig({
      plugins: [false, null, undefined, [[angularPlugin()]]],
    });
    expect(nestedResult.oxc).toEqual({ exclude: ['**/*.ts', '**/*.js'] });

    const asyncResult = await runDepsConfig({
      plugins: [Promise.resolve([angularPlugin()])],
    });
    expect(asyncResult.oxc).toEqual({ exclude: ['**/*.ts', '**/*.js'] });
  });

  it('excludes ts/js files through resolveConfig when an Angular compiler plugin is nested in plugins', async () => {
    const { oxc } = await resolveConfig(
      {
        configFile: false,
        plugins: [depsPlugin(), [angularPlugin()]],
      },
      'serve',
    );

    expect(oxc).toMatchObject({ exclude: ['**/*.ts', '**/*.js'] });
  });

  it("keeps the user's own transform config even when an Angular compiler plugin is present", async () => {
    const userConfig = {
      configFile: false as const,
      plugins: [depsPlugin(), [angularPlugin()]],
      oxc: { include: ['src/server/**/*.ts'] },
    };
    const { oxc } = await resolveConfig(userConfig, 'serve');

    expect(oxc).toMatchObject({ include: ['src/server/**/*.ts'] });
    expect((oxc as { exclude?: unknown }).exclude).toBeUndefined();
  });
});

describe('depsPlugin with an esbuild config on Vite 8', () => {
  it('leaves the transform to Vite when user sets an esbuild object', async () => {
    const result = await runDepsConfig({
      plugins: [angularPlugin()],
      esbuild: { include: ['src/server/**/*.ts'] },
    });

    expect(result).not.toHaveProperty('oxc');
  });

  it('keeps the exclusions for esbuild: false, which Vite 8 ignores', async () => {
    const result = await runDepsConfig({
      plugins: [angularPlugin()],
      esbuild: false,
    });

    expect(result.oxc).toEqual({ exclude: ['**/*.ts', '**/*.js'] });
  });
});

describe('depsPlugin with a server entry', () => {
  it("compiles the server entry's directory with Vite when an Angular compiler plugin is present", async () => {
    const result = await runDepsConfig(
      { root: '/app', plugins: [angularPlugin()] },
      { server: { entry: 'src/server/main.ts' } },
    );

    expect(result.oxc).toEqual({ include: ['/app/src/server/**/*.ts'] });
  });

  it('leaves Vite transform unrestricted when no Angular compiler plugin is present', async () => {
    const result = await runDepsConfig(
      { root: '/app', plugins: [] },
      { server: { entry: 'src/server/main.ts' } },
    );

    expect(result).not.toHaveProperty('oxc');
  });
});

describe('depsPlugin ssr config', () => {
  it('pre-bundles and links Angular for the server', async () => {
    const result = await runDepsConfig();

    expect(result.ssr.optimizeDeps.include).toEqual(
      expect.arrayContaining(['@angular/core', '@angular/platform-server']),
    );
    expect(result.ssr.optimizeDeps.rolldownOptions.plugins).toHaveLength(1);
  });
});
