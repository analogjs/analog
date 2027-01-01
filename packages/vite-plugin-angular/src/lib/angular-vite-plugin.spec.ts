import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import * as realFs from 'node:fs';
import { createRequire, SourceMap } from 'node:module';
import { tmpdir } from 'node:os';
import path, { join } from 'node:path';
import {
  mergeConfig,
  normalizePath,
  preprocessCSS,
  resolveConfig,
  type Plugin,
} from 'vite';
import { NgtscProgram } from '@angular/compiler-cli';

vi.mock('vite', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vite')>();
  return {
    ...actual,
    preprocessCSS: vi.fn(actual.preprocessCSS),
  };
});

vi.mock('@angular/compiler-cli', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@angular/compiler-cli')>();
  return {
    ...actual,
    NgtscProgram: vi.fn(function (
      ...args: ConstructorParameters<typeof actual.NgtscProgram>
    ) {
      return new actual.NgtscProgram(...args);
    }),
  };
});

vi.mock('./utils/devkit.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./utils/devkit.js')>();
  return {
    ...actual,
    // Exercise compilation without Map methods, as with Angular 22.2's cache.
    SourceFileCache: class {
      private cache = new actual.SourceFileCache();
      modifiedFiles = this.cache.modifiedFiles;
      typeScriptFileCache = this.cache.typeScriptFileCache;
      invalidate = this.cache.invalidate.bind(this.cache);
      clear = this.cache.clear.bind(this.cache);
    },
  };
});

import {
  angular,
  diagnoseComponentStylesheetPipeline,
  findTemplateOwnerModules,
  findComponentStylesheetWrapperModules,
  getModulesForChangedFile,
  handleDirectComponentStyleHmr,
  isModuleForChangedResource,
  isIgnoredHmrFile,
  injectViteIgnoreForHmrMetadata,
  mapTemplateUpdatesToFiles,
  refreshStylesheetRegistryForFile,
  toAngularCompilationFileReplacements,
  isTestWatchMode,
  getBrowserModeCliOverride,
  type PluginOptions,
} from './angular-vite-plugin';
import {
  createFsWatcherCacheInvalidator,
  evictDeletedFileMetadata,
} from './ngtsc-compile-plugin.js';
import { releaseCssPreprocessorWorkers } from './utils/css-preprocessor-workers';
import { normalizeIncludeGlob } from './utils/tsconfig-resolver';
import { AnalogStylesheetRegistry } from './stylesheet-registry.js';
import * as rolldownUtils from './utils/rolldown.js';

const hmrPluginNames = ['analogjs-live-reload-plugin'];
const originalNodeEnv = process.env['NODE_ENV'];
const originalVitestEnv = process.env['VITEST'];

describe('angularVitePlugin', () => {
  it('should work', () => {
    expect(angular().map((plugin) => plugin.name)).toContain(
      '@analogjs/vite-plugin-angular',
    );
  });

  it('prebundles rxjs and tslib in optimizeDeps', async () => {
    const tempRoot = mkdtempSync(join(tmpdir(), 'analog-optimize-deps-'));
    const tsconfigPath = join(tempRoot, 'tsconfig.spec.json');
    // Use a real tsconfig path so this test stays about optimizeDeps output,
    // not about the plugin warning on a deliberately missing config file.
    writeFileSync(tsconfigPath, '{\n  "compilerOptions": {}\n}\n', 'utf-8');

    try {
      const plugin = angular({ tsconfig: tsconfigPath }).find(
        (p) => p.name === '@analogjs/vite-plugin-angular',
      ) as Plugin;
      const configHook =
        typeof plugin.config === 'function'
          ? plugin.config
          : (plugin.config as any)?.handler;

      const config = await configHook?.call(
        {} as any,
        { resolve: {} },
        { command: 'serve', mode: 'development' },
      );

      expect(config?.optimizeDeps?.include).toEqual([
        'rxjs/operators',
        'rxjs',
        'tslib',
      ]);
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  describe('rolldown dependency optimizer', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.restoreAllMocks();
    });

    it.each([
      { isTest: false, isAstroIntegration: false },
      { isTest: true, isAstroIntegration: false },
      { isTest: false, isAstroIntegration: true },
      { isTest: true, isAstroIntegration: true },
    ])(
      'configures linker and cleanup hooks with isTest=$isTest and isAstroIntegration=$isAstroIntegration',
      async ({ isTest, isAstroIntegration }) => {
        vi.stubEnv('NODE_ENV', isTest ? 'test' : 'development');
        vi.stubEnv('VITEST', undefined);
        vi.stubEnv('ANALOG_ASTRO', String(isAstroIntegration));
        vi.spyOn(rolldownUtils, 'isRolldown').mockReturnValue(true);

        const tempRoot = mkdtempSync(join(tmpdir(), 'analog-rolldown-deps-'));
        const tsconfigPath = join(tempRoot, 'tsconfig.json');
        writeFileSync(tsconfigPath, '{ "compilerOptions": {} }', 'utf-8');

        try {
          const plugin = angular({ tsconfig: tsconfigPath }).find(
            (p) => p.name === '@analogjs/vite-plugin-angular',
          ) as Plugin;
          const configHook =
            typeof plugin.config === 'function'
              ? plugin.config
              : (plugin.config as any)?.handler;
          const config = await configHook?.call(
            {} as any,
            { resolve: {} },
            { command: 'serve', mode: 'development' },
          );
          const optimizerPlugin = config?.optimizeDeps?.rolldownOptions
            ?.plugins?.[0] as Plugin;

          expect(typeof optimizerPlugin.load).toBe(
            isTest ? 'undefined' : 'object',
          );
          expect(typeof optimizerPlugin.buildEnd).toBe(
            isAstroIntegration ? 'undefined' : 'function',
          );
        } finally {
          rmSync(tempRoot, { recursive: true, force: true });
        }
      },
    );

    it('uses plugin context meta to select rolldownOptions/oxc or esbuildOptions/esbuild in dual-Vite setups', async () => {
      const tempRoot = mkdtempSync(join(tmpdir(), 'analog-dual-vite-meta-'));
      const tsconfigPath = join(tempRoot, 'tsconfig.json');
      writeFileSync(tsconfigPath, '{ "compilerOptions": {} }', 'utf-8');

      try {
        const plugin = angular({ tsconfig: tsconfigPath }).find(
          (p) => p.name === '@analogjs/vite-plugin-angular',
        ) as Plugin;
        const configHook =
          typeof plugin.config === 'function'
            ? plugin.config
            : (plugin.config as any)?.handler;

        const vite7Config = await configHook?.call(
          { meta: { viteVersion: '7.3.6' } } as any,
          { resolve: {} },
          { command: 'serve', mode: 'development' },
        );
        expect(vite7Config?.optimizeDeps?.esbuildOptions).toBeDefined();
        expect(vite7Config?.optimizeDeps?.rolldownOptions).toBeUndefined();
        expect(vite7Config).toHaveProperty('esbuild', false);
        expect(vite7Config).not.toHaveProperty('oxc');

        const vite8Config = await configHook?.call(
          { meta: { viteVersion: '8.4.1', rolldownVersion: '1.3.4' } } as any,
          { resolve: {} },
          { command: 'serve', mode: 'development' },
        );
        expect(vite8Config?.optimizeDeps?.rolldownOptions).toBeDefined();
        expect(vite8Config?.optimizeDeps?.esbuildOptions).toBeUndefined();
        expect(vite8Config).toHaveProperty('oxc', false);
        expect(vite8Config).not.toHaveProperty('esbuild');
      } finally {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    });

    it('omits oxc/esbuild when already configured so mergeConfig does not duplicate exclude arrays', async () => {
      const tempRoot = mkdtempSync(join(tmpdir(), 'analog-js-transform-cfg-'));
      const tsconfigPath = join(tempRoot, 'tsconfig.json');
      writeFileSync(tsconfigPath, '{ "compilerOptions": {} }', 'utf-8');

      try {
        const plugin = angular({ tsconfig: tsconfigPath }).find(
          (p) => p.name === '@analogjs/vite-plugin-angular',
        ) as Plugin;
        const configHook =
          typeof plugin.config === 'function'
            ? plugin.config
            : (plugin.config as any)?.handler;

        const existingOxcConfig = {
          resolve: {},
          oxc: { exclude: ['**/*.ts', '**/*.js'] },
        };
        const vite8Partial = await configHook?.call(
          { meta: { viteVersion: '8.4.1', rolldownVersion: '1.3.4' } } as any,
          existingOxcConfig,
          { command: 'serve', mode: 'development' },
        );
        expect(vite8Partial).not.toHaveProperty('oxc');
        const mergedVite8 = mergeConfig(existingOxcConfig, vite8Partial ?? {});
        expect(mergedVite8.oxc.exclude).toEqual(['**/*.ts', '**/*.js']);

        const existingEsbuildConfig = {
          resolve: {},
          esbuild: { exclude: ['**/*.ts', '**/*.js'] },
        };
        const vite7Partial = await configHook?.call(
          { meta: { viteVersion: '7.3.6' } } as any,
          existingEsbuildConfig,
          { command: 'serve', mode: 'development' },
        );
        expect(vite7Partial).not.toHaveProperty('esbuild');
        const mergedVite7 = mergeConfig(
          existingEsbuildConfig,
          vite7Partial ?? {},
        );
        expect(mergedVite7.esbuild.exclude).toEqual(['**/*.ts', '**/*.js']);
      } finally {
        rmSync(tempRoot, { recursive: true, force: true });
      }
    });
  });

  describe('dev SSR ngServerMode define', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    function findServerModePlugin(options: { fastCompile?: boolean } = {}) {
      return angular({ tsconfig: 'tsconfig.json', ...options }).find(
        (p) => p.name === '@analogjs/vite-plugin-angular-dev-server-mode',
      );
    }

    function configureEnvironment(
      plugin: Plugin,
      consumer: string | undefined,
      name = 'ssr',
    ) {
      return (
        plugin.configEnvironment as {
          handler: (name: string, config: { consumer?: string }) => unknown;
        }
      ).handler(name, { consumer });
    }

    it.each([false, true])(
      'defines ngServerMode for server environments during serve (fastCompile: %s)',
      (fastCompile) => {
        vi.stubEnv('NODE_ENV', 'development');
        vi.stubEnv('VITEST', '');
        const plugin = findServerModePlugin({ fastCompile }) as Plugin;

        expect(plugin.apply).toBe('serve');
        expect(configureEnvironment(plugin, 'server')).toEqual({
          define: { ngServerMode: 'true' },
        });
        expect(configureEnvironment(plugin, 'client')).toBeUndefined();
      },
    );

    it('treats an environment without a consumer as Vite does', () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('VITEST', '');
      const plugin = findServerModePlugin() as Plugin;

      expect(configureEnvironment(plugin, undefined)).toEqual({
        define: { ngServerMode: 'true' },
      });
      expect(configureEnvironment(plugin, undefined, 'client')).toBeUndefined();
    });

    it("respects a consumer set by a later plugin's configEnvironment", async () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('VITEST', '');
      const config = await resolveConfig(
        {
          configFile: false,
          environments: { edge: {}, worker: {} },
          plugins: [
            findServerModePlugin() as Plugin,
            {
              name: 'later',
              configEnvironment: (name) =>
                name === 'edge' ? { consumer: 'client' } : undefined,
            },
          ],
        },
        'serve',
      );

      expect(
        config.environments['edge'].define?.['ngServerMode'],
      ).toBeUndefined();
      expect(config.environments['worker'].define?.['ngServerMode']).toBe(
        'true',
      );
    });

    it('is not registered under Vitest', () => {
      vi.stubEnv('NODE_ENV', 'test');

      expect(findServerModePlugin()).toBeUndefined();
    });
  });
});

describe('liveReload option', () => {
  beforeEach(() => {
    process.env['NODE_ENV'] = 'development';
    delete process.env['VITEST'];
  });

  afterEach(() => {
    if (typeof originalNodeEnv === 'undefined') {
      delete process.env['NODE_ENV'];
    } else {
      process.env['NODE_ENV'] = originalNodeEnv;
    }

    if (typeof originalVitestEnv === 'undefined') {
      delete process.env['VITEST'];
    } else {
      process.env['VITEST'] = originalVitestEnv;
    }
  });

  it('disables HMR helper plugins when liveReload is false', () => {
    const plugins = angular({ liveReload: false });
    const names = plugins.map((plugin) => plugin.name);

    expect(names).toEqual(expect.not.arrayContaining(hmrPluginNames));
  });

  it('enables HMR helper plugins by default', () => {
    const names = angular().map((plugin) => plugin.name);

    expect(names).toEqual(expect.arrayContaining(hmrPluginNames));
  });
});

