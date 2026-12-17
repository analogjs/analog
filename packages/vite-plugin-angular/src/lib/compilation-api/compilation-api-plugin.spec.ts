import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseSync } from 'oxc-parser';

const createAngularCompilationMock = vi.fn();
const preprocessCSSMock = vi.fn();
const originalNodeEnv = process.env['NODE_ENV'];
const originalVitestEnv = process.env['VITEST'];

let cachedViteActual: typeof import('vite');
let cachedDevkitActual: typeof import('../utils/devkit.js');

describe('angularCompilationPlugin', () => {
  let tempRoot: string;
  let angularCompilationPlugin: typeof import('../../index.js').angularCompilationPlugin;

  function getCompilerPlugin(
    options: Parameters<typeof angularCompilationPlugin>[0],
  ) {
    return angularCompilationPlugin(options).find(
      (plugin) =>
        plugin.name === '@analogjs/vite-plugin-angular-compilation-api',
    )!;
  }

  async function configure(
    plugin: ReturnType<typeof getCompilerPlugin>,
    logger?: { warn: (msg: string) => void },
  ) {
    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      root: tempRoot,
      cacheDir: join(tempRoot, '.vite'),
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [],
      logger,
    });
  }

  beforeEach(async () => {
    process.env['NODE_ENV'] = 'development';
    delete process.env['VITEST'];
    vi.resetModules();
    createAngularCompilationMock.mockReset();
    preprocessCSSMock.mockReset();

    tempRoot = mkdtempSync(join(tmpdir(), 'analog-compilation-api-'));
    writeFileSync(
      join(tempRoot, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          module: 'esnext',
          moduleResolution: 'bundler',
          target: 'es2022',
        },
      }),
    );

    cachedViteActual ??= await vi.importActual<typeof import('vite')>('vite');
    cachedDevkitActual ??=
      await vi.importActual<typeof import('../utils/devkit.js')>(
        '../utils/devkit.js',
      );

    vi.doMock('vite', () => ({
      ...cachedViteActual,
      preprocessCSS: preprocessCSSMock,
    }));

    vi.doMock('../utils/devkit.js', () => ({
      ...cachedDevkitActual,
      angularFullVersion: 200100,
      createAngularCompilation: createAngularCompilationMock,
    }));
    ({ angularCompilationPlugin } = await import('../../index.js'));
  });

  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
    if (originalVitestEnv !== undefined) {
      process.env['VITEST'] = originalVitestEnv;
    }
    vi.doUnmock('vite');
    vi.doUnmock('../utils/devkit.js');
    vi.restoreAllMocks();
    if (tempRoot) {
      try {
        rmSync(tempRoot, { recursive: true, force: true });
      } catch {
        // cleanup best effort
      }
    }
  });

  it('creates a plugin with the correct name and enforce', async () => {
    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    expect(plugin.name).toBe('@analogjs/vite-plugin-angular-compilation-api');
    expect(plugin.enforce).toBe('pre');
  });

  it('has required Vite plugin hooks', async () => {
    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    expect(plugin.config).toBeTypeOf('function');
    expect(plugin.configResolved).toBeTypeOf('function');
    expect(plugin.configureServer).toBeTypeOf('function');
    expect(plugin.buildStart).toBeTypeOf('function');
    expect(plugin.handleHotUpdate).toBeTypeOf('function');
    expect(plugin.resolveId).toBeDefined();
    expect(plugin.load).toBeDefined();
    expect(plugin.transform).toBeDefined();
    expect(plugin.closeBundle).toBeTypeOf('function');
  });

  it('config hook disables esbuild/oxc', async () => {
    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    const result = await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );

    expect(result.esbuild).toBeUndefined();
    expect(result.oxc).toBeUndefined();
  });

  it('initializes compilation on buildStart', async () => {
    const initializeMock = vi.fn().mockResolvedValue({
      externalStylesheets: new Map(),
      templateUpdates: new Map(),
    });
    const diagnoseFilesMock = vi
      .fn()
      .mockResolvedValue({ errors: [], warnings: [] });
    const emitAffectedFilesMock = vi.fn().mockResolvedValue([]);

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: diagnoseFilesMock,
      emitAffectedFiles: emitAffectedFilesMock,
    });

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: false,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      cacheDir: join(tempRoot, '.vite'),
      root: tempRoot,
      mode: 'development',
      build: {},
      server: {},
      plugins: [],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    expect(createAngularCompilationMock).toHaveBeenCalledOnce();
    expect(initializeMock).toHaveBeenCalledOnce();
    const hostOptions = initializeMock.mock.calls[0][1];
    expect(hostOptions.processWebWorker('./worker.ts')).toBe('./worker.ts');
    expect(emitAffectedFilesMock).toHaveBeenCalledOnce();
  });

  it('reads external stylesheets when the compilation API passes empty data', async () => {
    const initializeMock = vi.fn().mockResolvedValue({
      externalStylesheets: new Map(),
      templateUpdates: new Map(),
    });
    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
    });
    preprocessCSSMock.mockImplementation(async (code: string) => ({ code }));

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: false,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });
    await configure(plugin);
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const { transformStylesheet } = initializeMock.mock.calls[0][1];
    const componentPath = join(tempRoot, 'app.component.ts');
    const stylePath = join(tempRoot, 'app.component.css');
    writeFileSync(stylePath, 'h1 { color: red; }');

    // @angular/build >= 22.2.4 passes '' for external stylesheets.
    await expect(
      transformStylesheet('', componentPath, stylePath, 0, 'AppComponent'),
    ).resolves.toContain('color: red');
    await expect(
      transformStylesheet(
        'h1 { color: blue; }',
        componentPath,
        null,
        0,
        'AppComponent',
      ),
    ).resolves.toContain('color: blue');
  });

  it('warns when a stylesheet cannot be processed', async () => {
    const initializeMock = vi.fn().mockResolvedValue({
      externalStylesheets: new Map(),
      templateUpdates: new Map(),
    });
    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
    });
    preprocessCSSMock.mockRejectedValue(new Error('Unknown utility'));
    const logger = { warn: vi.fn() };

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: false,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });
    await configure(plugin, logger);
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const { transformStylesheet } = initializeMock.mock.calls[0][1];
    const stylePath = join(tempRoot, 'app.component.css');
    await transformStylesheet(
      '.a { @apply bogus; }',
      join(tempRoot, 'app.component.ts'),
      stylePath,
      0,
      'AppComponent',
    );

    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringMatching(/app\.component\.css.*Unknown utility/s),
      expect.anything(),
    );
  });

  it('hands the stylesheet registry to analog.setup configurators', async () => {
    const configure = vi.fn();
    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: false,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await (plugin.configResolved as any)({
      cacheDir: join(tempRoot, '.vite'),
      root: tempRoot,
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [
        {
          name: 'vite-plugin-xyz',
          analog: {
            setup(ctx: any) {
              ctx.configureStylesheetRegistry(configure);
            },
          },
        },
      ],
    });

    expect(configure).toHaveBeenCalledWith(
      expect.objectContaining({
        getRequestIdsForSource: expect.any(Function),
      }),
      { workspaceRoot: tempRoot },
    );
  });

  it('externalizes component styles when a Vite plugin requests it through analog.setup', async () => {
    const containingFile = join(tempRoot, 'src/demo.component.ts');
    const resourceFile = join(tempRoot, 'src/demo.component.css');
    let stylesheetId = '';

    const initializeMock = vi
      .fn()
      .mockImplementation(async (_tsconfig, host) => {
        stylesheetId = await host.transformStylesheet(
          '.demo { @apply sa:flex; }',
          containingFile,
          resourceFile,
          0,
          'DemoComponent',
        );

        return {
          externalStylesheets: new Map(),
          templateUpdates: new Map(),
        };
      });

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
    });

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: false,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      cacheDir: join(tempRoot, '.vite'),
      root: tempRoot,
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [
        {
          name: 'vite-plugin-xyz',
          analog: {
            setup(ctx: any) {
              ctx.externalizeComponentStyles();
            },
          },
        },
      ],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    expect(stylesheetId).toMatch(/^[a-f0-9]+\.css$/);
    expect(preprocessCSSMock).not.toHaveBeenCalled();
    const resolveId =
      typeof plugin.resolveId === 'function'
        ? plugin.resolveId
        : (plugin.resolveId as any).handler;
    const load =
      typeof plugin.load === 'function'
        ? plugin.load
        : (plugin.load as any).handler;
    expect(resolveId(`/${stylesheetId}?ngcomp=ng-c1&e=0`)).toBe(
      `${resourceFile}?ngcomp=ng-c1&e=0`,
    );
    await expect(load(`${resourceFile}?ngcomp=ng-c1&e=0`)).resolves.toBe(
      '.demo { @apply sa:flex; }',
    );
  });

  it('maps templateUpdates to HMR metadata', async () => {
    const testFile = join(tempRoot, 'src/app.component.ts');
    const initializeMock = vi.fn().mockResolvedValue({
      externalStylesheets: new Map(),
      templateUpdates: new Map([
        [
          encodeURIComponent(`src/app.component.ts@AppComponent`),
          '/* hmr update code */',
        ],
      ]),
    });
    const emitAffectedFilesMock = vi.fn().mockResolvedValue([
      {
        filename: testFile,
        contents: 'compiled output',
      },
    ]);

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: emitAffectedFilesMock,
    });

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      cacheDir: join(tempRoot, '.vite'),
      root: tempRoot,
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    // The transform hook should return compiled output for the emitted file
    const transformHandler =
      typeof (plugin.transform as any) === 'function'
        ? (plugin.transform as any)
        : (plugin.transform as any).handler;

    const result = await transformHandler.call(
      { warn: vi.fn(), error: vi.fn() },
      `@Component({ template: '<div></div>' }) export class AppComponent {}`,
      testFile,
    );

    expect(result).toBeDefined();
    expect(result.code).toBe('compiled output');
  });

  it('maps templateUpdates relative to tsconfig rootDir when it differs from process.cwd()', async () => {
    const appDir = join(tempRoot, 'apps/my-app');
    const testFile = join(appDir, 'src/app.component.ts');
    mkdirSync(join(appDir, 'src'), { recursive: true });
    writeFileSync(
      join(tempRoot, 'tsconfig.base.json'),
      JSON.stringify({ compilerOptions: { rootDir: '.' } }),
    );
    writeFileSync(
      join(appDir, 'tsconfig.json'),
      JSON.stringify({
        extends: '../../tsconfig.base.json',
        compilerOptions: { target: 'ES2022', module: 'ES2022' },
        include: ['src/**/*.ts'],
      }),
    );

    const initializeMock = vi.fn().mockResolvedValue({
      externalStylesheets: new Map(),
      templateUpdates: new Map([
        [
          encodeURIComponent('apps/my-app/src/app.component.ts@AppComponent'),
          '/* rootDir hmr update */',
        ],
      ]),
    });
    const emitAffectedFilesMock = vi.fn().mockResolvedValue([
      {
        filename: testFile,
        contents: 'compiled output',
      },
    ]);

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: emitAffectedFilesMock,
    });

    const plugins = angularCompilationPlugin({
      tsconfig: () => join(appDir, 'tsconfig.json'),
      workspaceRoot: appDir,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });
    const plugin = plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular-compilation-api',
    )!;
    const liveReload = plugins.find(
      (p) => p.name === 'analogjs-live-reload-plugin',
    )!;

    await (plugin.config as any)(
      { root: appDir, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      cacheDir: join(appDir, '.vite'),
      root: appDir,
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const load =
      typeof liveReload.load === 'function'
        ? liveReload.load
        : (liveReload.load as any).handler;
    const request =
      '\0file:///@ng/component?c=' +
      encodeURIComponent('apps/my-app/src/app.component.ts@AppComponent');
    expect(load(request, { ssr: true })).toBe('/* rootDir hmr update */');
  });

  it('serves emitted output for TypeScript files without Angular decorators', async () => {
    const configFile = join(tempRoot, 'src/app.config.ts');
    createAngularCompilationMock.mockResolvedValue({
      initialize: vi.fn().mockResolvedValue({
        externalStylesheets: new Map(),
        templateUpdates: new Map(),
      }),
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([
          { filename: configFile, contents: 'export const appConfig = {};' },
        ]),
    });

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      cacheDir: join(tempRoot, '.vite'),
      root: tempRoot,
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const warn = vi.fn();
    const result = await (plugin.transform as any).handler.call(
      { warn, error: vi.fn() },
      `import type { ApplicationConfig } from '@angular/core';\nexport const appConfig: ApplicationConfig = {};`,
      configFile,
    );

    expect(result.code).toBe('export const appConfig = {};');
    expect(warn).not.toHaveBeenCalled();
  });
  it('exports a complete plugin set with one compiler and one HMR middleware', () => {
    const plugins = angularCompilationPlugin();
    const names = plugins.map((plugin) => plugin.name);
    expect(
      names.filter(
        (name) => name === '@analogjs/vite-plugin-angular-compilation-api',
      ),
    ).toHaveLength(1);
    expect(
      names.filter((name) => name === 'analogjs-live-reload-plugin'),
    ).toHaveLength(1);
    expect(names).not.toContain('@analogjs/vite-plugin-angular');
    expect(
      angularCompilationPlugin({ liveReload: false }).map(
        (plugin) => plugin.name,
      ),
    ).not.toContain('analogjs-live-reload-plugin');
  });

  it.each([
    [200000, createAngularCompilationMock],
    [200100, undefined],
  ])(
    'rejects an unsupported Compilation API (%s)',
    async (version, createCompilation) => {
      vi.resetModules();
      vi.doMock('../utils/devkit.js', () => ({
        ...cachedDevkitActual,
        angularFullVersion: version,
        createAngularCompilation: createCompilation,
      }));
      const { angularCompilationPlugin: unsupportedPlugin } =
        await import('../../index.js');
      expect(() => unsupportedPlugin()).toThrow(
        'requires Angular v20.1 or later',
      );
    },
  );

  it('shares HMR output with its middleware and keeps instances isolated', async () => {
    const filename = join(tempRoot, 'app.component.ts');
    const hmrCode = 'export const update = true;';
    createAngularCompilationMock.mockResolvedValue({
      initialize: vi.fn().mockResolvedValue({
        templateUpdates: new Map([
          [encodeURIComponent(filename) + '@AppComponent', hmrCode],
        ]),
      }),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename, contents: 'compiled' }]),
      close: vi.fn(),
    });
    const options = { tsconfig: join(tempRoot, 'tsconfig.json'), jit: false };
    const first = angularCompilationPlugin(options);
    const second = angularCompilationPlugin(options);
    const compiler = first.find(
      (plugin) =>
        plugin.name === '@analogjs/vite-plugin-angular-compilation-api',
    )!;
    await configure(compiler);
    await (compiler.buildStart as any)();
    const request =
      'file:///@ng/component?c=' +
      encodeURIComponent(filename + '@AppComponent');
    const firstMiddleware = first.find(
      (plugin) => plugin.name === 'analogjs-live-reload-plugin',
    )!;
    const secondMiddleware = second.find(
      (plugin) => plugin.name === 'analogjs-live-reload-plugin',
    )!;
    const firstLoad =
      typeof firstMiddleware.load === 'function'
        ? firstMiddleware.load
        : (firstMiddleware.load as any).handler;
    const secondLoad =
      typeof secondMiddleware.load === 'function'
        ? secondMiddleware.load
        : (secondMiddleware.load as any).handler;
    expect(firstLoad('\0' + request, { ssr: true })).toBe(hmrCode);
    expect(secondLoad('\0' + request, { ssr: true })).toBe('');
    await (compiler.closeBundle as any)();
    expect(firstLoad('\0' + request, { ssr: true })).toBe('');
  });

  it('serves separate HMR updates for multiple components declared in the same file', async () => {
    const filename = join(tempRoot, 'columns.ts');
    const dateUpdate = 'export default function DateColumn_UpdateMetadata() {}';
    const resizableUpdate =
      'export default function ResizableDateColumn_UpdateMetadata() {}';
    createAngularCompilationMock.mockResolvedValue({
      initialize: vi.fn().mockResolvedValue({
        templateUpdates: new Map([
          [encodeURIComponent(`${filename}@DateColumn`), dateUpdate],
          [
            encodeURIComponent(`${filename}@ResizableDateColumn`),
            resizableUpdate,
          ],
        ]),
      }),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename, contents: 'compiled' }]),
      close: vi.fn(),
    });
    const plugins = angularCompilationPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
    });
    const compiler = plugins.find(
      (plugin) =>
        plugin.name === '@analogjs/vite-plugin-angular-compilation-api',
    )!;
    const middleware = plugins.find(
      (plugin) => plugin.name === 'analogjs-live-reload-plugin',
    )!;
    await configure(compiler);
    await (compiler.buildStart as any)();

    const dateReq =
      '\0file:///@ng/component?c=' +
      encodeURIComponent(`${filename}@DateColumn`);
    const resizableReq =
      '\0file:///@ng/component?c=' +
      encodeURIComponent(`${filename}@ResizableDateColumn`);
    const unknownReq =
      '\0file:///@ng/component?c=' +
      encodeURIComponent(`${filename}@OtherComponent`);

    const middlewareLoad =
      typeof middleware.load === 'function'
        ? middleware.load
        : (middleware.load as any).handler;
    expect(middlewareLoad(dateReq, { ssr: true })).toBe(dateUpdate);
    expect(middlewareLoad(resizableReq, { ssr: true })).toBe(resizableUpdate);
    expect(middlewareLoad(unknownReq, { ssr: true })).toBe('');
    await (compiler.closeBundle as any)();
  });

  it('waits for initial compilation, preserves raw imports, and awaits cleanup', async () => {
    const filename = join(tempRoot, 'app.ts');
    let finishInitialize!: () => void;
    const initialize = vi.fn(
      () =>
        new Promise<object>((resolve) => {
          finishInitialize = () => resolve({});
        }),
    );
    let finishClose!: () => void;
    const close = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishClose = resolve;
        }),
    );
    createAngularCompilationMock.mockResolvedValue({
      initialize,
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename, contents: 'compiled' }]),
      close,
    });
    const compiler = getCompilerPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
    });
    await configure(compiler);
    const building = (compiler.buildStart as any)();
    await vi.waitFor(() => expect(initialize).toHaveBeenCalledOnce());
    const transform = (compiler.transform as any).handler;
    const context = { warn: vi.fn(), error: vi.fn() };
    await expect(
      transform.call(context, 'export default "source";', filename + '?raw'),
    ).resolves.toBeUndefined();
    let transformed = false;
    const transforming = transform
      .call(context, 'source', filename + '?component')
      .then((result: any) => {
        transformed = true;
        return result;
      });
    await Promise.resolve();
    expect(transformed).toBe(false);
    finishInitialize();
    await building;
    await expect(transforming).resolves.toEqual({
      code: 'compiled',
      map: null,
    });
    let closed = false;
    const closing = (compiler.closeBundle as any)().then(() => {
      closed = true;
    });
    await vi.waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(closed).toBe(false);
    finishClose();
    await closing;
    expect(closed).toBe(true);
  });

  it('skips non-program files calling encodeURIComponent without false decorator warnings', async () => {
    const strayFile = join(tempRoot, 'stray-url.ts');
    createAngularCompilationMock.mockResolvedValue({
      initialize: vi.fn().mockResolvedValue({}),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
    });

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      cacheDir: join(tempRoot, '.vite'),
      root: tempRoot,
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const warn = vi.fn();
    await expect(
      (plugin.transform as any).handler.call(
        { warn, error: vi.fn() },
        'export const q = encodeURIComponent("a");',
        strayFile,
      ),
    ).resolves.toBeUndefined();
    expect(warn).not.toHaveBeenCalled();

    const strayComponent = join(tempRoot, 'stray.component.ts');
    await expect(
      (plugin.transform as any).handler.call(
        { warn, error: vi.fn() },
        '@Component({ template: "" }) export class StrayComponent {}',
        strayComponent,
      ),
    ).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('contains Angular decorators'),
    );
  });

  it('strips TypeScript for non-program files only in the nitro environment and preserves Angular decorator warnings', async () => {
    const routeFile = join(tempRoot, 'src/server/routes/api/v1/hello.ts');
    createAngularCompilationMock.mockResolvedValue({
      initialize: vi.fn().mockResolvedValue({}),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
    });

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      inlineStylesExtension: 'css',
      jit: false,
      liveReload: true,
      disableTypeChecking: true,
      supportedBrowsers: ['safari 15'],
      fileReplacements: [],
      include: [],
    });

    await configure(plugin);
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const source = [
      `import { defineEventHandler } from 'nitro/h3';`,
      `import type { ImportantType } from './important';`,
      `import importantFunction from './important';`,
      `export default defineEventHandler((): ImportantType => importantFunction());`,
    ].join('\n');

    const warn = vi.fn();
    const nitroResult = await (plugin.transform as any).handler.call(
      { warn, error: vi.fn(), environment: { name: 'nitro' } },
      source,
      routeFile,
    );

    expect(nitroResult).toBeDefined();
    expect(nitroResult.code).not.toContain('import type');
    expect(nitroResult.code).not.toContain('ImportantType');
    expect(nitroResult.code).toContain('defineEventHandler');
    expect(nitroResult.code).toContain('importantFunction');
    expect(parseSync('hello.js', nitroResult.code).errors).toEqual([]);
    expect(nitroResult.map).toBeDefined();
    expect(warn).not.toHaveBeenCalled();

    for (const envName of ['client', 'ssr', undefined] as const) {
      await expect(
        (plugin.transform as any).handler.call(
          {
            warn,
            error: vi.fn(),
            ...(envName ? { environment: { name: envName } } : {}),
          },
          source,
          routeFile,
        ),
      ).resolves.toBeUndefined();
    }
    expect(warn).not.toHaveBeenCalled();

    const strayComponent = join(tempRoot, 'stray.component.ts');
    await expect(
      (plugin.transform as any).handler.call(
        { warn, error: vi.fn(), environment: { name: 'nitro' } },
        '@Component({ template: "" }) export class StrayComponent {}',
        strayComponent,
      ),
    ).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('contains Angular decorators'),
    );
  });

  it('awaits compilation and broadcasts component updates when an external .html template changes', async () => {
    const componentFile = join(tempRoot, 'app.component.ts');
    const templateFile = join(tempRoot, 'custom-view.html');
    const hmrCode = 'export default function AppComponent_UpdateMetadata() {}';
    const updateMock = vi.fn().mockResolvedValue(undefined);
    const initializeMock = vi
      .fn()
      .mockResolvedValueOnce({ templateUpdates: new Map() })
      .mockResolvedValueOnce({
        templateUpdates: new Map([
          [encodeURIComponent(`${componentFile}@AppComponent`), hmrCode],
        ]),
      });

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: updateMock,
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
      close: vi.fn(),
    });

    const plugins = angularCompilationPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
      liveReload: true,
    });
    const compiler = plugins.find(
      (plugin) =>
        plugin.name === '@analogjs/vite-plugin-angular-compilation-api',
    )!;
    const middleware = plugins.find(
      (plugin) => plugin.name === 'analogjs-live-reload-plugin',
    )!;
    await configure(compiler);
    await (compiler.buildStart as any)();

    const invalidateModule = vi.fn();
    const send = vi.fn();
    const ownerMod = { id: componentFile };
    const hmrModules = await (compiler.handleHotUpdate as any)({
      file: templateFile,
      modules: [],
      server: {
        moduleGraph: {
          getModulesByFile: () => new Set([ownerMod]),
          invalidateModule,
          invalidateAll: vi.fn(),
        },
        ws: { send },
      },
    });

    expect(updateMock).toHaveBeenCalledWith(
      new Set([cachedViteActual.normalizePath(templateFile)]),
    );
    expect(send).toHaveBeenCalledWith(
      'angular:component-update',
      expect.objectContaining({
        id: expect.stringContaining('AppComponent'),
      }),
    );
    expect(hmrModules).toHaveLength(1);
    expect(hmrModules[0]).toMatchObject({
      id: componentFile,
      isSelfAccepting: true,
    });
    const middlewareLoad =
      typeof middleware.load === 'function'
        ? middleware.load
        : (middleware.load as any).handler;
    expect(
      middlewareLoad(
        '\0file:///@ng/component?c=' +
          encodeURIComponent(`${componentFile}@AppComponent`),
        { ssr: true },
      ),
    ).toBe(hmrCode);

    // Unrelated HTML file (no template updates and no affected Angular files)
    // should be returned untouched to Vite without a global full-reload.
    send.mockClear();
    initializeMock.mockResolvedValueOnce({ templateUpdates: new Map() });
    const unrelatedHtml = join(tempRoot, 'admin.html');
    const unrelatedMod = { id: unrelatedHtml };
    const unrelatedResult = await (compiler.handleHotUpdate as any)({
      file: unrelatedHtml,
      modules: [unrelatedMod],
      server: {
        moduleGraph: {
          getModulesByFile: () => undefined,
          invalidateModule,
          invalidateAll: vi.fn(),
        },
        ws: { send },
      },
    });
    expect(unrelatedResult).toEqual([unrelatedMod]);
    expect(send).not.toHaveBeenCalled();

    await (compiler.closeBundle as any)();
  });

  it('keeps component styles inline under live reload when externalizeStyles is false', async () => {
    const initializeMock = vi.fn().mockResolvedValue({
      externalStylesheets: new Map(),
      templateUpdates: new Map(),
    });
    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn(),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
    });
    preprocessCSSMock.mockImplementation(async (code: string) => ({ code }));

    const plugin = getCompilerPlugin({
      tsconfig: () => join(tempRoot, 'tsconfig.json'),
      workspaceRoot: tempRoot,
      jit: false,
      liveReload: true,
      externalizeStyles: false,
    });
    await (plugin.config as any)(
      { root: tempRoot, mode: 'development' },
      { command: 'serve', mode: 'development' },
    );
    await (plugin.configResolved as any)({
      root: tempRoot,
      cacheDir: join(tempRoot, '.vite'),
      mode: 'development',
      build: {},
      server: { hmr: true },
      plugins: [
        {
          name: 'vite-plugin-xyz',
          analog: {
            setup(ctx: any) {
              ctx.externalizeComponentStyles();
            },
          },
        },
      ],
    });
    await (plugin.buildStart as any).call({
      addWatchFile: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
    });

    const { transformStylesheet } = initializeMock.mock.calls[0][1];
    await expect(
      transformStylesheet(
        '.demo { color: red; }',
        join(tempRoot, 'src/demo.component.ts'),
        join(tempRoot, 'src/demo.component.css'),
        0,
        'DemoComponent',
      ),
    ).resolves.toBe('.demo { color: red; }');
    expect(preprocessCSSMock).toHaveBeenCalledOnce();
  });

  it('broadcasts component updates for stylesheet edits when externalizeStyles is false', async () => {
    const componentFile = join(tempRoot, 'app.component.ts');
    const styleFile = join(tempRoot, 'app.component.css');
    const hmrCode = 'export default function AppComponent_UpdateMetadata() {}';
    const updateMock = vi.fn().mockResolvedValue(undefined);
    preprocessCSSMock.mockImplementation(async (code: string) => ({ code }));
    const initializeMock = vi
      .fn()
      .mockImplementationOnce(async (_tsconfig, host) => {
        await host.transformStylesheet(
          'h1 { color: red; }',
          componentFile,
          styleFile,
          0,
          'AppComponent',
        );
        return { templateUpdates: new Map() };
      })
      .mockResolvedValueOnce({
        templateUpdates: new Map([
          [encodeURIComponent(`${componentFile}@AppComponent`), hmrCode],
        ]),
      });

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: updateMock,
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename: componentFile, contents: '' }]),
      close: vi.fn(),
    });

    const compiler = getCompilerPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
      liveReload: true,
      externalizeStyles: false,
    });
    await configure(compiler);
    await (compiler.buildStart as any)();

    const send = vi.fn();
    const ownerMod = { id: componentFile };
    const hotUpdate = (file: string, modules: unknown[] = []) =>
      (compiler.handleHotUpdate as any)({
        file,
        modules,
        server: {
          moduleGraph: {
            getModulesByFile: (owner: string) =>
              owner === componentFile ? new Set([ownerMod]) : undefined,
            invalidateModule: vi.fn(),
            invalidateAll: vi.fn(),
          },
          ws: { send },
        },
      });

    const hmrModules = await hotUpdate(styleFile);
    expect(updateMock).toHaveBeenCalledWith(
      new Set([cachedViteActual.normalizePath(styleFile)]),
    );
    expect(send).toHaveBeenCalledWith(
      'angular:component-update',
      expect.objectContaining({
        id: expect.stringContaining('AppComponent'),
      }),
    );
    expect(hmrModules).toEqual([
      expect.objectContaining({ id: componentFile, isSelfAccepting: true }),
    ]);

    // Without a component update the edit falls back to a full reload.
    send.mockClear();
    initializeMock.mockResolvedValueOnce({ templateUpdates: new Map() });
    await expect(hotUpdate(styleFile)).resolves.toEqual([]);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'full-reload' }),
    );

    // A stylesheet Angular never inlined (global styles) is left to Vite.
    send.mockClear();
    updateMock.mockClear();
    const globalStyleMod = { id: join(tempRoot, 'styles.css') };
    await expect(
      hotUpdate(globalStyleMod.id, [globalStyleMod]),
    ).resolves.toEqual([globalStyleMod]);
    expect(updateMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();

    await (compiler.closeBundle as any)();
  });

  // Each entry of `compiles` is what one compilation reports: the stylesheets
  // passed to transformStylesheet, and the component resource dependencies.
  async function hotUpdateAfterCompiles(
    compiles: {
      transformed: [component: string, stylesheet: string][];
      dependencies?: [component: string, resources: string[]][];
    }[],
  ) {
    const updateMock = vi.fn().mockResolvedValue(undefined);
    preprocessCSSMock.mockImplementation(async (code: string) => ({ code }));
    const initializeMock = vi
      .fn()
      .mockResolvedValue({ templateUpdates: new Map() });
    for (const { transformed, dependencies } of compiles) {
      initializeMock.mockImplementationOnce(async (_tsconfig, host) => {
        for (const [component, stylesheet] of transformed) {
          await host.transformStylesheet(
            'h1 { color: red; }',
            component,
            stylesheet,
            0,
            'AppComponent',
          );
        }
        return {
          templateUpdates: new Map(),
          componentResourcesDependencies: dependencies && new Map(dependencies),
        };
      });
    }

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: updateMock,
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi.fn().mockResolvedValue([]),
      close: vi.fn(),
    });

    const compiler = getCompilerPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
      liveReload: true,
      externalizeStyles: false,
    });
    await configure(compiler);
    await (compiler.buildStart as any)();

    const send = vi.fn();
    const hotUpdate = (file: string, modules: unknown[] = []) =>
      (compiler.handleHotUpdate as any)({
        file,
        modules,
        server: {
          moduleGraph: {
            getModulesByFile: () => undefined,
            invalidateModule: vi.fn(),
            invalidateAll: vi.fn(),
          },
          ws: { send },
        },
      });
    return { compiler, hotUpdate, send, updateMock };
  }

  it('leaves a stylesheet to Vite once its component drops it when externalizeStyles is false', async () => {
    const componentFile = join(tempRoot, 'app.component.ts');
    const styleFile = join(tempRoot, 'app.component.css');
    const { compiler, hotUpdate, send, updateMock } =
      await hotUpdateAfterCompiles([
        {
          transformed: [[componentFile, styleFile]],
          dependencies: [[componentFile, [styleFile]]],
        },
        // The component no longer lists the stylesheet in styleUrls.
        { transformed: [], dependencies: [[componentFile, []]] },
      ]);

    await hotUpdate(componentFile, [{ id: componentFile }]);
    updateMock.mockClear();
    send.mockClear();

    const styleMod = { id: styleFile };
    await expect(hotUpdate(styleFile, [styleMod])).resolves.toEqual([styleMod]);
    expect(updateMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();

    await (compiler.closeBundle as any)();
  });

  it('keeps compiling a shared stylesheet inline while another component still uses it', async () => {
    const first = join(tempRoot, 'first.component.ts');
    const second = join(tempRoot, 'second.component.ts');
    const styleFile = join(tempRoot, 'shared.css');
    // Angular transforms a shared stylesheet once, for the first component.
    const { compiler, hotUpdate, updateMock } = await hotUpdateAfterCompiles([
      {
        transformed: [[first, styleFile]],
        dependencies: [
          [first, [styleFile]],
          [second, [styleFile]],
        ],
      },
      {
        transformed: [],
        dependencies: [
          [first, []],
          [second, [styleFile]],
        ],
      },
    ]);

    await hotUpdate(first, [{ id: first }]);
    updateMock.mockClear();

    await hotUpdate(styleFile, [{ id: styleFile }]);
    expect(updateMock).toHaveBeenCalledWith(
      new Set([cachedViteActual.normalizePath(styleFile)]),
    );

    await (compiler.closeBundle as any)();
  });

  it('keeps compiling a stylesheet inline when the compilation reports no resource dependencies', async () => {
    const componentFile = join(tempRoot, 'app.component.ts');
    const styleFile = join(tempRoot, 'app.component.css');
    const { compiler, hotUpdate, updateMock } = await hotUpdateAfterCompiles([
      { transformed: [[componentFile, styleFile]] },
      { transformed: [] },
    ]);

    await hotUpdate(componentFile, [{ id: componentFile }]);
    updateMock.mockClear();

    await hotUpdate(styleFile, [{ id: styleFile }]);
    expect(updateMock).toHaveBeenCalledWith(
      new Set([cachedViteActual.normalizePath(styleFile)]),
    );

    await (compiler.closeBundle as any)();
  });

  it('recompiles and triggers full-reload for inlined stylesheet edits when liveReload is false', async () => {
    const componentFile = join(tempRoot, 'app.component.ts');
    const styleFile = join(tempRoot, 'app.component.css');
    const updateMock = vi.fn().mockResolvedValue(undefined);
    preprocessCSSMock.mockImplementation(async (code: string) => ({ code }));
    const initializeMock = vi
      .fn()
      .mockImplementationOnce(async (_tsconfig, host) => {
        await host.transformStylesheet(
          'h1 { color: red; }',
          componentFile,
          styleFile,
          0,
          'AppComponent',
        );
        return {
          templateUpdates: new Map(),
          componentResourcesDependencies: new Map([
            [componentFile, [styleFile]],
          ]),
        };
      })
      .mockResolvedValue({
        templateUpdates: new Map(),
        componentResourcesDependencies: new Map([[componentFile, [styleFile]]]),
      });

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: updateMock,
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename: componentFile, contents: '' }]),
      close: vi.fn(),
    });

    const compiler = getCompilerPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
      liveReload: false,
      externalizeStyles: false,
    });
    await configure(compiler);
    await (compiler.buildStart as any)();

    const send = vi.fn();
    const invalidateModule = vi.fn();
    const ownerMod = { id: componentFile };
    const hotUpdate = (file: string, modules: unknown[] = []) =>
      (compiler.handleHotUpdate as any)({
        file,
        modules,
        server: {
          moduleGraph: {
            getModulesByFile: (owner: string) =>
              owner === componentFile ? new Set([ownerMod]) : undefined,
            invalidateModule,
            invalidateAll: vi.fn(),
          },
          ws: { send },
        },
      });

    await expect(hotUpdate(styleFile)).resolves.toEqual([]);
    expect(updateMock).toHaveBeenCalledWith(
      new Set([cachedViteActual.normalizePath(styleFile)]),
    );
    expect(invalidateModule).toHaveBeenCalledWith(ownerMod);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'full-reload' }),
    );

    send.mockClear();
    updateMock.mockClear();
    const globalStyleMod = { id: join(tempRoot, 'styles.css') };
    await expect(
      hotUpdate(globalStyleMod.id, [globalStyleMod]),
    ).resolves.toEqual([globalStyleMod]);
    expect(updateMock).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();

    // Uppercase .HTML / .HTM templates still recompile even though excluded from inlinedStylesheets.
    for (const ext of ['HTML', 'HTM']) {
      send.mockClear();
      updateMock.mockClear();
      const upperTemplate = join(tempRoot, `app.component.${ext}`);
      await expect(hotUpdate(upperTemplate)).resolves.toEqual([]);
      expect(updateMock).toHaveBeenCalledWith(
        new Set([cachedViteActual.normalizePath(upperTemplate)]),
      );
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'full-reload' }),
      );
    }

    await (compiler.closeBundle as any)();
  });

  it('invalidates cached inline stylesheet modules when a component updates via HMR', async () => {
    const componentFile = cachedViteActual.normalizePath(
      join(tempRoot, 'app.component.ts'),
    );
    const updateMock = vi.fn().mockResolvedValue(undefined);
    const initializeMock = vi
      .fn()
      .mockImplementationOnce(async (_tsconfig, host) => {
        await host.transformStylesheet(
          'h1 { color: red; }',
          componentFile,
          null,
          0,
          'AppComponent',
        );
        return { externalStylesheets: new Map(), templateUpdates: new Map() };
      })
      .mockImplementationOnce(async (_tsconfig, host) => {
        await host.transformStylesheet(
          'h1 { color: blue; }',
          componentFile,
          null,
          0,
          'AppComponent',
        );
        return {
          externalStylesheets: new Map(),
          templateUpdates: new Map([
            [
              `${componentFile}@AppComponent`,
              'export default function AppComponent_UpdateMetadata() {}',
            ],
          ]),
        };
      });

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: updateMock,
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename: componentFile, contents: '' }]),
      close: vi.fn(),
    });

    const compiler = getCompilerPlugin({
      tsconfig: join(tempRoot, 'tsconfig.json'),
      jit: false,
      liveReload: true,
    });
    await configure(compiler);
    await (compiler.buildStart as any)();

    const inlineStyleModule = {
      id: `${componentFile}.AppComponent-0.css?direct&ngcomp=ng-c1&e=0`,
      file: `${componentFile}.AppComponent-0.css`,
    };
    const invalidateModule = vi.fn();
    const send = vi.fn();

    try {
      await (compiler.handleHotUpdate as any)({
        file: componentFile,
        modules: [{ id: componentFile }],
        server: {
          moduleGraph: {
            getModulesByFile: (file: string) =>
              file === inlineStyleModule.file
                ? new Set([inlineStyleModule])
                : undefined,
            invalidateModule,
            invalidateAll: vi.fn(),
          },
          ws: { send },
        },
      });

      expect(invalidateModule).toHaveBeenCalledWith(inlineStyleModule);
      expect(send).toHaveBeenCalledWith(
        'angular:component-update',
        expect.anything(),
      );
    } finally {
      await (compiler.closeBundle as any)();
    }
  });

  it('invalidates cached inline stylesheet modules when the changed component path goes through a symlink', async () => {
    const realRoot = cachedViteActual.normalizePath(realpathSync(tempRoot));
    const componentFile = cachedViteActual.normalizePath(
      join(realRoot, 'app.component.ts'),
    );
    writeFileSync(componentFile, 'export class AppComponent {}', 'utf-8');

    const linkDir = `${realRoot}-link`;
    rmSync(linkDir, { recursive: true, force: true });
    symlinkSync(realRoot, linkDir, 'junction');
    const linkedComponentFile = cachedViteActual.normalizePath(
      join(linkDir, 'app.component.ts'),
    );

    const initializeMock = vi
      .fn()
      .mockImplementation(async (_tsconfig, host) => {
        await host.transformStylesheet(
          'h1 { color: red; }',
          componentFile,
          null,
          0,
          'AppComponent',
        );
        return { externalStylesheets: new Map(), templateUpdates: new Map() };
      });

    createAngularCompilationMock.mockResolvedValue({
      initialize: initializeMock,
      update: vi.fn().mockResolvedValue(undefined),
      diagnoseFiles: vi.fn().mockResolvedValue({ errors: [], warnings: [] }),
      emitAffectedFiles: vi
        .fn()
        .mockResolvedValue([{ filename: componentFile, contents: '' }]),
      close: vi.fn(),
    });

    const compiler = getCompilerPlugin({
      tsconfig: join(realRoot, 'tsconfig.json'),
      jit: false,
      liveReload: true,
    });
    await configure(compiler);
    await (compiler.buildStart as any)();

    const inlineStyleModule = {
      file: `${componentFile}.AppComponent-0.css`,
    };
    const invalidateModule = vi.fn();

    try {
      await (compiler.handleHotUpdate as any)({
        file: linkedComponentFile,
        modules: [],
        server: {
          moduleGraph: {
            getModulesByFile: (file: string) =>
              file === inlineStyleModule.file
                ? new Set([inlineStyleModule])
                : undefined,
            invalidateModule,
            invalidateAll: vi.fn(),
          },
          ws: { send: vi.fn() },
        },
      });

      expect(invalidateModule).toHaveBeenCalledWith(inlineStyleModule);
    } finally {
      await (compiler.closeBundle as any)();
      rmSync(linkDir, { recursive: true, force: true });
    }
  });
});