describe('isTestWatchMode', () => {
  it('should return false for vitest --run', () => {
    const result = isTestWatchMode(['--run']);

    expect(result).toBeFalsy();
  });

  it('should return false for vitest run', () => {
    const result = isTestWatchMode(['run']);

    expect(result).toBeFalsy();
  });

  it('should return false for vitest run with a file filter', () => {
    const result = isTestWatchMode(['run', 'src/example.spec.ts']);

    expect(result).toBeFalsy();
  });

  it('should return true for a file filter that contains run', () => {
    const result = isTestWatchMode(['src/run-helpers.spec.ts']);

    expect(result).toBeTruthy();
  });

  it('should return true for vitest --no-run', () => {
    const result = isTestWatchMode(['--no-run']);

    expect(result).toBeTruthy();
  });

  it('should return true for vitest --watch', () => {
    const result = isTestWatchMode(['--watch']);

    expect(result).toBeTruthy();
  });

  it('should return true for vitest watch', () => {
    const result = isTestWatchMode(['watch']);

    expect(result).toBeTruthy();
  });

  it('should return false for vitest --no-watch', () => {
    const result = isTestWatchMode(['--no-watch']);

    expect(result).toBeFalsy();
  });

  it('should return false for vitest --watch=false', () => {
    const result = isTestWatchMode(['--watch=false']);

    expect(result).toBeFalsy();
  });

  it('should return false for vitest --watch false', () => {
    const result = isTestWatchMode(['--watch', 'false']);

    expect(result).toBeFalsy();
  });
});

describe('getBrowserModeCliOverride', () => {
  it.each([
    { args: [], expected: undefined },
    { args: ['--browser'], expected: true },
    { args: ['--browser.enabled'], expected: true },
    { args: ['--browser=true'], expected: true },
    { args: ['--browser.enabled=true'], expected: true },
    { args: ['--browser', 'true'], expected: true },
    { args: ['--browser.enabled', 'true'], expected: true },
    { args: ['--browser=false'], expected: false },
    { args: ['--browser.enabled=false'], expected: false },
    { args: ['--browser', 'false'], expected: false },
    { args: ['--browser.enabled', 'false'], expected: false },
    { args: ['--no-browser'], expected: false },
    { args: ['--no-browser.enabled'], expected: false },
    { args: ['--browser', '--browser.enabled=false'], expected: false },
    { args: ['--browser.enabled=false', '--browser'], expected: true },
    { args: ['--browser.enabled', 'component.spec.ts'], expected: true },
    { args: ['--browser=chromium'], expected: undefined },
    { args: ['--browser', 'chromium'], expected: undefined },
    { args: ['--browser.headless'], expected: undefined },
    { args: ['--', '--browser.enabled'], expected: undefined },
    { args: ['src/browser.enabled.spec.ts'], expected: undefined },
  ])('resolves $args to $expected', ({ args, expected }) => {
    expect(getBrowserModeCliOverride(args)).toBe(expected);
  });
});

describe('normalizeIncludeGlob', () => {
  const workspaceRoot = '/workspace/analog';

  it('leaves workspace-rooted globs unchanged', () => {
    expect(
      normalizeIncludeGlob(workspaceRoot, '/workspace/analog/libs/**'),
    ).toBe('/workspace/analog/libs/**');
  });

  it('prefixes workspace-relative globs that start with a slash', () => {
    expect(normalizeIncludeGlob(workspaceRoot, '/libs/**')).toBe(
      '/workspace/analog/libs/**',
    );
  });

  it('resolves bare relative globs against the workspace root', () => {
    expect(normalizeIncludeGlob(workspaceRoot, 'libs/**')).toBe(
      '/workspace/analog/libs/**',
    );
  });
});

describe('isIgnoredHmrFile', () => {
  it('ignores TypeScript build info files', () => {
    expect(
      isIgnoredHmrFile('/workspace/apps/demo/tsconfig.app.tsbuildinfo'),
    ).toBe(true);
  });

  it('does not ignore normal TypeScript source files', () => {
    expect(
      isIgnoredHmrFile('/workspace/apps/demo/src/app/app.component.ts'),
    ).toBe(false);
  });
});

describe('getModulesForChangedFile', () => {
  it('includes module-graph entries when the watcher event omits direct css modules', async () => {
    const directModule = {
      id: '/workspace/apps/demo/src/app/demo.component.css?direct&ngcomp=ng-c1&e=0',
      file: '/workspace/apps/demo/src/app/demo.component.css',
      url: '/src/app/demo.component.css?direct&ngcomp=ng-c1&e=0',
      type: 'css',
    } as any;
    const sourceModule = {
      id: '/workspace/apps/demo/src/app/demo.component.css',
      file: '/workspace/apps/demo/src/app/demo.component.css',
      url: '/src/app/demo.component.css',
      type: 'css',
    } as any;
    const server = {
      moduleGraph: {
        getModulesByFile: vi.fn().mockReturnValue(new Set([directModule])),
        getModuleByUrl: vi.fn(),
        getModuleById: vi.fn(),
      },
    } as any;

    const result = await getModulesForChangedFile(
      server,
      '/workspace/apps/demo/src/app/demo.component.css',
      [sourceModule],
    );

    expect(result).toEqual([sourceModule, directModule]);
    expect(server.moduleGraph.getModulesByFile).toHaveBeenCalledWith(
      '/workspace/apps/demo/src/app/demo.component.css',
    );
  });

  it('deduplicates modules by id across watcher and module-graph sources', async () => {
    const sharedModule = {
      id: '/workspace/apps/demo/src/app/demo.component.css',
      file: '/workspace/apps/demo/src/app/demo.component.css',
    } as any;
    const server = {
      moduleGraph: {
        getModulesByFile: vi.fn().mockReturnValue(new Set([sharedModule])),
        getModuleByUrl: vi.fn(),
        getModuleById: vi.fn(),
      },
    } as any;

    const result = await getModulesForChangedFile(
      server,
      '/workspace/apps/demo/src/app/demo.component.css',
      [sharedModule],
    );

    expect(result).toEqual([sharedModule]);
  });

  it('includes tracked virtual stylesheet modules for a changed source stylesheet', async () => {
    const virtualModule = {
      id: '/abc123.css?ngcomp=ng-c1&e=0',
      file: '/abc123.css',
      url: '/abc123.css?ngcomp=ng-c1&e=0',
      type: 'js',
    } as any;
    const server = {
      moduleGraph: {
        getModulesByFile: vi.fn().mockReturnValue(undefined),
        getModuleByUrl: vi.fn().mockImplementation((id: string) => {
          return id === '/abc123.css?ngcomp=ng-c1&e=0'
            ? virtualModule
            : undefined;
        }),
        getModuleById: vi.fn().mockImplementation((id: string) => {
          return id === '/abc123.css?ngcomp=ng-c1&e=0'
            ? virtualModule
            : undefined;
        }),
      },
    } as any;
    const stylesheetRegistry = {
      getRequestIdsForSource: vi
        .fn()
        .mockReturnValue(['abc123.css?ngcomp=ng-c1&e=0']),
    } as any;

    const result = await getModulesForChangedFile(
      server,
      '/workspace/apps/demo/src/app/demo.component.css',
      [],
      stylesheetRegistry,
    );

    expect(result).toEqual([virtualModule]);
    expect(stylesheetRegistry.getRequestIdsForSource).toHaveBeenCalledWith(
      '/workspace/apps/demo/src/app/demo.component.css',
    );
    expect(server.moduleGraph.getModuleById).toHaveBeenCalledWith(
      'abc123.css?ngcomp=ng-c1&e=0',
    );
    expect(server.moduleGraph.getModuleByUrl).toHaveBeenCalledWith(
      '/abc123.css?ngcomp=ng-c1&e=0',
    );
    expect(server.moduleGraph.getModuleById).not.toHaveBeenCalledWith(
      '/abc123.css?ngcomp=ng-c1&e=0',
    );
  });

  it('falls back to getModuleById when getModuleByUrl misses a tracked request id', async () => {
    const virtualModule = {
      id: '/abc123.css?direct&ngcomp=ng-c1&e=0',
      file: '/abc123.css',
      url: '/abc123.css?direct&ngcomp=ng-c1&e=0',
      type: 'css',
    } as any;
    const server = {
      moduleGraph: {
        getModulesByFile: vi.fn().mockReturnValue(undefined),
        getModuleByUrl: vi.fn().mockResolvedValue(undefined),
        getModuleById: vi.fn().mockImplementation((id: string) => {
          return id === '/abc123.css?direct&ngcomp=ng-c1&e=0'
            ? virtualModule
            : undefined;
        }),
      },
    } as any;
    const stylesheetRegistry = {
      getRequestIdsForSource: vi
        .fn()
        .mockReturnValue(['abc123.css?direct&ngcomp=ng-c1&e=0']),
    } as any;

    const result = await getModulesForChangedFile(
      server,
      '/workspace/apps/demo/src/app/demo.component.css',
      [],
      stylesheetRegistry,
    );

    expect(result).toEqual([virtualModule]);
    expect(server.moduleGraph.getModuleByUrl).toHaveBeenCalledWith(
      'abc123.css?direct&ngcomp=ng-c1&e=0',
    );
    expect(server.moduleGraph.getModuleByUrl).toHaveBeenCalledWith(
      '/abc123.css?direct&ngcomp=ng-c1&e=0',
    );
    expect(server.moduleGraph.getModuleById).toHaveBeenCalledWith(
      'abc123.css?direct&ngcomp=ng-c1&e=0',
    );
    expect(server.moduleGraph.getModuleById).toHaveBeenCalledWith(
      '/abc123.css?direct&ngcomp=ng-c1&e=0',
    );
  });
});

describe('isModuleForChangedResource', () => {
  it('matches a virtual component stylesheet module back to its source css file', () => {
    const mod = {
      id: '/abc123.css?direct&ngcomp=ng-c1&e=0',
      file: '/abc123.css',
      type: 'css',
    } as any;
    const stylesheetRegistry = {
      resolveExternalSource: vi.fn().mockImplementation((id: string) => {
        return id === 'abc123.css'
          ? '/workspace/apps/demo/src/app/demo.component.css'
          : undefined;
      }),
    } as any;

    expect(
      isModuleForChangedResource(
        mod,
        '/workspace/apps/demo/src/app/demo.component.css',
        stylesheetRegistry,
      ),
    ).toBe(true);
  });
});

describe('findComponentStylesheetWrapperModules', () => {
  it('recovers the js wrapper module from a direct stylesheet request id', async () => {
    const wrapperModule = {
      id: '/abc123.css?ngcomp=ng-c1&e=0',
      file: '/abc123.css',
      url: '/abc123.css?ngcomp=ng-c1&e=0',
      type: 'js',
    } as any;
    const directModule = {
      id: '/abc123.css?direct&ngcomp=ng-c1&e=0',
      file: '/abc123.css',
      url: '/abc123.css?direct&ngcomp=ng-c1&e=0',
      type: 'css',
    } as any;
    const server = {
      moduleGraph: {
        getModuleByUrl: vi.fn().mockImplementation((id: string) => {
          return id === '/abc123.css?ngcomp=ng-c1&e=0'
            ? wrapperModule
            : undefined;
        }),
        getModuleById: vi.fn(),
      },
    } as any;
    const stylesheetRegistry = {
      resolveExternalSource: vi.fn().mockImplementation((id: string) => {
        return id === 'abc123.css'
          ? '/workspace/apps/demo/src/app/demo.component.css'
          : undefined;
      }),
      getRequestIdsForSource: vi
        .fn()
        .mockReturnValue(['/abc123.css?direct&ngcomp=ng-c1&e=0']),
    } as any;

    const result = await findComponentStylesheetWrapperModules(
      server,
      '/workspace/apps/demo/src/app/demo.component.css',
      directModule,
      [directModule],
      stylesheetRegistry,
    );

    expect(result).toEqual([wrapperModule]);
    expect(server.moduleGraph.getModuleByUrl).toHaveBeenCalledWith(
      '/abc123.css?ngcomp=ng-c1&e=0',
    );
  });

  it('recovers the js wrapper module from a direct request without a component id', async () => {
    const wrapperModule = {
      id: '/abc123.css?ngcomp&e=2',
      file: '/abc123.css',
      url: '/abc123.css?ngcomp&e=2',
      type: 'js',
    } as any;
    const directModule = {
      id: '/abc123.css?direct&ngcomp&e=2',
      file: '/abc123.css',
      url: '/abc123.css?direct&ngcomp&e=2',
      type: 'css',
    } as any;
    const server = {
      moduleGraph: {
        getModuleByUrl: vi.fn().mockImplementation((id: string) => {
          return id === '/abc123.css?ngcomp&e=2' ? wrapperModule : undefined;
        }),
        getModuleById: vi.fn(),
      },
    } as any;
    const stylesheetRegistry = {
      resolveExternalSource: vi.fn().mockImplementation((id: string) => {
        return id === 'abc123.css'
          ? '/workspace/apps/demo/src/app/demo.component.css'
          : undefined;
      }),
      getRequestIdsForSource: vi
        .fn()
        .mockReturnValue(['/abc123.css?direct&ngcomp&e=2']),
    } as any;

    const result = await findComponentStylesheetWrapperModules(
      server,
      '/workspace/apps/demo/src/app/demo.component.css',
      directModule,
      [directModule],
      stylesheetRegistry,
    );

    expect(result).toEqual([wrapperModule]);
    expect(server.moduleGraph.getModuleByUrl).toHaveBeenCalledWith(
      '/abc123.css?ngcomp&e=2',
    );
  });
});

describe('handleDirectComponentStyleHmr', () => {
  // A browser loads an external component stylesheet through a <link>, so
  // only the `?direct&ngcomp=` CSS module exists, with no JS wrapper module.
  async function editLinkedStylesheet(
    encapsulation: string,
    ngcomp = 'ngcomp=ng-c1',
  ) {
    const file = '/workspace/src/app/demo.component.css';
    const sourceModule = { id: file, file, url: file, type: 'css' } as any;
    const directId = `${file}?direct&${ngcomp}&e=${encapsulation}`;
    const directModule = { id: directId, file, url: directId, type: 'css' };
    const server = {
      ws: { send: vi.fn() },
      moduleGraph: {
        invalidateModule: vi.fn(),
        getModuleByUrl: vi.fn(),
        getModuleById: vi.fn(),
      },
    } as any;

    await handleDirectComponentStyleHmr({
      server,
      file,
      directModule: directModule as any,
      fileModules: [sourceModule, directModule as any],
      stylesheetRegistry: new AnalogStylesheetRegistry(),
    });

    return server.ws.send.mock.calls.map(([payload]: unknown[]) => payload);
  }

  it('sends a css-update for a stylesheet loaded through a link element', async () => {
    const payloads = await editLinkedStylesheet('0');

    expect(payloads).toEqual([
      {
        type: 'update',
        updates: [
          expect.objectContaining({
            type: 'css-update',
            path: '/workspace/src/app/demo.component.css?direct&ngcomp=ng-c1&e=0',
            acceptedPath: '/workspace/src/app/demo.component.css',
          }),
        ],
      },
    ]);
  });

  it('sends a css-update for a stylesheet without a component id', async () => {
    const payloads = await editLinkedStylesheet('2', 'ngcomp');

    expect(payloads).toEqual([
      {
        type: 'update',
        updates: [
          expect.objectContaining({
            type: 'css-update',
            path: '/workspace/src/app/demo.component.css?direct&ngcomp&e=2',
            acceptedPath: '/workspace/src/app/demo.component.css',
          }),
        ],
      },
    ]);
  });

  it('reloads for a shadow DOM stylesheet', async () => {
    const payloads = await editLinkedStylesheet('3');

    expect(payloads).toContainEqual(
      expect.objectContaining({
        type: 'full-reload',
        triggeredBy: expect.stringContaining('.css'),
      }),
    );
    expect(payloads).not.toContainEqual(
      expect.objectContaining({ type: 'update' }),
    );
  });

  it('sends css-update entries for every ngcomp consumer of a shared stylesheet', async () => {
    const file = '/workspace/src/app/shared.component.css';
    const sourceModule = { id: file, file, url: file, type: 'css' } as any;
    const directA = {
      id: `${file}?direct&ngcomp=ng-c1&e=0`,
      file,
      url: `${file}?direct&ngcomp=ng-c1&e=0`,
      type: 'css',
    } as any;
    const directB = {
      id: `${file}?direct&ngcomp=ng-c2&e=0`,
      file,
      url: `${file}?direct&ngcomp=ng-c2&e=0`,
      type: 'css',
    } as any;
    const server = {
      ws: { send: vi.fn() },
      moduleGraph: {
        invalidateModule: vi.fn(),
        getModuleByUrl: vi.fn(),
        getModuleById: vi.fn(),
      },
    } as any;

    await handleDirectComponentStyleHmr({
      server,
      file,
      directModule: directA,
      directModules: [directA, directB],
      fileModules: [sourceModule, directA, directB],
      stylesheetRegistry: new AnalogStylesheetRegistry(),
    });

    const payloads = server.ws.send.mock.calls.map(
      ([payload]: unknown[]) => payload,
    );
    expect(payloads).toEqual([
      {
        type: 'update',
        updates: [
          expect.objectContaining({
            type: 'css-update',
            path: directA.url,
            acceptedPath: file,
          }),
          expect.objectContaining({
            type: 'css-update',
            path: directB.url,
            acceptedPath: file,
          }),
        ],
      },
    ]);
    expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith(directA);
    expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith(directB);
  });

  it('falls back to full reload when any consumer of a shared stylesheet uses Shadow DOM', async () => {
    const file = '/workspace/src/app/shared.component.css';
    const sourceModule = { id: file, file, url: file, type: 'css' } as any;
    const emulated = {
      id: `${file}?direct&ngcomp=ng-c1&e=0`,
      file,
      url: `${file}?direct&ngcomp=ng-c1&e=0`,
      type: 'css',
    } as any;
    const shadow = {
      id: `${file}?direct&ngcomp=ng-c2&e=3`,
      file,
      url: `${file}?direct&ngcomp=ng-c2&e=3`,
      type: 'css',
    } as any;
    const server = {
      ws: { send: vi.fn() },
      moduleGraph: {
        invalidateModule: vi.fn(),
        getModuleByUrl: vi.fn(),
        getModuleById: vi.fn(),
      },
    } as any;

    await handleDirectComponentStyleHmr({
      server,
      file,
      directModule: emulated,
      directModules: [emulated, shadow],
      fileModules: [sourceModule, emulated, shadow],
      stylesheetRegistry: new AnalogStylesheetRegistry(),
    });

    const payloads = server.ws.send.mock.calls.map(
      ([payload]: unknown[]) => payload,
    );
    expect(payloads).toContainEqual({
      type: 'full-reload',
      triggeredBy: file,
    });
    expect(payloads).not.toContainEqual(
      expect.objectContaining({ type: 'update' }),
    );
  });
});

describe('diagnoseComponentStylesheetPipeline', () => {
  it('reports the tracked wrapper of a stylesheet without a component id', () => {
    const file = '/workspace/src/app/demo.component.css';
    const registry = new AnalogStylesheetRegistry();
    registry.registerExternalRequest('abc123.css', file);
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: file,
      normalizedCode: '.demo { color: red; }',
    });
    registry.registerActiveRequest('/abc123.css?direct&ngcomp&e=2');
    const directModule = {
      id: '/abc123.css?direct&ngcomp&e=2',
      file,
      url: '/abc123.css?direct&ngcomp&e=2',
      type: 'css',
    } as any;

    const { anomalies } = diagnoseComponentStylesheetPipeline(
      file,
      directModule,
      registry,
      [],
    );

    expect(anomalies).toContain('tracked_wrapper_missing_from_module_graph');
    expect(anomalies).not.toContain('wrapper_not_yet_tracked');
  });

  it('does not report registry_content_missing for an empty served stylesheet', () => {
    const file = '/workspace/src/app/empty.component.css';
    const registry = new AnalogStylesheetRegistry();
    registry.registerExternalRequest('empty123.css', file);
    registry.registerServedStylesheet({
      publicId: 'empty123.css',
      sourcePath: file,
      normalizedCode: '',
    });
    const directModule = {
      id: '/empty123.css?direct&ngcomp=ng-c1&e=0',
      file,
      url: '/empty123.css?direct&ngcomp=ng-c1&e=0',
      type: 'css',
    } as any;

    const diagnosis = diagnoseComponentStylesheetPipeline(
      file,
      directModule,
      registry,
      [],
    );

    expect(diagnosis.anomalies).not.toContain('registry_content_missing');
    expect(diagnosis.registry).toBeDefined();
    expect(diagnosis.registry?.length).toBe(0);
  });
});

describe('refreshStylesheetRegistryForFile', () => {
  it('updates served stylesheet content from the changed source file', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'analog-styles-'));
    const stylesheetPath = join(tempDir, 'demo.component.css');
    writeFileSync(stylesheetPath, '.demo { color: red; }', 'utf-8');

    const registry = new AnalogStylesheetRegistry();
    registry.registerServedStylesheet(
      {
        publicId: 'abc123.css',
        sourcePath: stylesheetPath,
        normalizedCode: '.demo { color: blue; }',
      },
      [stylesheetPath, stylesheetPath.replace(/^\//, '')],
    );

    try {
      refreshStylesheetRegistryForFile(stylesheetPath, registry);

      expect(registry.getServedContent('abc123.css')).toBe(
        '.demo { color: red; }',
      );
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});

describe('JIT resolveId', () => {
  it('should resolve style files to virtual style ids', () => {
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular',
    );
    expect(mainPlugin).toBeDefined();

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;
    expect(resolveId).toBeDefined();

    // configResolved is required so markStylePathSafe has a config to use
    (mainPlugin as any).configResolved({
      server: { watch: {} },
      safeModulePaths: new Set(),
    });

    const result = resolveId(
      'angular:jit:style:file;./my-component.scss',
      '/project/src/app/my-component.ts',
    );

    // Style imports now resolve to native ?inline paths (not virtual ids)
    expect(result).toBe(
      normalizePath('/project/src/app/my-component.scss') + '?inline',
    );
  });

  it('should resolve template files to virtual raw ids', () => {
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular:virtual-modules',
    );
    expect(mainPlugin).toBeDefined();

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;
    expect(resolveId).toBeDefined();

    const result = resolveId(
      'angular:jit:template:file;./my-component.html',
      '/project/src/app/my-component.ts',
    );

    expect(result).toContain('virtual:@analogjs/vite-plugin-angular:raw:');
    expect(result).not.toContain('?analog-raw');
    expect(result).not.toContain('.html');
  });

  it('should resolve emitted bare virtual raw ids to rollup virtual modules and refuse un-emitted ids', () => {
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular:virtual-modules',
    );
    expect(mainPlugin).toBeDefined();

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;
    const emittedId = resolveId(
      'angular:jit:template:file;./my-component.html',
      '/project/src/app/my-component.ts',
    );
    expect(resolveId(emittedId)).toBe(`\0${emittedId}`);

    const fabricatedId =
      'virtual:@analogjs/vite-plugin-angular:raw:test-raw-id';
    expect(resolveId(fabricatedId)).toBeUndefined();
  });

  it('should intercept .html?raw imports and remap to virtual raw ids', () => {
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular:virtual-modules',
    );

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;

    // Relative path with importer
    const result = resolveId(
      './my-component.html?raw',
      '/project/src/app/my-component.ts',
    );
    expect(result).toContain('virtual:@analogjs/vite-plugin-angular:raw:');
    expect(result).not.toContain('.html');

    // Absolute path
    const result2 = resolveId(
      '/project/src/app/my-component.html?raw',
      '/project/src/app/other.ts',
    );
    expect(result2).toContain('virtual:@analogjs/vite-plugin-angular:raw:');
    expect(result2).not.toContain('.html');
  });

  it('should intercept .html?raw imports even without jit mode', () => {
    const plugins = angular();
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular:virtual-modules',
    );

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;

    const result = resolveId(
      './my-component.html?raw',
      '/project/src/app/my-component.ts',
    );
    expect(result).toContain('virtual:@analogjs/vite-plugin-angular:raw:');
  });

  it('should emit virtual raw ids that do not look like asset or html resources', () => {
    const assetRE = /\.(svg|png|jpe?g|gif|webp|html)($|\?)/;
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular:virtual-modules',
    );

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;
    const virtualId = resolveId(
      'angular:jit:template:file;./my-component.svg',
      '/project/src/app/my-component.ts',
    );

    expect(assetRE.test(virtualId)).toBe(false);
  });

  it.each([{ jit: true }, { jit: false }])(
    'should exclude .ts?raw ids from the transform filter (jit: $jit)',
    (options) => {
      const plugins = angular(options);
      const mainPlugin = plugins.find(
        (p) => p.name === '@analogjs/vite-plugin-angular',
      );
      expect(mainPlugin).toBeDefined();

      const { include, exclude } = (mainPlugin as any).transform.filter.id as {
        include: unknown[];
        exclude: unknown[];
      };
      const matches = (patterns: unknown[], id: string) =>
        patterns.some((p) =>
          p instanceof RegExp
            ? p.test(id)
            : typeof p === 'string' && id.includes(p),
        );
      const shouldTransform = (id: string) =>
        matches(include, id) && !matches(exclude, id);

      expect(shouldTransform('/project/src/app/foo.ts?raw')).toBe(false);
      expect(shouldTransform('/project/src/app/foo.cts?raw')).toBe(false);
      expect(shouldTransform('/project/src/app/foo.mts?raw')).toBe(false);
      expect(shouldTransform('/project/src/app/foo.ts?import&raw')).toBe(false);

      expect(shouldTransform('/project/src/app/foo.ts')).toBe(true);
      expect(shouldTransform('/project/src/app/foo.ts?t=12345')).toBe(true);
      expect(shouldTransform('/project/src/app/foo.ts?component')).toBe(true);
    },
  );

  it('should resolve style ?inline imports to absolute ?inline paths', () => {
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular',
    );

    (mainPlugin as any).configResolved({
      server: { watch: {} },
      safeModulePaths: new Set(),
    });

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;
    const importer = '/project/src/app/my-component.ts';

    // Relative .scss?inline
    const result = resolveId('./my-component.scss?inline', importer);
    expect(result).toBe(
      normalizePath('/project/src/app/my-component.scss') + '?inline',
    );

    // Absolute .css?inline
    const result2 = resolveId(
      '/project/src/app/my-component.css?inline',
      '/project/src/app/other.ts',
    );
    expect(result2).toBe(
      normalizePath('/project/src/app/my-component.css') + '?inline',
    );
  });

  describe('a style ?inline URL of a module restored from fsModuleCache (#2822)', () => {
    /**
     * Runs `test` with a Vite root on disk and the `resolveId` Vitest calls
     * for a cached module's import: by URL, with the default importer.
     */
    function withViteRoot(
      test: (root: string, resolveId: (url: string) => string) => void,
    ): void {
      const root = mkdtempSync(join(tmpdir(), 'analog-style-url-'));
      const mainPlugin = angular({ jit: true }).find(
        (p) => p.name === '@analogjs/vite-plugin-angular',
      );

      (mainPlugin as any).configResolved({
        root,
        server: { watch: {} },
        safeModulePaths: new Set(),
      });

      const resolveIdHook =
        typeof mainPlugin!.resolveId === 'function'
          ? mainPlugin!.resolveId
          : (mainPlugin!.resolveId as any)?.handler;

      try {
        test(root, (url) => resolveIdHook(url, join(root, 'index.html')));
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }

    it('should resolve a root-relative URL to the file under the Vite root', () => {
      withViteRoot((root, resolveId) => {
        writeFileSync(join(root, 'my-component.css'), '');

        expect(resolveId('/my-component.css?inline')).toBe(
          normalizePath(join(root, 'my-component.css')) + '?inline',
        );
      });
    });

    it('should keep the path as given when no file is under the Vite root', () => {
      withViteRoot((root, resolveId) => {
        mkdirSync(join(root, 'directory.css'));

        expect(resolveId('/elsewhere/my-component.css?inline')).toBe(
          '/elsewhere/my-component.css?inline',
        );
        expect(resolveId('/directory.css?inline')).toBe(
          '/directory.css?inline',
        );
      });
    });

    it('should keep an absolute path under the Vite root as given when the root does not nest itself', () => {
      withViteRoot((root, resolveId) => {
        writeFileSync(join(root, 'x.css'), '');

        expect(resolveId(`${root}/x.css?inline`)).toBe(
          normalizePath(join(root, 'x.css')) + '?inline',
        );
      });
    });

    // POSIX only: a Windows root (`C:/…`) cannot nest its own path, and no
    // root-relative URL starts with it.
    it.skipIf(process.platform === 'win32')(
      'should resolve a URL under the Vite root path to the file under the root that nests its own path',
      () => {
        withViteRoot((root, resolveId) => {
          mkdirSync(join(root, root), { recursive: true });
          writeFileSync(join(root, root, 'x.css'), '');

          expect(resolveId(`${root}/x.css?inline`)).toBe(
            normalizePath(join(root, root, 'x.css')) + '?inline',
          );
          expect(resolveId(`${root}/missing.css?inline`)).toBe(
            normalizePath(`${root}/missing.css`) + '?inline',
          );
        });
      },
    );

    it('should resolve a /@fs/ URL to the file outside the Vite root', () => {
      withViteRoot((_root, resolveId) => {
        expect(resolveId('/@fs/outside/my-component.css?inline')).toBe(
          '/outside/my-component.css?inline',
        );
        expect(resolveId('/@fs/C:/outside/my-component.css?inline')).toBe(
          'C:/outside/my-component.css?inline',
        );
      });
    });
  });

  it('should resolve style ?inline imports even without jit mode', () => {
    const plugins = angular();
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular',
    );

    (mainPlugin as any).configResolved({
      server: { watch: {} },
      safeModulePaths: new Set(),
    });

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;

    const result = resolveId(
      './my-component.scss?inline',
      '/project/src/app/my-component.ts',
    );
    expect(result).toBe(
      normalizePath('/project/src/app/my-component.scss') + '?inline',
    );
  });

  it('should resolve JIT style file to ?inline path (not virtual id)', () => {
    const plugins = angular({ jit: true });
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular',
    );

    (mainPlugin as any).configResolved({
      server: { watch: {} },
      safeModulePaths: new Set(),
    });

    const resolveId =
      typeof mainPlugin!.resolveId === 'function'
        ? mainPlugin!.resolveId
        : (mainPlugin!.resolveId as any)?.handler;
    const result = resolveId(
      'angular:jit:style:file;./my-component.scss',
      '/project/src/app/my-component.ts',
    );

    expect(result).toBe(
      normalizePath('/project/src/app/my-component.scss') + '?inline',
    );
  });
});

describe('load ?inline style imports', () => {
  // Style ?inline imports now flow through Vite's native CSS pipeline.
  // The load hook only marks them as safe in safeModulePaths — it does not
  // read or preprocess the CSS. (#2310)

  function getLoadHook() {
    const plugins = angular();
    const mainPlugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular',
    );
    (mainPlugin as any).configResolved({
      server: { watch: {} },
      safeModulePaths: new Set(),
    });
    const loadHook =
      typeof mainPlugin!.load === 'function'
        ? mainPlugin!.load
        : (mainPlugin!.load as any)?.handler;
    return loadHook.bind({});
  }

  it('does not handle ?inline style imports (delegates to Vite CSS pipeline)', async () => {
    const load = getLoadHook();
    // The load hook should return undefined for ?inline CSS — Vite handles it.
    const result = await load('/project/src/app/my-component.scss?inline');
    expect(result).toBeUndefined();
  });

  it('ignores non-style ?inline imports', async () => {
    const load = getLoadHook();
    const result = await load('/project/src/data.json?inline');
    expect(result).toBeUndefined();
  });
});

describe('load virtual raw template imports', () => {
  // Templates (.html, .svg, …) are routed through a virtual module id so
  // Vite's built-in asset/CSS plugins never see a file extension and can't
  // re-tag the id with ?import (which would otherwise return a data URI for
  // .svg) or ?inline. This covers both the main dev path and the Vitest
  // fetchModule path, since resolveId is bypassed for the module-runner.
  const tmpDir = tmpdir();

  function getPlugins() {
    const plugins = angular({ jit: true });
    return {
      mainPlugin: plugins.find(
        (p) => p.name === '@analogjs/vite-plugin-angular',
      ),
      vmPlugin: plugins.find(
        (p) => p.name === '@analogjs/vite-plugin-angular:virtual-modules',
      ),
    };
  }

  function loadHook() {
    const { mainPlugin } = getPlugins();
    (mainPlugin as any).configResolved({
      server: { watch: {} },
      safeModulePaths: new Set(),
    });
    const hook =
      typeof mainPlugin!.load === 'function'
        ? mainPlugin!.load
        : (mainPlugin!.load as any)?.handler;
    return hook.bind({ addWatchFile: vi.fn() });
  }

  it('loads an .svg templateUrl via its virtual raw id', async () => {
    const svgPath = normalizePath(
      path.join(tmpDir, `analog-raw-${Date.now()}.svg`),
    );
    realFs.writeFileSync(
      svgPath,
      '<svg xmlns="http://www.w3.org/2000/svg"><g></g></svg>',
      'utf-8',
    );

    try {
      const { vmPlugin, mainPlugin } = getPlugins();
      const resolveId =
        typeof vmPlugin!.resolveId === 'function'
          ? vmPlugin!.resolveId
          : (vmPlugin!.resolveId as any)?.handler;
      const virtualId = resolveId(
        `angular:jit:template:file;./${path.basename(svgPath)}`,
        path.join(tmpDir, 'host.component.ts'),
      );

      expect(virtualId).toContain('virtual:@analogjs/vite-plugin-angular:raw:');
      expect(virtualId).not.toContain('.svg');

      (mainPlugin as any).configResolved({
        server: { watch: {} },
        safeModulePaths: new Set(),
      });
      const addWatchFile = vi.fn();
      const mainLoad =
        typeof mainPlugin!.load === 'function'
          ? mainPlugin!.load
          : (mainPlugin!.load as any)?.handler;
      const load = mainLoad.bind({ addWatchFile });
      const result = await load(`\0${virtualId}`);

      expect(result).toBeDefined();
      expect(result).toContain('export default');
      expect(result).toContain('<svg');
      expect(result).toContain('</svg>');
      expect(addWatchFile).toHaveBeenCalledWith(svgPath);
    } finally {
      realFs.unlinkSync(svgPath);
    }
  });

  it('handles virtual raw ids without the rollup \\0 prefix (Vitest path)', async () => {
    // Vitest's fetchModule path calls moduleGraph.ensureEntryFromUrl before
    // transformRequest, so resolveId is a no-op for the module-runner and
    // the id reaches load as a bare virtual id.
    const htmlPath = normalizePath(
      path.join(tmpDir, `analog-raw-${Date.now()}.html`),
    );
    realFs.writeFileSync(htmlPath, '<h1>hello</h1>', 'utf-8');

    try {
      const { vmPlugin, mainPlugin } = getPlugins();
      const resolveId =
        typeof vmPlugin!.resolveId === 'function'
          ? vmPlugin!.resolveId
          : (vmPlugin!.resolveId as any)?.handler;
      const virtualId = resolveId(
        `angular:jit:template:file;./${path.basename(htmlPath)}`,
        path.join(tmpDir, 'host.component.ts'),
      );
      (mainPlugin as any).configResolved({
        server: { watch: {} },
        safeModulePaths: new Set(),
      });
      const mainLoad =
        typeof mainPlugin!.load === 'function'
          ? mainPlugin!.load
          : (mainPlugin!.load as any)?.handler;
      const load = mainLoad.bind({ addWatchFile: vi.fn() });

      const result = await load(virtualId);
      expect(result).toBeDefined();
      expect(result).toContain('export default');
      expect(result).toContain('<h1>hello</h1>');
    } finally {
      realFs.unlinkSync(htmlPath);
    }
  });

  it('ignores unrelated ids', async () => {
    const load = loadHook();
    expect(await load('/project/src/data.json?raw')).toBeUndefined();
  });
});

describe('createFsWatcherCacheInvalidator', () => {
  it('clears fs and tsconfig caches before recompiling', async () => {
    const invalidateFsCaches = vi.fn();
    const invalidateTsconfigCaches = vi.fn();
    const performCompilation = vi.fn().mockResolvedValue(undefined);
    const invalidate = createFsWatcherCacheInvalidator(
      invalidateFsCaches,
      invalidateTsconfigCaches,
      performCompilation,
    );

    await invalidate();

    expect(invalidateFsCaches).toHaveBeenCalledOnce();
    expect(invalidateTsconfigCaches).toHaveBeenCalledOnce();
    expect(performCompilation).toHaveBeenCalledOnce();
  });
});

describe('evictDeletedFileMetadata', () => {
  it('removes class name and transform entries for deleted files', () => {
    const classNamesMap = new Map<string, Set<string>>([
      [
        '/workspace/apps/demo/src/app/demo.component.ts',
        new Set(['DemoComponent']),
      ],
    ]);
    const fileTransformMap = new Map<string, string>([
      ['/workspace/apps/demo/src/app/demo.component.ts', '@Component({})'],
    ]);

    evictDeletedFileMetadata(
      '/workspace/apps/demo/src/app/demo.component.ts?t=12345',
      {
        classNamesMap,
        fileTransformMap,
      },
    );

    expect(
      classNamesMap.has('/workspace/apps/demo/src/app/demo.component.ts'),
    ).toBe(false);
    expect(
      fileTransformMap.has('/workspace/apps/demo/src/app/demo.component.ts'),
    ).toBe(false);
  });
});

describe('injectViteIgnoreForHmrMetadata', () => {
  it('adds @vite-ignore to Angular HMR metadata imports', () => {
    const code =
      'return import(i0.ɵɵgetReplaceMetadataURL(id, t, import.meta.url));';

    expect(injectViteIgnoreForHmrMetadata(code)).toContain(
      'import(/* @vite-ignore */ i0.ɵɵgetReplaceMetadataURL',
    );
  });
});

describe('toAngularCompilationFileReplacements', () => {
  it('maps browser file replacements for the Angular compilation host', () => {
    expect(
      toAngularCompilationFileReplacements(
        [
          {
            replace: 'apps/demo/src/environments/environment.ts',
            with: 'apps/demo/src/environments/environment.prod.ts',
          },
          {
            replace: 'apps/demo/src/ssr-only.ts',
            ssr: 'apps/demo/src/ssr-only.server.ts',
          },
        ],
        '/workspace',
      ),
    ).toEqual({
      '/workspace/apps/demo/src/environments/environment.ts':
        '/workspace/apps/demo/src/environments/environment.prod.ts',
    });
  });

  it('returns undefined when no replacements are provided', () => {
    expect(
      toAngularCompilationFileReplacements([], '/workspace'),
    ).toBeUndefined();
  });

  it('returns undefined when all replacements are SSR-only', () => {
    expect(
      toAngularCompilationFileReplacements(
        [
          { replace: 'src/a.ts', ssr: 'src/a.server.ts' },
          { replace: 'src/b.ts', ssr: 'src/b.server.ts' },
        ],
        '/workspace',
      ),
    ).toBeUndefined();
  });

  it('passes through absolute paths without resolving against workspace root', () => {
    expect(
      toAngularCompilationFileReplacements(
        [
          {
            replace: '/absolute/src/env.ts',
            with: '/absolute/src/env.prod.ts',
          },
        ],
        '/workspace',
      ),
    ).toEqual({
      '/absolute/src/env.ts': '/absolute/src/env.prod.ts',
    });
  });

  it('handles a mix of absolute and relative paths', () => {
    expect(
      toAngularCompilationFileReplacements(
        [
          {
            replace: '/absolute/env.ts',
            with: 'relative/env.prod.ts',
          },
        ],
        '/workspace',
      ),
    ).toEqual({
      '/absolute/env.ts': '/workspace/relative/env.prod.ts',
    });
  });
});

describe('mapTemplateUpdatesToFiles', () => {
  it('maps Angular template update ids back to source files', () => {
    const updates = mapTemplateUpdatesToFiles(
      new Map([
        [
          encodeURIComponent(
            'apps/demo/src/app/demo.component.ts@DemoComponent',
          ),
          'export const hmr = true;',
        ],
      ]),
    );

    expect(
      updates.get(`${process.cwd()}/apps/demo/src/app/demo.component.ts`),
    ).toEqual(new Map([['DemoComponent', 'export const hmr = true;']]));
  });

  it('returns an empty map when input is undefined', () => {
    const updates = mapTemplateUpdatesToFiles(undefined);
    expect(updates.size).toBe(0);
  });

  it('returns an empty map when input is empty', () => {
    const updates = mapTemplateUpdatesToFiles(new Map());
    expect(updates.size).toBe(0);
  });

  it('defaults className to empty string when id has no @ separator', () => {
    const updates = mapTemplateUpdatesToFiles(
      new Map([
        [
          encodeURIComponent('apps/demo/src/app/orphan.component.ts'),
          'export const hmr = true;',
        ],
      ]),
    );

    const entry = [...updates.values()][0];
    expect(entry).toEqual(new Map([['', 'export const hmr = true;']]));
  });

  it('maps multiple updates across different files', () => {
    const updates = mapTemplateUpdatesToFiles(
      new Map([
        [
          encodeURIComponent('src/app/foo.component.ts@FooComponent'),
          'const foo = 1;',
        ],
        [
          encodeURIComponent('src/app/bar.component.ts@BarComponent'),
          'const bar = 2;',
        ],
      ]),
    );

    expect(updates.size).toBe(2);
    expect([...updates.values()].flatMap((v) => [...v.keys()]).sort()).toEqual([
      'BarComponent',
      'FooComponent',
    ]);
  });

  it('preserves updates for multiple components declared in the same file', () => {
    const updates = mapTemplateUpdatesToFiles(
      new Map([
        [
          encodeURIComponent('src/app/columns.ts@DateColumn'),
          'export default function DateColumn_UpdateMetadata() {}',
        ],
        [
          encodeURIComponent('src/app/columns.ts@ResizableDateColumn'),
          'export default function ResizableDateColumn_UpdateMetadata() {}',
        ],
      ]),
    );

    expect(updates.get(`${process.cwd()}/src/app/columns.ts`)).toEqual(
      new Map([
        [
          'DateColumn',
          'export default function DateColumn_UpdateMetadata() {}',
        ],
        [
          'ResizableDateColumn',
          'export default function ResizableDateColumn_UpdateMetadata() {}',
        ],
      ]),
    );
  });

  it('handles paths containing @ in directory names', () => {
    const updates = mapTemplateUpdatesToFiles(
      new Map([
        [
          encodeURIComponent('packages/@scope/ui/src/btn.ts@BtnComponent'),
          'export default function BtnComponent_UpdateMetadata() {}',
        ],
      ]),
    );

    expect(
      updates.get(
        normalizePath(
          path.resolve(process.cwd(), 'packages/@scope/ui/src/btn.ts'),
        ),
      ),
    ).toEqual(
      new Map([
        [
          'BtnComponent',
          'export default function BtnComponent_UpdateMetadata() {}',
        ],
      ]),
    );
  });

  it('resolves relative update paths against configured rootDirs instead of process.cwd()', () => {
    const repoRoot = '/workspace/monorepo';
    const updates = mapTemplateUpdatesToFiles(
      new Map([
        [
          encodeURIComponent(
            'apps/my-app/src/app/foo.component.ts@FooComponent',
          ),
          'export default function FooComponent_UpdateMetadata() {}',
        ],
      ]),
      [repoRoot],
    );

    expect(
      updates.get(
        normalizePath(
          path.resolve(repoRoot, 'apps/my-app/src/app/foo.component.ts'),
        ),
      ),
    ).toEqual(
      new Map([
        [
          'FooComponent',
          'export default function FooComponent_UpdateMetadata() {}',
        ],
      ]),
    );
  });
});

describe('findTemplateOwnerModules', () => {
  it('maps an external html template back to its ts owner module', () => {
    const ownerModule = {
      id: '/workspace/apps/demo/src/app/demo.component.ts',
      file: '/workspace/apps/demo/src/app/demo.component.ts',
    } as any;
    const server = {
      moduleGraph: {
        getModulesByFile: vi.fn().mockReturnValue(new Set([ownerModule])),
      },
    } as any;

    const result = findTemplateOwnerModules(
      server,
      '/workspace/apps/demo/src/app/demo.component.html',
    );

    expect(server.moduleGraph.getModulesByFile).toHaveBeenCalledWith(
      '/workspace/apps/demo/src/app/demo.component.ts',
    );
    expect(result).toEqual([ownerModule]);
  });

  it('returns no owners when the module graph has no matching ts module', () => {
    const server = {
      moduleGraph: {
        getModulesByFile: vi.fn().mockReturnValue(undefined),
      },
    } as any;

    const result = findTemplateOwnerModules(
      server,
      '/workspace/apps/demo/src/app/demo.component.html',
    );

    expect(result).toEqual([]);
  });
});

// =============================================================================
// Encapsulation plugin ordering (#2293)
//
// @tailwindcss/vite runs with enforce: 'pre', so Angular's encapsulation
// (ShadowCss rewriting :host to [_nghost-xxx]) must run AFTER Tailwind
// resolves @apply directives. Encapsulation is therefore placed in a
// separate plugin with enforce: 'post'.
// =============================================================================

describe('encapsulation plugin', () => {
  function getEncapsulationPlugin(
    options?: Parameters<typeof angular>[0],
  ): Plugin | undefined {
    const plugins = angular(options);
    return plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular:encapsulation',
    );
  }

  it('is registered as a separate plugin with enforce: "post"', () => {
    const plugin = getEncapsulationPlugin();
    expect(plugin).toBeDefined();
    expect(plugin!.enforce).toBe('post');
  });

  it('has a transform hook', () => {
    const plugin = getEncapsulationPlugin();
    expect(plugin!.transform).toBeDefined();
  });

  it('runs after the main Angular plugin in the plugin array', () => {
    const plugins = angular();
    const mainIndex = plugins.findIndex(
      (p) => p.name === '@analogjs/vite-plugin-angular',
    );
    const encapIndex = plugins.findIndex(
      (p) => p.name === '@analogjs/vite-plugin-angular:encapsulation',
    );
    expect(mainIndex).toBeGreaterThanOrEqual(0);
    expect(encapIndex).toBeGreaterThan(mainIndex);
  });
});

describe('buildStart initial compilation', () => {
  // Rollup runs `buildStart` hooks in parallel, so a plugin registered before
  // this one (e.g. `@module-federation/vite`) can pull modules through
  // `transform` while the initial compilation is still running. `buildStart`
  // has to publish its compilation promise so `transform` waits for the file
  // emitter instead of falling through to esbuild without AOT. (#2425)
  const fixtureDir = path.resolve(
    import.meta.dirname,
    '../../../..',
    'tmp',
    'vpa-buildstart-race',
  );
  const componentPath = normalizePath(
    path.join(fixtureDir, 'src', 'app.component.ts'),
  );
  const templatePath = normalizePath(
    path.join(fixtureDir, 'src', 'app.component.html'),
  );
  const stylePath = normalizePath(
    path.join(fixtureDir, 'src', 'app.component.scss'),
  );

  beforeEach(() => {
    realFs.rmSync(fixtureDir, { recursive: true, force: true });
    realFs.mkdirSync(path.join(fixtureDir, 'src'), { recursive: true });
    realFs.writeFileSync(
      path.join(fixtureDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          experimentalDecorators: true,
          skipLibCheck: true,
          types: [],
        },
        files: ['src/app.component.ts'],
      }),
      'utf-8',
    );
    realFs.writeFileSync(
      componentPath,
      `import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {}
`,
      'utf-8',
    );
    realFs.writeFileSync(templatePath, '<h1>hello</h1>', 'utf-8');
    realFs.writeFileSync(
      stylePath,
      '$color: red; h1 { color: $color; }',
      'utf-8',
    );
  });

  afterEach(() => {
    releaseCssPreprocessorWorkers();
    realFs.rmSync(fixtureDir, { recursive: true, force: true });
  });

  // The plugin reads these at creation time to pick the AOT/JIT path, so an
  // app build has to be simulated by clearing Vitest's own markers.
  function createAppBuildPlugin(options: PluginOptions = {}) {
    const { VITEST, NODE_ENV } = process.env;
    delete process.env['VITEST'];
    delete process.env['NODE_ENV'];

    try {
      return angular({
        tsconfig: path.join(fixtureDir, 'tsconfig.json'),
        workspaceRoot: fixtureDir,
        ...options,
      }).find((p) => p.name === '@analogjs/vite-plugin-angular') as any;
    } finally {
      process.env['VITEST'] = VITEST as string;
      if (NODE_ENV) {
        process.env['NODE_ENV'] = NODE_ENV;
      }
    }
  }

  it.each([
    { browser: { enabled: true }, cli: [], vscode: undefined, deferred: true },
    {
      browser: { enabled: false },
      cli: [],
      vscode: undefined,
      deferred: false,
    },
    { browser: undefined, cli: [], vscode: undefined, deferred: false },
    { browser: { enabled: false }, cli: [], vscode: '1', deferred: true },
    {
      browser: {},
      cli: ['--browser.enabled'],
      vscode: undefined,
      deferred: true,
    },
    {
      browser: { enabled: false },
      cli: ['--browser'],
      vscode: undefined,
      deferred: true,
    },
    {
      browser: { enabled: true },
      cli: ['--browser.enabled=false'],
      vscode: undefined,
      deferred: false,
    },
    {
      browser: undefined,
      cli: ['--browser.enabled'],
      vscode: undefined,
      deferred: false,
    },
  ])(
    'compiles on demand only for browser/VS Code tests (browser=$browser, cli=$cli, vscode=$vscode)',
    async ({ browser, cli, vscode, deferred }) => {
      vi.stubEnv('VITEST_VSCODE', vscode);
      const argv = process.argv;
      process.argv = [...argv.slice(0, 2), ...cli];
      vi.mocked(NgtscProgram).mockClear();
      const plugins = [];

      try {
        const config = await resolveConfig(
          {
            configFile: false,
            root: fixtureDir,
            test: { browser, watch: false },
          },
          'serve',
        );
        const ctx = {
          environment: { config },
          warn: vi.fn(),
          error: vi.fn(),
          addWatchFile: vi.fn(),
        };

        // Model Vitest's main and browser servers sharing the project config.
        for (let i = 0; i < 2; i++) {
          const plugin = angular({
            tsconfig: path.join(fixtureDir, 'tsconfig.json'),
            workspaceRoot: fixtureDir,
            jit: false,
          }).find((p) => p.name === '@analogjs/vite-plugin-angular') as any;
          plugins.push(plugin);
          await plugin.config({ root: fixtureDir }, { command: 'serve' });
          plugin.configResolved(config);
          await plugin.buildStart.call(ctx);
        }

        expect(NgtscProgram).toHaveBeenCalledTimes(deferred ? 0 : 2);

        const code = realFs.readFileSync(componentPath, 'utf-8');
        const browserPlugin = plugins[1];
        const results = await Promise.all(
          Array.from({ length: 3 }, () =>
            browserPlugin.transform.handler.call(ctx, code, componentPath),
          ),
        );
        for (const result of results) {
          expect(result?.code).toContain('ɵcmp');
        }
        expect(NgtscProgram).toHaveBeenCalledTimes(deferred ? 1 : 2);
        expect(ctx.error).not.toHaveBeenCalled();
      } finally {
        process.argv = argv;
        for (const plugin of plugins) {
          await plugin.buildEnd.call({});
        }
        vi.unstubAllEnvs();
      }
    },
    60_000,
  );

  it('keeps AOT output for environments still building after another ends and closes', async () => {
    const plugin = createAppBuildPlugin({ jit: false });
    await plugin.config({ root: fixtureDir, build: {} }, { command: 'build' });
    const config = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'production' },
      'build',
    );
    plugin.configResolved(config);
    const ctx = {
      environment: { config },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };

    await plugin.buildStart.call(ctx);
    await plugin.buildStart.call(ctx);
    await plugin.buildEnd.call(ctx);
    await plugin.closeBundle();

    const code = realFs.readFileSync(componentPath, 'utf-8');
    const result = await plugin.transform.handler.call(
      ctx,
      code,
      componentPath,
    );
    expect(result?.code).toContain('ɵcmp');

    await plugin.buildEnd.call(ctx);
    await plugin.closeBundle();
    expect(
      await plugin.transform.handler.call(ctx, code, componentPath),
    ).toBeUndefined();
  }, 60_000);

  it.each([
    { command: 'build', jit: false },
    { command: 'serve', jit: false },
    { command: 'build', jit: true },
    { command: 'serve', jit: true },
  ] as const)(
    'emits source-linked workspace packages in $command mode (jit=$jit)',
    async ({ command, jit }) => {
      const libDir = path.join(fixtureDir, 'lib');
      realFs.mkdirSync(libDir, { recursive: true });
      realFs.mkdirSync(path.join(fixtureDir, 'node_modules'), {
        recursive: true,
      });
      realFs.writeFileSync(
        path.join(libDir, 'package.json'),
        JSON.stringify({
          name: 'linked-lib',
          type: 'module',
          exports: {
            '.': './index.ts',
            './types': './types.d.ts',
            './*': './*.ts',
          },
        }),
      );
      realFs.writeFileSync(
        path.join(libDir, 'index.ts'),
        "export { DemoDirective } from './directive';",
      );
      realFs.writeFileSync(
        path.join(libDir, 'directive.ts'),
        "import { Directive } from '@angular/core'; @Directive({ selector: '[demo]', standalone: true }) export class DemoDirective {}",
      );
      const declarationPath = path.join(libDir, 'types.d.ts');
      realFs.writeFileSync(
        declarationPath,
        'export interface LinkedType { value: string; }',
      );
      const installedDir = path.join(fixtureDir, 'node_modules/installed-lib');
      realFs.mkdirSync(installedDir, { recursive: true });
      realFs.writeFileSync(
        path.join(installedDir, 'package.json'),
        JSON.stringify({ name: 'installed-lib', exports: './index.ts' }),
      );
      const installedPath = path.join(installedDir, 'index.ts');
      realFs.writeFileSync(installedPath, 'export const installed = 42;');
      realFs.symlinkSync(
        libDir,
        path.join(fixtureDir, 'node_modules/linked-lib'),
        'junction',
      );
      realFs.appendFileSync(
        componentPath,
        "\nexport { DemoDirective } from 'linked-lib';\nexport type { LinkedType } from 'linked-lib/types';\nexport { installed } from 'installed-lib';",
      );
      const entries = Array.from({ length: 8 }, (_, index) => `entry${index}`);
      for (const entry of entries) {
        realFs.writeFileSync(
          path.join(libDir, `${entry}.ts`),
          `export const ${entry} = 42;`,
        );
        realFs.appendFileSync(
          componentPath,
          `\nexport { ${entry} } from 'linked-lib/${entry}';`,
        );
      }
      vi.mocked(NgtscProgram).mockClear();
      const mainPlugin = createAppBuildPlugin({
        disableTypeChecking: false,
        jit,
      });
      await mainPlugin.config({ root: fixtureDir, build: {} }, { command });
      const resolvedConfig = await resolveConfig(
        { configFile: false, root: fixtureDir, mode: 'production' },
        command,
      );
      mainPlugin.configResolved(resolvedConfig);
      const ctx = {
        environment: { config: resolvedConfig },
        warn: vi.fn(),
        error: vi.fn(),
        addWatchFile: vi.fn(),
      };
      await mainPlugin.buildStart.call(ctx);
      if (!jit) {
        const program = vi
          .mocked(NgtscProgram)
          .mock.results[0].value.getTsProgram();
        for (const externalPath of [declarationPath, installedPath]) {
          const sourceFile = program.getSourceFile(normalizePath(externalPath));
          expect(sourceFile).toBeDefined();
          expect(program.isSourceFileFromExternalLibrary(sourceFile)).toBe(
            true,
          );
        }
      }
      const transform = async (name: string) => {
        const id = normalizePath(path.join(libDir, name));
        return mainPlugin.transform.handler.call(
          ctx,
          realFs.readFileSync(id, 'utf8'),
          id,
        );
      };
      expect((await transform('index.ts'))?.code).toContain('DemoDirective');
      expect((await transform('directive.ts'))?.code).toContain(
        jit ? '__decorate' : 'ɵdir',
      );
      expect((await transform('index.ts'))?.code).toContain('DemoDirective');
      const results = await Promise.all(
        entries.map((entry) => transform(`${entry}.ts`)),
      );
      results.forEach((result, index) =>
        expect(result?.code).toContain(`${entries[index]} = 42`),
      );
      expect(NgtscProgram).toHaveBeenCalledTimes(jit ? 0 : 1);
      realFs.appendFileSync(
        path.join(libDir, 'directive.ts'),
        '\nexport const updated = 42;',
      );
      await mainPlugin.handleHotUpdate({
        file: normalizePath(path.join(libDir, 'directive.ts')),
        modules: [],
      });
      expect((await transform('directive.ts'))?.code).toContain('updated = 42');
      expect(NgtscProgram).toHaveBeenCalledTimes(jit ? 0 : 2);
      await mainPlugin.buildEnd.call(ctx);
      expect(ctx.error).not.toHaveBeenCalled();
      const watchers = new Map<string, (file: string) => void>();
      mainPlugin.configureServer({
        watcher: {
          on: (event: string, handler: (file: string) => void) =>
            watchers.set(event, handler),
        },
      });
      const barrel = normalizePath(path.join(libDir, 'index.ts'));
      realFs.rmSync(barrel);
      vi.useFakeTimers();
      try {
        const unlink = watchers.get('unlink');
        expect(unlink).toBeDefined();
        unlink?.(barrel);
        await vi.advanceTimersByTimeAsync(100);
        await mainPlugin.buildStart.call(ctx);
        expect(
          await mainPlugin.transform.handler.call(ctx, '', barrel),
        ).toBeUndefined();
      } finally {
        vi.useRealTimers();
      }
      await mainPlugin.buildEnd.call(ctx);
      expect(ctx.warn).not.toHaveBeenCalled();
    },
    60_000,
  );

  it('waits for the initial compilation before emitting a transform result', async () => {
    const mainPlugin = createAppBuildPlugin();

    await mainPlugin.config(
      { root: fixtureDir, build: {} },
      { command: 'build' },
    );
    const resolvedConfig = {
      root: fixtureDir,
      mode: 'production',
      build: {},
      server: { watch: {} },
      safeModulePaths: new Set(),
      css: {},
    };
    mainPlugin.configResolved(resolvedConfig);

    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const code = realFs.readFileSync(componentPath, 'utf-8');

    // Deliberately don't await `buildStart` — this is the racing plugin's view.
    const buildStart = mainPlugin.buildStart.call(ctx);
    const result = await mainPlugin.transform.handler.call(
      ctx,
      code,
      componentPath,
    );
    await buildStart;

    expect(result?.code).toContain('ɵcmp');
    expect(ctx.warn).not.toHaveBeenCalled();
  }, 60_000);

  it('emits sourcemaps for production builds when build.sourcemap is enabled', async () => {
    const mainPlugin = createAppBuildPlugin();
    realFs.writeFileSync(
      componentPath,
      `import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
})
export class AppComponent {}
`,
      'utf-8',
    );

    await mainPlugin.config(
      { root: fixtureDir, build: { sourcemap: true } },
      { command: 'build' },
    );
    const resolvedConfig = {
      root: fixtureDir,
      mode: 'production',
      build: { sourcemap: true },
      server: { watch: {} },
      safeModulePaths: new Set(),
      css: {},
    };
    mainPlugin.configResolved(resolvedConfig);

    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const code = realFs.readFileSync(componentPath, 'utf-8');

    await mainPlugin.buildStart.call(ctx);
    const result = await mainPlugin.transform.handler.call(
      ctx,
      code,
      componentPath,
    );

    expect(result?.code).toContain('ɵcmp');
    const generatedOffset = result.code.indexOf('AppComponent');
    const generatedBeforeTarget = result.code.slice(0, generatedOffset);
    const generatedLine = generatedBeforeTarget.split('\n').length - 1;
    const generatedColumn =
      generatedOffset - generatedBeforeTarget.lastIndexOf('\n') - 1;
    const entry = new SourceMap(JSON.parse(result.map)).findEntry(
      generatedLine,
      generatedColumn,
    );
    const sources = JSON.parse(result.map).sources as string[];

    expect(entry.originalSource).toBe(normalizePath(componentPath));
    expect(entry.originalLine).toBe(7);
    expect(entry.originalColumn).toBe(13);
    expect(sources).toContain(normalizePath(templatePath));
  }, 60_000);

  it('compiles mixed component and template edits once and serves every updated component', async () => {
    const components = Array.from({ length: 10 }, (_, index) => {
      const id = normalizePath(path.join(fixtureDir, `src/burst${index}.ts`));
      const template = id.replace('.ts', '.html');
      const code = `import { Component } from '@angular/core';
        @Component({ standalone: true, templateUrl: './burst${index}.html' })
        export class Burst${index} { value = 'before'; }`;
      realFs.writeFileSync(id, code);
      realFs.writeFileSync(template, '<p>before</p>');
      realFs.appendFileSync(
        componentPath,
        `\nexport { Burst${index} } from './burst${index}';`,
      );
      return { id, template, code };
    });
    const mainPlugin = createAppBuildPlugin();
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'development' },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const server = {
      moduleGraph: { invalidateModule: vi.fn(), getModulesByFile: vi.fn() },
      ws: { send: vi.fn() },
    };
    try {
      await mainPlugin.buildStart.call(ctx);
      for (const { id, code } of components) {
        await mainPlugin.transform.handler.call(ctx, code, id);
      }
      vi.mocked(NgtscProgram).mockClear();
      const updates = components.map(({ id, template, code }, index) => {
        const resource = index % 2 === 1;
        realFs.writeFileSync(
          resource ? template : id,
          resource ? '<p>after</p>' : code.replace('before', 'after'),
        );
        const owner = { id };
        return mainPlugin.handleHotUpdate({
          file: resource ? template : id,
          modules: resource
            ? [{ id: template, file: template, importers: new Set([owner]) }]
            : [owner],
          server,
        });
      });
      // Transforms must also wait when the debounce window is still open.
      const output = Promise.all(
        components.map(({ id }) =>
          mainPlugin.transform.handler.call(
            ctx,
            realFs.readFileSync(id, 'utf8'),
            id,
          ),
        ),
      );
      await Promise.all(updates);
      expect(NgtscProgram).toHaveBeenCalledOnce();
      for (const result of await output) expect(result.code).toContain('after');
      expect(ctx.error).not.toHaveBeenCalled();
    } finally {
      await mainPlugin.buildEnd.call(ctx);
      await mainPlugin.closeBundle();
    }
  }, 60_000);

  it('sends a component update for a template edit after a non-component file change', async () => {
    const mainPlugin = createAppBuildPlugin({ liveReload: true });
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'development' },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const server = {
      moduleGraph: { invalidateModule: vi.fn(), getModulesByFile: vi.fn() },
      ws: { send: vi.fn() },
    };
    const editTemplate = (content: string) => {
      realFs.writeFileSync(templatePath, content);
      return mainPlugin.handleHotUpdate({
        file: templatePath,
        modules: [
          {
            id: templatePath,
            file: templatePath,
            importers: new Set([{ id: componentPath }]),
          },
        ],
        server,
      });
    };
    const componentUpdates = () =>
      server.ws.send.mock.calls.filter(
        ([event]) => event === 'angular:component-update',
      ).length;
    try {
      await mainPlugin.buildStart.call(ctx);
      await mainPlugin.transform.handler.call(
        ctx,
        realFs.readFileSync(componentPath, 'utf8'),
        componentPath,
      );

      await editTemplate('<h1>first</h1>');
      expect(componentUpdates()).toBe(1);

      const unrelated = normalizePath(path.join(fixtureDir, 'src/util.ts'));
      realFs.writeFileSync(unrelated, 'export const util = 1;');
      await mainPlugin.handleHotUpdate({
        file: unrelated,
        modules: [],
        server,
      });

      await editTemplate('<h1>second</h1>');
      expect(componentUpdates()).toBe(2);

      // Mixed HMR owners: template imported by both AppComponent and a non-component module
      const previewMod = {
        id: normalizePath(path.join(fixtureDir, 'src/preview.ts')),
      };
      realFs.writeFileSync(templatePath, '<h1>third</h1>');
      const mixedResult = await mainPlugin.handleHotUpdate({
        file: templatePath,
        modules: [
          {
            id: templatePath,
            file: templatePath,
            importers: new Set([{ id: componentPath }, previewMod]),
          },
        ],
        server,
      });
      expect(componentUpdates()).toBe(3);
      expect(mixedResult).toEqual([previewMod]);

      // Rejected component TS logic edit sends an explicit full-reload and returns []
      // so accepting Vite importers cannot swallow the reload.
      server.ws.send.mockClear();
      realFs.writeFileSync(
        componentPath,
        `
          import { Component } from '@angular/core';
          @Component({ selector: 'app-root', standalone: true, templateUrl: './app.component.html' })
          export class AppComponent { count = 2; }
        `,
      );
      const compMod = { id: componentPath };
      const logicResult = await mainPlugin.handleHotUpdate({
        file: componentPath,
        modules: [compMod],
        server,
      });
      expect(logicResult).toEqual([]);
      expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith(compMod);
      expect(server.ws.send).toHaveBeenCalledWith({
        type: 'full-reload',
        triggeredBy: componentPath,
      });
    } finally {
      await mainPlugin.buildEnd.call(ctx);
      await mainPlugin.closeBundle();
    }
  }, 60_000);

  it('invalidates cached inline stylesheet modules when the component file changes', async () => {
    const writeComponent = (color: string) =>
      realFs.writeFileSync(
        componentPath,
        `import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  template: '<h1>hello</h1>',
  styles: \`h1 { color: ${color}; }\`,
})
export class AppComponent {}
`,
        'utf-8',
      );
    writeComponent('red');
    const mainPlugin = createAppBuildPlugin({ liveReload: true });
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'development' },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    // Vite keys the synthetic `<file>.<Class>-<n>.css?direct&ngcomp=…`
    // module under its query-less path, so getModulesByFile finds it there.
    const inlineStyleModule = {
      id: `${componentPath}.AppComponent-0.css?direct&ngcomp=ng-c1&e=0`,
      file: `${componentPath}.AppComponent-0.css`,
    };
    const server = {
      moduleGraph: {
        invalidateModule: vi.fn(),
        getModulesByFile: vi.fn((file: string) =>
          file === inlineStyleModule.file
            ? new Set([inlineStyleModule])
            : undefined,
        ),
      },
      ws: { send: vi.fn() },
    };
    try {
      await mainPlugin.buildStart.call(ctx);
      await mainPlugin.transform.handler.call(
        ctx,
        realFs.readFileSync(componentPath, 'utf8'),
        componentPath,
      );

      writeComponent('blue');
      await mainPlugin.handleHotUpdate({
        file: componentPath,
        modules: [{ id: componentPath }],
        server,
      });

      expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith(
        inlineStyleModule,
      );
      expect(server.ws.send).toHaveBeenCalledWith(
        'angular:component-update',
        expect.anything(),
      );
    } finally {
      await mainPlugin.buildEnd.call(ctx);
      await mainPlugin.closeBundle();
    }
  }, 60_000);

  it('invalidates cached inline stylesheet modules when the changed file path goes through a symlink', async () => {
    realFs.writeFileSync(
      componentPath,
      `import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: true,
  template: '<h1>hello</h1>',
  styles: \`h1 { color: red; }\`,
})
export class AppComponent {}
`,
      'utf-8',
    );
    // The program registers inline styles under the real path, while the
    // watcher may report the component under the symlinked one.
    const linkDir = `${fixtureDir}-link`;
    realFs.rmSync(linkDir, { recursive: true, force: true });
    realFs.symlinkSync(fixtureDir, linkDir, 'junction');
    const linkedComponentPath = normalizePath(
      path.join(linkDir, 'src', 'app.component.ts'),
    );
    const mainPlugin = createAppBuildPlugin({ liveReload: true });
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'development' },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const inlineStyleModule = { file: `${componentPath}.AppComponent-0.css` };
    const server = {
      moduleGraph: {
        invalidateModule: vi.fn(),
        getModulesByFile: vi.fn((file: string) =>
          file === inlineStyleModule.file
            ? new Set([inlineStyleModule])
            : undefined,
        ),
      },
      ws: { send: vi.fn() },
    };
    try {
      await mainPlugin.buildStart.call(ctx);
      await mainPlugin.transform.handler.call(
        ctx,
        realFs.readFileSync(componentPath, 'utf8'),
        componentPath,
      );

      await mainPlugin.handleHotUpdate({
        file: linkedComponentPath,
        modules: [],
        server,
      });

      expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith(
        inlineStyleModule,
      );
    } finally {
      await mainPlugin.buildEnd.call(ctx);
      await mainPlugin.closeBundle();
      realFs.rmSync(linkDir, { recursive: true, force: true });
    }
  }, 60_000);

  it('refreshes diagnostics when a declaration changes without restarting', async () => {
    const declaration = path.join(fixtureDir, 'src/routes.d.ts');
    realFs.writeFileSync(declaration, "type RoutePath = '/about';");
    const tsconfig = path.join(fixtureDir, 'tsconfig.json');
    const config = JSON.parse(realFs.readFileSync(tsconfig, 'utf8'));
    config.include = ['src/**/*.d.ts'];
    realFs.writeFileSync(tsconfig, JSON.stringify(config));
    const code = `
      import { Component } from '@angular/core';
      @Component({ standalone: true, template: '' })
      export class AppComponent { path: RoutePath = '/about'; }
    `;
    realFs.writeFileSync(componentPath, code);
    const mainPlugin = createAppBuildPlugin({ disableTypeChecking: false });
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      {
        configFile: false,
        root: fixtureDir,
        mode: 'development',
      },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    await mainPlugin.buildStart.call(ctx);
    await mainPlugin.transform.handler.call(ctx, code, componentPath);
    expect(ctx.error).not.toHaveBeenCalled();

    const server = {
      moduleGraph: { invalidateAll: vi.fn() },
      ws: { send: vi.fn() },
    };
    realFs.writeFileSync(declaration, "type RoutePath = '/renamed';");
    await mainPlugin.handleHotUpdate({
      file: declaration,
      modules: [],
      server,
    });
    await mainPlugin.transform.handler.call(ctx, code, componentPath);
    expect(ctx.error).toHaveBeenCalledWith(
      expect.stringContaining('is not assignable'),
    );
    expect(server.moduleGraph.invalidateAll).toHaveBeenCalledOnce();
    expect(server.ws.send).toHaveBeenCalledWith({
      type: 'full-reload',
      triggeredBy: declaration,
    });

    ctx.error.mockClear();
    realFs.writeFileSync(declaration, "type RoutePath = '/about';");
    await mainPlugin.handleHotUpdate({
      file: declaration,
      modules: [],
      server,
    });
    await mainPlugin.transform.handler.call(ctx, code, componentPath);
    expect(ctx.error).not.toHaveBeenCalled();
  }, 60_000);

  it('reports program diagnostics instead of crashing on shim file references', async () => {
    // A file outside `rootDir` makes TypeScript explain why it, and the
    // Angular type-check shim next to it, are in the program. The shim's
    // inclusion reason indexes the `referencedFiles` Angular added.
    realFs.mkdirSync(path.join(fixtureDir, 'outside'), { recursive: true });
    realFs.writeFileSync(
      path.join(fixtureDir, 'outside/dep.ts'),
      'export const dep = 1;',
    );
    const tsconfig = path.join(fixtureDir, 'tsconfig.json');
    const config = JSON.parse(realFs.readFileSync(tsconfig, 'utf8'));
    config.compilerOptions.rootDir = 'src';
    realFs.writeFileSync(tsconfig, JSON.stringify(config));
    const code = `
      import { Component } from '@angular/core';
      import { dep } from '../outside/dep';
      @Component({ standalone: true, template: '{{ dep }}' })
      export class AppComponent { dep = dep; }
    `;
    realFs.writeFileSync(componentPath, code);
    const mainPlugin = createAppBuildPlugin({ disableTypeChecking: false });
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'development' },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    await mainPlugin.buildStart.call(ctx);
    await mainPlugin.transform.handler.call(ctx, code, componentPath);

    expect(ctx.error).toHaveBeenCalledWith(expect.stringContaining('rootDir'));
    expect(ctx.error).not.toHaveBeenCalledWith(
      expect.stringContaining('referencedFiles'),
    );
  }, 60_000);

  it.each([{ jit: false }, { jit: true }])(
    'emits the same code without the type check TypeScript does on emit (jit: $jit)',
    async ({ jit }) => {
      const write = (file: string, code: string) =>
        realFs.writeFileSync(path.join(fixtureDir, 'src', file), code);
      write('size.ts', 'export const enum Size { Small = 41, Large }');
      write(
        'types.ts',
        'export interface Shape { size: number; }\nexport class Unused {}',
      );
      write(
        'service.ts',
        "import { Injectable } from '@angular/core'; @Injectable() export class Service {}",
      );
      const code = `
      import { Component, Input } from '@angular/core';
      import { Size } from './size';
      import { Shape, Unused } from './types';
      import { Service } from './service';
      @Component({ standalone: true, template: '', providers: [Service] })
      export class AppComponent {
        @Input() service?: Service;
        size = Size.Large;
        shape?: Shape;
        constructor(service: Service, unused?: Unused) {}
      }
    `;
      realFs.writeFileSync(componentPath, code);
      const tsconfig = path.join(fixtureDir, 'tsconfig.json');
      const config = JSON.parse(realFs.readFileSync(tsconfig, 'utf8'));
      config.compilerOptions.emitDecoratorMetadata = true;
      realFs.writeFileSync(tsconfig, JSON.stringify(config));

      const compile = async (disableTypeChecking: boolean) => {
        vi.mocked(NgtscProgram).mockClear();
        const mainPlugin = createAppBuildPlugin({ disableTypeChecking, jit });
        await mainPlugin.config({ root: fixtureDir }, { command: 'build' });
        const resolvedConfig = await resolveConfig(
          { configFile: false, root: fixtureDir, mode: 'production' },
          'build',
        );
        mainPlugin.configResolved(resolvedConfig);
        const ctx = {
          environment: { config: resolvedConfig },
          warn: vi.fn(),
          error: vi.fn(),
          addWatchFile: vi.fn(),
        };
        await mainPlugin.buildStart.call(ctx);
        const result = await mainPlugin.transform.handler.call(
          ctx,
          code,
          componentPath,
        );
        expect(ctx.error).not.toHaveBeenCalled();
        return {
          code: result.code,
          noCheck: vi.mocked(NgtscProgram).mock.calls[0]?.[1]['noCheck'],
        };
      };

      const checked = await compile(false);
      const unchecked = await compile(true);
      expect(unchecked.code).toBe(checked.code);
      expect(unchecked.code).toContain('42');
      expect(unchecked.code).toContain('./service');
      if (!jit) {
        expect(checked.noCheck).toBeUndefined();
        expect(unchecked.noCheck).toBe(true);
      }
    },
    60_000,
  );

  it('evicts deleted source files before recompiling a recreated file', async () => {
    const mainPlugin = createAppBuildPlugin();
    const source = (value: string) => `
      import { Component } from '@angular/core';
      @Component({ standalone: true, template: '' })
      export class AppComponent { value = '${value}'; }
    `;
    realFs.writeFileSync(componentPath, source('before-delete'));
    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'development' },
      'serve',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const listeners = new Map<string, (file: string) => void>();
    mainPlugin.configureServer({
      watcher: {
        on: (event: string, listener: (file: string) => void) =>
          listeners.set(event, listener),
      },
    });
    await mainPlugin.buildStart.call(ctx);
    const before = await mainPlugin.transform.handler.call(
      ctx,
      source('before-delete'),
      componentPath,
    );
    expect(before.code).toContain('before-delete');

    realFs.unlinkSync(componentPath);
    vi.useFakeTimers();
    try {
      listeners.get('unlink')!(componentPath);
    } finally {
      // Recompile explicitly below instead of waiting for the filesystem debounce.
      vi.clearAllTimers();
      vi.useRealTimers();
    }
    realFs.writeFileSync(componentPath, source('after-recreate'));
    await mainPlugin.buildStart.call(ctx);
    const after = await mainPlugin.transform.handler.call(
      ctx,
      source('after-recreate'),
      componentPath,
    );
    expect(after.code).toContain('after-recreate');
    expect(after.code).not.toContain('before-delete');
    expect(ctx.error).not.toHaveBeenCalled();
  }, 60_000);

  it.each([
    { jit: false, closeBeforeEnd: false },
    { jit: true, closeBeforeEnd: false },
    { jit: false, closeBeforeEnd: true },
    { jit: true, closeBeforeEnd: true },
  ])(
    'reuses the watched builder and releases it on close (jit=$jit, closeBeforeEnd=$closeBeforeEnd)',
    async ({ jit, closeBeforeEnd }) => {
      const require = createRequire(import.meta.url);
      const ts = require('typescript');
      const tsModule = require.cache[require.resolve('typescript')]!;
      const createBuilder = vi.fn(
        ts.createEmitAndSemanticDiagnosticsBuilderProgram,
      );
      tsModule.exports = new Proxy(ts, {
        get(target, property, receiver) {
          return property === 'createEmitAndSemanticDiagnosticsBuilderProgram'
            ? createBuilder
            : Reflect.get(target, property, receiver);
        },
      });
      let plugin;
      try {
        plugin = createAppBuildPlugin({ jit });
      } finally {
        tsModule.exports = ts;
      }
      await plugin.config({ root: fixtureDir }, { command: 'serve' });
      const config = await resolveConfig(
        { configFile: false, root: fixtureDir },
        'serve',
      );
      plugin.configResolved(config);
      const ctx = {
        environment: { config },
        warn: vi.fn(),
        error: vi.fn(),
        addWatchFile: vi.fn(),
      };
      const code = realFs.readFileSync(componentPath, 'utf-8');

      await plugin.buildStart.call(ctx);
      await plugin.buildEnd.call(ctx);
      const firstBuilder = createBuilder.mock.results.at(-1)?.value;
      expect(firstBuilder).toBeDefined();
      await plugin.buildStart.call(ctx);
      await plugin.buildEnd.call(ctx);
      expect(createBuilder.mock.calls.at(-1)?.[jit ? 3 : 2]).toBe(firstBuilder);

      const retained = await plugin.transform.handler.call(
        ctx,
        code,
        componentPath,
      );
      expect(retained?.code).toContain('AppComponent');

      if (closeBeforeEnd) {
        await plugin.buildStart.call(ctx);
        await plugin.closeBundle();
        const active = await plugin.transform.handler.call(
          ctx,
          code,
          componentPath,
        );
        expect(active?.code).toContain('AppComponent');
        await plugin.buildEnd.call(ctx);
      } else {
        await plugin.closeBundle();
      }
      const released = await plugin.transform.handler.call(
        ctx,
        code,
        componentPath,
      );
      expect(released).toBeUndefined();
      await plugin.closeBundle();
      await plugin.buildStart.call(ctx);
      expect(createBuilder.mock.calls.at(-1)?.[jit ? 3 : 2]).toBeUndefined();
      await plugin.buildEnd.call(ctx);
      await plugin.closeBundle();
      expect(ctx.error).not.toHaveBeenCalled();
    },
    60_000,
  );

  it('releases production compilation output at buildEnd', async () => {
    const mainPlugin = createAppBuildPlugin();

    await mainPlugin.config(
      { root: fixtureDir, build: {} },
      { command: 'build' },
    );
    const resolvedConfig = {
      root: fixtureDir,
      mode: 'production',
      build: {},
      server: { watch: {} },
      safeModulePaths: new Set(),
      css: {},
    };
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const code = realFs.readFileSync(componentPath, 'utf-8');

    await mainPlugin.buildStart.call(ctx);
    const compiled = await mainPlugin.transform.handler.call(
      ctx,
      code,
      componentPath,
    );
    await mainPlugin.buildEnd.call(ctx);
    const released = await mainPlugin.transform.handler.call(
      ctx,
      code,
      componentPath,
    );

    expect(compiled?.code).toContain('ɵcmp');
    expect(released).toBeUndefined();
  }, 60_000);

  it('preprocesses styles with the top-level resolved config (#2556)', async () => {
    // Vite keys its CSS preprocessor worker cache by the top-level config
    // object, so `this.environment.config` (a distinct object) must never be
    // handed to `preprocessCSS` — that falls back to a worker Vite never
    // closes and keeps Vitest from exiting.
    vi.mocked(preprocessCSS).mockClear();
    const mainPlugin = createAppBuildPlugin();

    await mainPlugin.config(
      { root: fixtureDir, build: {} },
      { command: 'build' },
    );
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'production' },
      'build',
    );
    mainPlugin.configResolved(resolvedConfig);
    const ctx = {
      environment: { config: resolvedConfig.environments['client'] },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };

    await mainPlugin.buildStart.call(ctx);

    expect(ctx.environment.config).not.toBe(resolvedConfig);
    expect(vi.mocked(preprocessCSS)).toHaveBeenCalled();
    for (const [, , config] of vi.mocked(preprocessCSS).mock.calls) {
      expect(config).toBe(resolvedConfig);
    }
  }, 60_000);

  it('handles missing this.environment gracefully', async () => {
    const mainPlugin = createAppBuildPlugin();

    await mainPlugin.config(
      { root: fixtureDir, build: {} },
      { command: 'build' },
    );
    const resolvedConfig = {
      root: fixtureDir,
      mode: 'production',
      build: {},
      server: { watch: {} },
      safeModulePaths: new Set(),
      css: {},
      plugins: [],
    };
    mainPlugin.configResolved(resolvedConfig);

    // Context without this.environment (e.g. older Vite or minimal test harness)
    const ctx = {
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };
    const code = realFs.readFileSync(componentPath, 'utf-8');

    await mainPlugin.buildStart.call(ctx);
    const result = await mainPlugin.transform.handler.call(
      ctx,
      code,
      componentPath,
    );

    expect(result?.code).toContain('ɵcmp');
  }, 60_000);

  it('does not warn for non-Angular files calling encodeURIComponent outside tsconfig', async () => {
    const mainPlugin = createAppBuildPlugin();
    const strayFile = normalizePath(path.join(fixtureDir, 'stray-helper.ts'));
    realFs.writeFileSync(
      strayFile,
      'export const buildUrl = (v: string) => encodeURIComponent(v);\n',
      'utf-8',
    );

    await mainPlugin.config(
      { root: fixtureDir, build: {} },
      { command: 'build' },
    );
    const resolvedConfig = await resolveConfig(
      { configFile: false, root: fixtureDir, mode: 'production' },
      'build',
    );
    mainPlugin.configResolved(resolvedConfig);

    const ctx = {
      environment: { config: resolvedConfig.environments['client'] },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };

    await mainPlugin.buildStart.call(ctx);
    const result = await mainPlugin.transform.handler.call(
      ctx,
      realFs.readFileSync(strayFile, 'utf-8'),
      strayFile,
    );

    expect(result).toBeUndefined();
    expect(ctx.warn).not.toHaveBeenCalled();
  }, 60_000);

  it('recompiles edited templateUrl in Vitest watch mode when HMR is disabled', async () => {
    const templatePath = normalizePath(
      path.join(fixtureDir, 'src/app.component.html'),
    );
    const componentCode = `
      import { Component } from '@angular/core';
      @Component({ selector: 'app-root', standalone: true, templateUrl: './app.component.html' })
      export class AppComponent {}
    `;
    realFs.writeFileSync(templatePath, '<p>v1</p>', 'utf-8');
    realFs.writeFileSync(componentPath, componentCode, 'utf-8');

    const plugins = angular({
      tsconfig: path.join(fixtureDir, 'tsconfig.json'),
      jit: false,
      workspaceRoot: fixtureDir,
    });
    const mainPlugin = plugins.find(
      (plugin) => plugin.name === '@analogjs/vite-plugin-angular',
    ) as any;

    await mainPlugin.config({ root: fixtureDir }, { command: 'serve' });
    const resolvedConfig = await resolveConfig(
      {
        configFile: false,
        root: fixtureDir,
        mode: 'test',
        server: { hmr: false },
      },
      'serve',
    );
    (resolvedConfig as any).test = { watch: true };
    mainPlugin.configResolved(resolvedConfig);

    const changeListeners: Array<(file: string) => void> = [];
    const compMod = { id: componentPath, lastInvalidationTimestamp: 0 };
    mainPlugin.configureServer({
      watcher: {
        on: (event: string, listener: (file: string) => void) => {
          if (event === 'change') changeListeners.push(listener);
        },
      },
      moduleGraph: {
        getModuleById: (id: string) => (id === componentPath ? compMod : null),
      },
    });

    const ctx = {
      environment: { config: resolvedConfig },
      warn: vi.fn(),
      error: vi.fn(),
      addWatchFile: vi.fn(),
    };

    try {
      await mainPlugin.buildStart.call(ctx);
      const first = await mainPlugin.transform.handler.call(
        ctx,
        componentCode,
        componentPath,
      );
      expect(first?.code).toContain('v1');
      expect(ctx.addWatchFile).toHaveBeenCalledWith(templatePath);

      // Simulate Vitest watch mode: watcher emits 'change' on templateUrl,
      // Vitest invalidates the owning component module, and re-transforms it
      // without invoking Vite's handleHotUpdate (server.hmr is false).
      realFs.writeFileSync(templatePath, '<p>v2</p>', 'utf-8');
      for (const listener of changeListeners) {
        listener(templatePath);
      }
      compMod.lastInvalidationTimestamp = Date.now();

      const second = await mainPlugin.transform.handler.call(
        ctx,
        componentCode,
        componentPath,
      );
      expect(second?.code).toContain('v2');
      expect(second?.code).not.toContain('v1');
    } finally {
      await mainPlugin.buildEnd.call(ctx);
      await mainPlugin.closeBundle();
    }
  }, 60_000);
});
