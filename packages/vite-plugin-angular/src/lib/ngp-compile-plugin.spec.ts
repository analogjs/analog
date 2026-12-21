import { once } from 'node:events';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import {
  createServer,
  normalizePath,
  resolveConfig,
  type ViteDevServer,
} from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  TypeCheckerContext,
  TypeCheckerDiagnostic,
  TypeCheckerFactory,
} from '../index.js';
import { angular, type PluginOptions } from './angular-vite-plugin';
import { liveReloadPlugin } from './live-reload-plugin';
import { findNgpCompileApi, type NgpSourceFormat } from './ngp-compile-api';
import { ngpCompilePlugin } from './ngp-compile-plugin';

describe('compilation selection', () => {
  it.each<{ options: PluginOptions; name: string }>([
    { options: {}, name: '@analogjs/vite-plugin-angular' },
    { options: { fastCompile: false }, name: '@analogjs/vite-plugin-angular' },
    {
      options: { fastCompile: true },
      name: '@analogjs/vite-plugin-angular-fast-compile',
    },
    {
      options: { compilation: 'ngtsc', fastCompile: true },
      name: '@analogjs/vite-plugin-angular',
    },
    {
      options: { compilation: 'ngp', fastCompile: false },
      name: '@analogjs/vite-plugin-angular-ngp',
    },
    {
      options: { compilation: 'ngp', fastCompile: true },
      name: '@analogjs/vite-plugin-angular-ngp',
    },
  ])('selects $name for $options', ({ options, name }) => {
    const plugins = angular({ ...options, jit: false, liveReload: true });
    expect(
      plugins
        .map((plugin) => plugin.name)
        .filter((pluginName) =>
          [
            '@analogjs/vite-plugin-angular',
            '@analogjs/vite-plugin-angular-fast-compile',
            '@analogjs/vite-plugin-angular-ngp',
          ].includes(pluginName),
        ),
    ).toEqual([name]);
  });

  describe('in test mode', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.restoreAllMocks();
    });

    it('uses ngtsc and warns when jit is not set', () => {
      vi.stubEnv('VITEST', '1');
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const names = angular({ compilation: 'ngp', liveReload: true }).map(
        (plugin) => plugin.name,
      );

      expect(names).toContain('@analogjs/vite-plugin-angular');
      expect(names).not.toContain('@analogjs/vite-plugin-angular-ngp');
      expect(warn).toHaveBeenCalledOnce();
      expect(warn).toHaveBeenCalledWith(
        expect.stringMatching(
          /^\[@analogjs\/vite-plugin-angular\]: compilation: 'ngp'.*'ngtsc'.*jit: false/s,
        ),
      );
    });

    it('uses NGP without warning when jit: false is set', () => {
      vi.stubEnv('VITEST', '1');
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const names = angular({
        compilation: 'ngp',
        jit: false,
        liveReload: true,
      }).map((plugin) => plugin.name);

      expect(names).toContain('@analogjs/vite-plugin-angular-ngp');
      expect(warn).not.toHaveBeenCalled();
    });
  });

  it('preserves companion plugins without loading NGP', () => {
    const options = { jit: false, liveReload: true };
    const fastCompile = angular({ ...options, fastCompile: true }).map(
      (plugin) => plugin.name,
    );
    const ngp = angular({ ...options, compilation: 'ngp' }).map(
      (plugin) => plugin.name,
    );
    expect(ngp).toEqual(
      fastCompile.map((name) =>
        name === '@analogjs/vite-plugin-angular-fast-compile'
          ? '@analogjs/vite-plugin-angular-ngp'
          : name,
      ),
    );
  });

  it.each([{ jit: true }, { jit: false, fastCompileMode: 'partial' as const }])(
    'rejects unsupported NGP compilation options: %j',
    (options) => {
      expect(() => angular({ compilation: 'ngp', ...options })).toThrow(
        "requires jit: false and fastCompileMode: 'full'",
      );
    },
  );
});

describe('NGP type checker factories', () => {
  const source = 'export const value = 1;\n';
  let root: string;
  let extraRoot: string | undefined;
  let server: ViteDevServer;

  afterEach(async () => {
    vi.unstubAllEnvs();
    await server?.close();
    rmSync(root, { recursive: true, force: true });
    if (extraRoot) {
      rmSync(extraRoot, { recursive: true, force: true });
      extraRoot = undefined;
    }
  });

  /** The plugin reads Vitest's environment when it is created; a dev server has none. */
  function outsideVitest() {
    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'development');
  }

  function writeProject(
    files: Record<string, string> = { 'app.ts': source },
    symlinked = false,
  ) {
    if (symlinked) {
      extraRoot = realpathSync(mkdtempSync(resolve(tmpdir(), 'ngp-checker-')));
      const realRoot = resolve(extraRoot, 'real');
      mkdirSync(realRoot);
      root = normalizePath(resolve(extraRoot, 'link'));
      symlinkSync(
        realRoot,
        root,
        process.platform === 'win32' ? 'junction' : 'dir',
      );
    } else {
      root = realpathSync(mkdtempSync(resolve(tmpdir(), 'ngp-checker-')));
    }
    const tsconfig = resolve(root, 'tsconfig.json');
    writeFileSync(tsconfig, JSON.stringify({ files: Object.keys(files) }));
    for (const [file, text] of Object.entries(files)) {
      writeFileSync(resolve(root, file), text);
    }
    return tsconfig;
  }

  async function serve(
    typeChecker: TypeCheckerFactory,
    options: {
      files?: Record<string, string>;
      disableTypeChecking?: boolean;
      backgroundTypeChecking?: boolean;
      sourceFormat?: NgpSourceFormat;
      symlinked?: boolean;
      base?: string;
      hmr?: boolean;
    } = {},
  ) {
    const tsconfig = writeProject(options.files, options.symlinked);
    const plugins = angular({
      compilation: 'ngp',
      jit: false,
      tsconfig,
      disableTypeChecking: options.disableTypeChecking,
      backgroundTypeChecking: options.backgroundTypeChecking,
      typeChecker,
    });
    if (options.sourceFormat) {
      findNgpCompileApi(plugins)!.registerSourceFormat(options.sourceFormat);
    }
    server = await createServer({
      configFile: false,
      base: options.base,
      root,
      logLevel: 'silent',
      server: {
        middlewareMode: true,
        ws: false,
        watch: null,
        hmr: options.hmr,
      },
      optimizeDeps: { noDiscovery: true },
      plugins,
    });
    return tsconfig;
  }

  it('reports factory diagnostics and awaits cleanup in middleware mode', async () => {
    const closeDocument = vi.fn();
    const notifyFileChanged = vi.fn();
    const close = vi.fn(async () => {
      await new Promise<void>((done) => setImmediate(done));
    });
    const factory = vi.fn(async (_context: TypeCheckerContext) => ({
      updateDocument: vi.fn(),
      closeDocument,
      notifyFileChanged,
      async getDiagnostics() {
        return new Map([
          [
            resolve(root, 'app.ts'),
            [
              {
                line: 0,
                character: 1,
                code: 2322,
                message: 'Custom diagnostic',
              },
            ],
          ],
        ]);
      },
      close,
    }));

    const tsconfig = await serve(factory);
    await expect(server.transformRequest('/app.ts')).rejects.toThrow(
      `${normalizePath(resolve(root, 'app.ts'))}:1:2 - error TS2322: Custom diagnostic`,
    );
    expect(factory).toHaveBeenCalledExactlyOnceWith({ tsconfig });
    const app = resolve(root, 'app.ts');
    await server.environments.client.pluginContainer.watchChange(app, {
      event: 'update',
    });
    expect(closeDocument).toHaveBeenCalledExactlyOnceWith(app);
    expect(notifyFileChanged).toHaveBeenCalledExactlyOnceWith(app, 'update');
    expect(close).not.toHaveBeenCalled();
    await server.close();
    expect(close).toHaveResolvedTimes(1);
  });

  it('reports background type errors to the logger and overlay without failing the transform', async () => {
    outsideVitest();
    const checked = Promise.withResolvers<void>();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          checked.resolve();
          return new Map([
            [
              resolve(root, 'app.ts'),
              [{ line: 0, character: 1, code: 2322, message: 'Background' }],
            ],
          ]);
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );
    const logged = vi.spyOn(server.config.logger, 'error');
    const sent = vi.spyOn(server.ws, 'send');
    const message = `${normalizePath(resolve(root, 'app.ts'))}:1:2 - error TS2322: Background`;

    await expect(server.transformRequest('/app.ts')).resolves.toBeTruthy();
    await checked.promise;
    await vi.waitFor(() => expect(sent).toHaveBeenCalledTimes(1));

    expect(logged).toHaveBeenCalledExactlyOnceWith(message, {
      timestamp: true,
    });
    expect(sent).toHaveBeenCalledExactlyOnceWith({
      type: 'error',
      err: expect.objectContaining({
        message,
        id: normalizePath(resolve(root, 'app.ts')),
      }),
    });
  });

  it('reports only the newest background check of a file', async () => {
    outsideVitest();
    const firstCheck = Promise.withResolvers<void>();
    const firstCheckStarted = Promise.withResolvers<void>();
    let checks = 0;
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          if (++checks === 1) {
            firstCheckStarted.resolve();
            await firstCheck.promise;
            return new Map([
              [
                resolve(root, 'app.ts'),
                [{ line: 0, character: 1, code: 2322, message: 'Stale' }],
              ],
            ]);
          }
          return new Map();
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );
    const app = resolve(root, 'app.ts');
    const sent = vi.spyOn(server.ws, 'send');

    await server.transformRequest('/app.ts');
    await firstCheckStarted.promise;
    writeFileSync(app, 'export const app = 2;\n');
    await server.environments.client.pluginContainer.watchChange(app, {
      event: 'update',
    });
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/app.ts');
    firstCheck.resolve();
    await vi.waitFor(() => expect(checks).toBe(2));
    await new Promise((done) => setTimeout(done, 20));

    expect(sent).not.toHaveBeenCalled();
  });

  it('handles a file change without waiting for running background checks', async () => {
    outsideVitest();
    const firstCheck = Promise.withResolvers<void>();
    const firstCheckStarted = Promise.withResolvers<void>();
    const notifyFileChanged = vi.fn();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        notifyFileChanged,
        async getDiagnostics() {
          firstCheckStarted.resolve();
          await firstCheck.promise;
          return new Map();
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );

    const app = resolve(root, 'app.ts');
    await server.transformRequest('/app.ts');
    await firstCheckStarted.promise;
    await server.environments.client.pluginContainer.watchChange(app, {
      event: 'update',
    });
    expect(notifyFileChanged).not.toHaveBeenCalled();

    firstCheck.resolve();
    await vi.waitFor(() =>
      expect(notifyFileChanged).toHaveBeenCalledExactlyOnceWith(app, 'update'),
    );
  });

  it('keeps failing the transform under Vitest even with background checking', async () => {
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          return new Map([
            [
              resolve(root, 'app.ts'),
              [{ line: 0, character: 1, code: 2322, message: 'Under test' }],
            ],
          ]);
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );

    await expect(server.transformRequest('/app.ts')).rejects.toThrow(
      'error TS2322: Under test',
    );
  });

  it('clears the error overlay when a file reported in the background checks clean', async () => {
    outsideVitest();
    let broken = true;
    const cleanCheck = Promise.withResolvers<void>();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          if (!broken) await cleanCheck.promise;
          return new Map(
            broken
              ? [
                  [
                    resolve(root, 'app.ts'),
                    [{ line: 0, character: 1, code: 2322, message: 'Broken' }],
                  ],
                ]
              : [],
          );
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );
    const app = resolve(root, 'app.ts');
    const sent = vi.spyOn(server.ws, 'send');

    await server.transformRequest('/app.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' }),
      ),
    );
    broken = false;
    writeFileSync(app, 'export const value = 2;\n');
    await server.environments.client.pluginContainer.watchChange(app, {
      event: 'update',
    });
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/app.ts');
    const messagesBeforeClean = sent.mock.calls.length;
    cleanCheck.resolve();
    expect(messagesBeforeClean).toBe(1);

    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith({
        type: 'custom',
        event: 'analog:clear-error-overlay',
      }),
    );
  });

  it('shows the latest error even if its text is unchanged and falls back to another open error', async () => {
    outsideVitest();
    const errors = new Map<string, string>();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const diagnostics = new Map<string, TypeCheckerDiagnostic[]>();
          for (const file of files) {
            const message = errors.get(file);
            if (message) {
              diagnostics.set(file, [
                { line: 0, character: 1, code: 2322, message },
              ]);
            }
          }
          return diagnostics;
        },
        close: vi.fn(),
      }),
      {
        files: { 'a.ts': source, 'b.ts': source },
        backgroundTypeChecking: true,
      },
    );
    const a = resolve(root, 'a.ts');
    const b = resolve(root, 'b.ts');
    const sent = vi.spyOn(server.ws, 'send');
    const showed = (message: string) =>
      vi.waitFor(() =>
        expect(sent).toHaveBeenLastCalledWith(
          expect.objectContaining({
            type: 'error',
            err: expect.objectContaining({
              message: expect.stringContaining(message),
            }),
          }),
        ),
      );

    errors.set(a, 'First A error');
    await server.transformRequest('/a.ts');
    await showed('First A error');
    errors.set(b, 'B error');
    await server.transformRequest('/b.ts');
    await showed('B error');

    writeFileSync(a, 'export const value = 2;\n');
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/a.ts');
    await showed('First A error');

    errors.delete(a);
    writeFileSync(a, 'export const value = 3;\n');
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/a.ts');
    await showed('B error');
  });

  it('discards a compilation that began before a watched file changed', async () => {
    outsideVitest();
    const api = await import(
      new URL('../../ngp/api.mjs', import.meta.url).href
    );
    const processFile = api.HybridCompiler.prototype.processFile;
    const compiling = Promise.withResolvers<void>();
    const resume = Promise.withResolvers<void>();
    const spy = vi.spyOn(api.HybridCompiler.prototype, 'processFile');
    spy.mockImplementationOnce(function (this: unknown, ...args: unknown[]) {
      compiling.resolve();
      return resume.promise.then(() => processFile.apply(this, args));
    });
    const createChecker = vi.fn(() => ({
      updateDocument: vi.fn(),
      closeDocument: vi.fn(),
      getDiagnostics: vi.fn(async () => new Map()),
      close: vi.fn(),
    }));

    try {
      await serve(createChecker, { backgroundTypeChecking: true });
      const app = resolve(root, 'app.ts');
      const transform = server.transformRequest('/app.ts');
      await Promise.race([
        compiling.promise,
        transform.then(() => {
          throw new Error('The transform did not use the NGP compiler');
        }),
      ]);
      await server.environments.client.pluginContainer.watchChange(app, {
        event: 'update',
      });
      resume.resolve();
      await transform;
      await new Promise<void>((done) => setImmediate(done));

      expect(createChecker).not.toHaveBeenCalled();
    } finally {
      resume.resolve();
      spy.mockRestore();
    }
  });

  it('clears a registered source file’s reported error when it is deleted', async () => {
    outsideVitest();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          return new Map([
            [
              resolve(root, 'widget.tsrx.ts'),
              [{ line: 0, character: 1, code: 2322, message: 'Widget error' }],
            ],
          ]);
        },
        close: vi.fn(),
      }),
      {
        files: { 'app.ts': "import './widget.tsrx';", 'widget.tsrx': source },
        backgroundTypeChecking: true,
        sourceFormat: {
          name: 'tsrx',
          test: (path) => path.endsWith('.tsrx'),
          include: '**/*.tsrx',
          toScanSource: (code) => code,
          async lower(code) {
            return {
              code,
              mapToSource: (map) =>
                typeof map === 'string' ? JSON.parse(map) : map,
              toSourceLocation: (line, column) => ({ line, column }),
            };
          },
        },
      },
    );
    const widget = resolve(root, 'widget.tsrx');
    const sent = vi.spyOn(server.ws, 'send');
    await server.transformRequest('/widget.tsrx');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith(
        expect.objectContaining({
          type: 'error',
          err: expect.objectContaining({
            id: normalizePath(resolve(root, 'widget.tsrx.ts')),
          }),
        }),
      ),
    );

    rmSync(widget);
    await server.environments.client.pluginContainer.watchChange(widget, {
      event: 'delete',
    });

    expect(sent).toHaveBeenLastCalledWith({
      type: 'custom',
      event: 'analog:clear-error-overlay',
    });
  });

  it('does not report the in-flight check of a file changed before it settles', async () => {
    outsideVitest();
    const firstCheck = Promise.withResolvers<void>();
    const firstCheckStarted = Promise.withResolvers<void>();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          firstCheckStarted.resolve();
          await firstCheck.promise;
          return new Map([
            [
              resolve(root, 'app.ts'),
              [{ line: 0, character: 1, code: 2322, message: 'Old text' }],
            ],
          ]);
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );
    const app = resolve(root, 'app.ts');
    const sent = vi.spyOn(server.ws, 'send');
    const logged = vi.spyOn(server.config.logger, 'error');

    await server.transformRequest('/app.ts');
    await firstCheckStarted.promise;
    await server.environments.client.pluginContainer.watchChange(app, {
      event: 'delete',
    });
    firstCheck.resolve();
    await new Promise((done) => setTimeout(done, 20));

    expect(sent).not.toHaveBeenCalled();
    expect(logged).not.toHaveBeenCalled();
  });

  it('re-checks open background errors after cross-file TS edits', async () => {
    outsideVitest();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const diagnostics = new Map<string, TypeCheckerDiagnostic[]>();
          const aPath = resolve(root, 'a.ts');
          const cPath = resolve(root, 'c.ts');
          if (
            files.includes(aPath) &&
            readFileSync(resolve(root, 'b.ts'), 'utf8').includes('"bad"')
          ) {
            diagnostics.set(aPath, [
              { line: 1, character: 13, code: 2322, message: 'From B' },
            ]);
          }
          if (
            files.includes(cPath) &&
            readFileSync(cPath, 'utf8').includes('"bad"')
          ) {
            diagnostics.set(cPath, [
              { line: 0, character: 13, code: 2322, message: 'From C' },
            ]);
          }
          return diagnostics;
        },
        close: vi.fn(),
      }),
      {
        files: {
          'a.ts': "import { b } from './b';\nexport const a: number = b;\n",
          'b.ts': 'export const b: number | string = "bad";\n',
          'c.ts': 'export const c = 1;\n',
        },
        backgroundTypeChecking: true,
      },
    );
    const a = resolve(root, 'a.ts');
    const b = resolve(root, 'b.ts');
    const c = resolve(root, 'c.ts');
    const sent = vi.spyOn(server.ws, 'send');
    const plugin = server.config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;

    await server.transformRequest('/a.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith(
        expect.objectContaining({
          type: 'error',
          err: expect.objectContaining({ id: normalizePath(a) }),
        }),
      ),
    );

    // Fix b.ts via watchChange + handleHotUpdate (only b.ts is invalidated in NGP)
    const fixedB = 'export const b = 1;\n';
    writeFileSync(b, fixedB);
    await server.environments.client.pluginContainer.watchChange(b, {
      event: 'update',
    });
    await (plugin.handleHotUpdate as any)({
      file: b,
      read: () => fixedB,
      server,
      modules: [],
      timestamp: Date.now(),
    });
    await server.transformRequest('/a.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith({
        type: 'custom',
        event: 'analog:clear-error-overlay',
      }),
    );

    // Trigger and clear an unrelated error on c.ts; a.ts must not resurrect
    const callsAfterFix = sent.mock.calls.length;
    writeFileSync(c, 'export const c: number = "bad";\n');
    await server.environments.client.pluginContainer.watchChange(c, {
      event: 'update',
    });
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/c.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith(
        expect.objectContaining({
          type: 'error',
          err: expect.objectContaining({ id: normalizePath(c) }),
        }),
      ),
    );
    writeFileSync(c, 'export const c = 1;\n');
    await server.environments.client.pluginContainer.watchChange(c, {
      event: 'update',
    });
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/c.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith({
        type: 'custom',
        event: 'analog:clear-error-overlay',
      }),
    );
    expect(sent.mock.calls.slice(callsAfterFix)).not.toContainEqual([
      expect.objectContaining({
        type: 'error',
        err: expect.objectContaining({ id: normalizePath(a) }),
      }),
    ]);
  });

  it('re-checks open background errors on output cache hits', async () => {
    outsideVitest();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const diagnostics = new Map<string, TypeCheckerDiagnostic[]>();
          const aPath = resolve(root, 'a.ts');
          if (
            files.includes(aPath) &&
            readFileSync(resolve(root, 'b.ts'), 'utf8').includes('"bad"')
          ) {
            diagnostics.set(aPath, [
              { line: 1, character: 13, code: 2322, message: 'From B' },
            ]);
          }
          return diagnostics;
        },
        close: vi.fn(),
      }),
      {
        files: {
          'a.ts': "import { b } from './b';\nexport const a: number = b;\n",
          'b.ts': 'export const b: number | string = "bad";\n',
        },
        backgroundTypeChecking: true,
      },
    );
    const a = resolve(root, 'a.ts');
    const b = resolve(root, 'b.ts');
    const sent = vi.spyOn(server.ws, 'send');

    await server.transformRequest('/a.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith(
        expect.objectContaining({
          type: 'error',
          err: expect.objectContaining({ id: normalizePath(a) }),
        }),
      ),
    );

    // Fix b.ts without watchChange so a.ts stays in `output`, then reload /a.ts
    sent.mockClear();
    writeFileSync(b, 'export const b = 1;\n');
    server.moduleGraph.invalidateAll();
    await server.transformRequest('/a.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenCalledWith({
        type: 'custom',
        event: 'analog:clear-error-overlay',
      }),
    );
  });

  it('cancels in-flight checks on update under a symlinked workspace root', async () => {
    outsideVitest();
    const firstCheck = Promise.withResolvers<void>();
    const firstCheckStarted = Promise.withResolvers<void>();
    const notified = Promise.withResolvers<void>();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const appTs = resolve(realpathSync(resolve(root, 'app.ts')));
          if (!files.includes(appTs)) return new Map();
          firstCheckStarted.resolve();
          await firstCheck.promise;
          return new Map([
            [appTs, [{ line: 0, character: 1, code: 2322, message: 'Stale' }]],
          ]);
        },
        notifyFileChanged: () => notified.resolve(),
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true, symlinked: true },
    );
    const app = resolve(root, 'app.ts');
    const sent = vi.spyOn(server.ws, 'send');
    const logged = vi.spyOn(server.config.logger, 'error');

    try {
      await server.transformRequest('/app.ts');
      await firstCheckStarted.promise;
      await server.environments.client.pluginContainer.watchChange(app, {
        event: 'update',
      });
      firstCheck.resolve();
      await notified.promise;
      await new Promise((done) => setTimeout(done, 20));

      expect(sent).not.toHaveBeenCalled();
      expect(logged).not.toHaveBeenCalled();
    } finally {
      firstCheck.resolve();
    }
  });

  it('clears reported background errors on delete under a symlinked workspace root', async () => {
    outsideVitest();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const appTs = resolve(realpathSync(resolve(root, 'app.ts')));
          if (!files.includes(appTs)) return new Map();
          return new Map([
            [appTs, [{ line: 0, character: 1, code: 2322, message: 'Broken' }]],
          ]);
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true, symlinked: true },
    );
    const app = resolve(root, 'app.ts');
    const sent = vi.spyOn(server.ws, 'send');

    await server.transformRequest('/app.ts');
    await vi.waitFor(() =>
      expect(sent).toHaveBeenLastCalledWith(
        expect.objectContaining({
          type: 'error',
          err: expect.objectContaining({
            id: normalizePath(realpathSync(app)),
          }),
        }),
      ),
    );

    rmSync(app);
    await server.environments.client.pluginContainer.watchChange(app, {
      event: 'delete',
    });

    expect(sent).toHaveBeenLastCalledWith({
      type: 'custom',
      event: 'analog:clear-error-overlay',
    });
  });

  it('discards in-flight diagnostics for a source-format importer when its dependency changes', async () => {
    outsideVitest();
    const checking = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const notified = Promise.withResolvers<void>();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const parentProgram = resolve(root, 'parent.tsrx.ts');
          if (!files.includes(parentProgram)) return new Map();
          checking.resolve();
          await finish.promise;
          return new Map([
            [
              parentProgram,
              [{ line: 0, character: 1, code: 2322, message: 'Stale' }],
            ],
          ]);
        },
        notifyFileChanged: () => notified.resolve(),
        close: vi.fn(),
      }),
      {
        files: {
          'app.ts': "import './parent.tsrx';\n",
          'parent.tsrx': 'export const parent = 1;\n',
          'child.ts': 'export const child = 1;\n',
        },
        backgroundTypeChecking: true,
        sourceFormat: {
          name: 'tsrx',
          test: (path) => path.endsWith('.tsrx'),
          include: '**/*.tsrx',
          toScanSource: (code) => code,
          async lower(_code, _path, ctx) {
            await ctx.scanImports(['./child']);
            return {
              code: "import { child } from './child';\nexport const parent = child;\n",
              mapToSource: (map) =>
                typeof map === 'string' ? JSON.parse(map) : map,
              toSourceLocation: (line, column) => ({ line, column }),
            };
          },
        },
      },
    );
    const child = resolve(root, 'child.ts');
    const sent = vi.spyOn(server.ws, 'send');
    const logged = vi.spyOn(server.config.logger, 'error');

    try {
      await server.transformRequest('/parent.tsrx');
      await checking.promise;
      writeFileSync(child, 'export const child = 2;\n');
      await server.environments.client.pluginContainer.watchChange(child, {
        event: 'update',
      });
      finish.resolve();
      await notified.promise;
      await new Promise<void>((done) => setImmediate(done));

      expect(sent).not.toHaveBeenCalled();
      expect(logged).not.toHaveBeenCalled();
    } finally {
      finish.resolve();
    }
  });

  it('injects and transforms the overlay-clear client module for background checking', async () => {
    outsideVitest();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          return new Map();
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true },
    );

    const html = await server.transformIndexHtml(
      '/',
      '<html><head></head><body></body></html>',
    );
    expect(html).toContain(
      '<script type="module" src="/@analog/ngp-overlay-clear.js"></script>',
    );

    const transformed = await server.transformRequest(
      '/@analog/ngp-overlay-clear.js',
    );
    expect(transformed?.code).toContain('createHotContext');
    expect(transformed?.code).toContain('analog:clear-error-overlay');

    const listeners = new Map<string, () => void>();
    const withClose = { close: vi.fn(), remove: vi.fn() };
    const withoutClose = { remove: vi.fn() };
    const querySelectorAll = vi.fn(() => [withClose, withoutClose]);
    const body = transformed!.code.replace(/^import .*?;\s*/, '');
    new Function(
      '__vite__createHotContext',
      'importMeta',
      'document',
      body.replaceAll('import.meta', 'importMeta'),
    )(
      () => ({
        on(event: string, cb: () => void) {
          listeners.set(event, cb);
        },
      }),
      {},
      { querySelectorAll },
    );

    listeners.get('analog:clear-error-overlay')?.();
    expect(querySelectorAll).toHaveBeenCalledWith('vite-error-overlay');
    expect(withClose.close).toHaveBeenCalledOnce();
    expect(withClose.remove).not.toHaveBeenCalled();
    expect(withoutClose.remove).toHaveBeenCalledOnce();
  });

  it('respects custom base and omits overlay-clear script when disabled', async () => {
    outsideVitest();
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          return new Map();
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true, base: '/app/' },
    );
    expect(
      await server.transformIndexHtml(
        '/app/',
        '<html><head></head><body></body></html>',
      ),
    ).toContain(
      '<script type="module" src="/app/@analog/ngp-overlay-clear.js"></script>',
    );

    await server.close();
    rmSync(root, { recursive: true, force: true });
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          return new Map();
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: false },
    );
    expect(
      await server.transformIndexHtml(
        '/',
        '<html><head></head><body></body></html>',
      ),
    ).not.toContain('ngp-overlay-clear.js');

    await server.close();
    rmSync(root, { recursive: true, force: true });
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          return new Map();
        },
        close: vi.fn(),
      }),
      { backgroundTypeChecking: true, hmr: false },
    );
    expect(
      await server.transformIndexHtml(
        '/',
        '<html><head></head><body></body></html>',
      ),
    ).not.toContain('ngp-overlay-clear.js');
  });

  it('keeps unrelated dev transforms working while a whole-program error is fixed', async () => {
    const files = {
      'a.ts': 'export const a: number = "bad";\n',
      'b.ts': 'export const b = 2;\n',
    };
    await serve(
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics() {
          const diagnostics = new Map<string, TypeCheckerDiagnostic[]>();
          for (const file of Object.keys(files)) {
            const path = resolve(root, file);
            if (readFileSync(path, 'utf8').includes('"bad"')) {
              diagnostics.set(path, [
                { line: 0, character: 13, code: 2322, message: 'bad' },
              ]);
            }
          }
          return diagnostics;
        },
        close: vi.fn(),
      }),
      { files },
    );

    const a = resolve(root, 'a.ts');
    const requestB = () =>
      server.transformRequest('/b.ts').catch((error) => error);
    const before = await requestB();
    await expect(server.transformRequest('/a.ts')).rejects.toThrow(
      `${normalizePath(a)}:1:14 - error TS2322: bad`,
    );

    writeFileSync(a, 'export const a: number = 1;\n');
    await server.environments.client.pluginContainer.watchChange(a, {
      event: 'update',
    });
    server.moduleGraph.invalidateAll();
    const after = await requestB();

    expect([before, after]).toEqual([
      expect.objectContaining({
        code: expect.stringContaining('export const b = 2'),
      }),
      expect.objectContaining({
        code: expect.stringContaining('export const b = 2'),
      }),
    ]);
    expect((await server.transformRequest('/a.ts'))?.code).toContain(
      'export const a = 1',
    );
  });

  it('does not start a factory when NGP type checking is disabled', async () => {
    const factory = vi.fn(() => {
      throw new Error('Unexpected factory call');
    });
    await serve(factory, { disableTypeChecking: true });
    expect((await server.transformRequest('/app.ts'))?.code).toContain(
      'export const value = 1',
    );
    expect(factory).not.toHaveBeenCalled();
  });

  it('reports failed startup through the transform hook without logging it on edits', async () => {
    const factory = vi.fn(async () => {
      throw new Error('Backend initialization failed');
    });
    await serve(factory);
    await expect(server.transformRequest('/app.ts')).rejects.toThrow(
      'Backend initialization failed',
    );

    const log = vi.spyOn(server.config.logger, 'error');
    const { pluginContainer } = server.environments.client;
    await pluginContainer.watchChange(resolve(root, 'app.ts'), {
      event: 'update',
    });
    await pluginContainer.watchChange(resolve(root, 'other.ts'), {
      event: 'create',
    });
    expect(log).not.toHaveBeenCalled();
    expect(factory).toHaveBeenCalledOnce();
  });

  it('cleans up checker and compiler state when backend close rejects', async () => {
    const close = vi
      .fn()
      .mockRejectedValueOnce(new Error('Backend close failed'));
    const getDiagnostics = vi.fn(async () => new Map());
    const factory = vi.fn(() => ({
      updateDocument: vi.fn(),
      closeDocument: vi.fn(),
      getDiagnostics,
      close,
    }));
    await serve(factory);
    const log = vi.spyOn(server.config.logger, 'error');
    await server.transformRequest('/app.ts');
    const { inlineConfig } = server.config;
    await server.close();
    expect(log).toHaveBeenCalledWith('Error: Backend close failed');
    server = await createServer(inlineConfig);
    await server.transformRequest('/app.ts');
    expect(factory).toHaveBeenCalledTimes(2);
    expect(getDiagnostics).toHaveBeenCalledTimes(2);
  });

  it('preserves the next watch build while the previous backend closes', async () => {
    const tsconfig = writeProject();
    const app = normalizePath(resolve(root, 'app.ts'));
    const closeStarted = Promise.withResolvers<void>();
    const finishClose = Promise.withResolvers<void>();
    const factory = vi.fn(() => ({
      updateDocument: vi.fn(),
      closeDocument: vi.fn(),
      async getDiagnostics() {
        return new Map();
      },
      async close() {
        closeStarted.resolve();
        await finishClose.promise;
      },
    }));
    const config = await resolveConfig(
      {
        configFile: false,
        root,
        build: { watch: {} },
        plugins: angular({
          compilation: 'ngp',
          jit: false,
          tsconfig,
          typeChecker: factory,
        }),
      },
      'build',
    );
    const plugin = config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    const context = { addWatchFile: vi.fn() };
    const buildStart = (plugin.buildStart as any).bind(context);
    const transformHook = plugin.transform as any;
    const transform = (
      typeof transformHook === 'function'
        ? transformHook
        : transformHook.handler
    ).bind(context);
    const buildEnd = (plugin.buildEnd as any).bind(context);
    const closeBundle = (plugin.closeBundle as any).bind(context);

    await buildStart();
    await transform(source, app);
    await buildEnd();
    const closing = closeBundle();
    await closeStarted.promise;
    try {
      await buildStart();
      await transform(source, app);
      finishClose.resolve();
      await closing;

      expect(plugin.api.getSourceMap(app)).toBeDefined();
      await buildEnd();
      expect(factory).toHaveBeenCalledTimes(2);
    } finally {
      finishClose.resolve();
      await closing;
      await closeBundle();
    }
  });
});

describe('NGP component HMR', () => {
  const COMPILED_AFTER = /ɵɵtext\(\d+, ["']After["']\)/;
  const tmp = resolve(import.meta.dirname, '../../../../tmp');
  let root: string;
  let extraRoot: string | undefined;
  let server: ViteDevServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
    rmSync(root, { recursive: true, force: true });
    if (extraRoot) {
      rmSync(extraRoot, { recursive: true, force: true });
      extraRoot = undefined;
    }
    vi.unstubAllEnvs();
  });

  const component = (member = '') => `import { Component } from '@angular/core';
import { Child } from './child';

@Component({
  selector: 'app-root',
  imports: [Child],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {${member}}
`;
  const child = `import { Component } from '@angular/core';

@Component({ selector: 'app-child', template: '<p>Before</p>' })
export class Child {}
`;

  async function serve(
    liveReload?: boolean,
    typeChecker?: TypeCheckerFactory,
    symlinked = false,
    compilerOptions: Record<string, unknown> = {},
  ) {
    mkdirSync(tmp, { recursive: true });
    if (symlinked) {
      extraRoot = realpathSync(mkdtempSync(resolve(tmp, 'ngp-hmr-')));
      const realRoot = resolve(extraRoot, 'real');
      mkdirSync(realRoot);
      root = normalizePath(resolve(extraRoot, 'link'));
      symlinkSync(
        realRoot,
        root,
        process.platform === 'win32' ? 'junction' : 'dir',
      );
    } else {
      root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-hmr-')));
    }
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          types: [],
          ...compilerOptions,
        },
        files: ['app.ts'],
      }),
    );
    writeFileSync(resolve(root, 'app.ts'), component());
    writeFileSync(resolve(root, 'child.ts'), child);
    writeFileSync(resolve(root, 'app.html'), '<h1>Before</h1><app-child />');
    writeFileSync(
      resolve(root, 'app.scss'),
      "@use './vars'; h1 { color: vars.$color; }",
    );
    writeFileSync(resolve(root, '_vars.scss'), '$color: red;');
    // HMR is disabled under Vitest
    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'development');
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        compilation: 'ngp',
        jit: false,
        disableTypeChecking: !typeChecker,
        backgroundTypeChecking: !!typeChecker,
        typeChecker,
        tsconfig: resolve(root, 'tsconfig.json'),
        liveReload,
      }),
    });
    const send = vi.spyOn(server.ws, 'send');
    const { code } = (await server.transformRequest('/app.ts'))!;
    const plugin = server.config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    const update = async (file: string, content: string) => {
      writeFileSync(resolve(root, file), content);
      await (plugin.handleHotUpdate as any)({
        file: `${root}/${file}`,
        read: () => content,
        server,
        modules: [],
        timestamp: Date.now(),
      });
    };
    return { code, send, update };
  }

  async function requestUpdate(componentId: string) {
    const http = createHttpServer(server!.middlewares).listen(0);
    await once(http, 'listening');
    try {
      const { port } = http.address() as AddressInfo;
      const response = await fetch(
        `http://localhost:${port}/@ng/component?c=${componentId}&t=1`,
      );
      return response.text();
    } finally {
      http.close();
    }
  }

  it('reloads the page by default', async () => {
    const { code, send, update } = await serve();
    expect(code).not.toContain('angular:component-update');
    await update('app.html', '<h1>After</h1><app-child />');
    expect(send).toHaveBeenCalledWith({ type: 'full-reload' });
  });

  it('discards in-flight diagnostics when a watched template changes', async () => {
    const checking = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const notified = Promise.withResolvers<void>();
    const { send } = await serve(false, () => ({
      updateDocument: vi.fn(),
      closeDocument: vi.fn(),
      async getDiagnostics() {
        checking.resolve();
        await finish.promise;
        return new Map([
          [
            resolve(root, 'app.ts'),
            [{ line: 0, character: 1, code: 2322, message: 'Old template' }],
          ],
        ]);
      },
      notifyFileChanged: () => notified.resolve(),
      close: vi.fn(),
    }));
    const logger = vi.spyOn(server!.config.logger, 'error');
    try {
      await checking.promise;
      const template = resolve(root, 'app.html');
      writeFileSync(template, '<h1>After</h1>');
      await server!.environments.client.pluginContainer.watchChange(template, {
        event: 'update',
      });
      finish.resolve();
      await notified.promise;
      await new Promise<void>((done) => setImmediate(done));

      expect(send).not.toHaveBeenCalled();
      expect(logger).not.toHaveBeenCalled();
    } finally {
      finish.resolve();
    }
  });

  it('discards in-flight diagnostics when a watched template changes under a symlinked root', async () => {
    const checking = Promise.withResolvers<void>();
    const finish = Promise.withResolvers<void>();
    const notified = Promise.withResolvers<void>();
    const { send } = await serve(
      false,
      () => ({
        updateDocument: vi.fn(),
        closeDocument: vi.fn(),
        async getDiagnostics(files) {
          const appTs = resolve(realpathSync(resolve(root, 'app.ts')));
          if (!files.includes(appTs)) return new Map();
          checking.resolve();
          await finish.promise;
          return new Map([
            [
              appTs,
              [{ line: 0, character: 1, code: 2322, message: 'Old template' }],
            ],
          ]);
        },
        notifyFileChanged: () => notified.resolve(),
        close: vi.fn(),
      }),
      true,
    );
    const logger = vi.spyOn(server!.config.logger, 'error');
    try {
      await checking.promise;
      const template = resolve(root, 'app.html');
      writeFileSync(template, '<h1>After</h1>');
      await server!.environments.client.pluginContainer.watchChange(template, {
        event: 'update',
      });
      finish.resolve();
      await notified.promise;
      await new Promise<void>((done) => setImmediate(done));

      expect(send).not.toHaveBeenCalled();
      expect(logger).not.toHaveBeenCalled();
    } finally {
      finish.resolve();
    }
  });

  it('clears the error overlay after component HMR without triggering a reload', async () => {
    const { send, update } = await serve(true, () => ({
      updateDocument: vi.fn(),
      closeDocument: vi.fn(),
      async getDiagnostics(files) {
        const appTs = resolve(realpathSync(resolve(root, 'app.ts')));
        const templateText = readFileSync(resolve(root, 'app.html'), 'utf8');
        if (!files.includes(appTs) || !templateText.includes('missing')) {
          return new Map();
        }
        return new Map([
          [
            appTs,
            [{ line: 0, character: 1, code: 2339, message: 'Missing prop' }],
          ],
        ]);
      },
      close: vi.fn(),
    }));
    const template = resolve(root, 'app.html');
    const brokenHtml = '<h1>{{ missing }}</h1><app-child />';
    writeFileSync(template, brokenHtml);
    await server!.environments.client.pluginContainer.watchChange(template, {
      event: 'update',
    });
    await update('app.html', brokenHtml);
    await vi.waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' }),
      ),
    );

    const fixedHtml = '<h1>After</h1><app-child />';
    writeFileSync(template, fixedHtml);
    await server!.environments.client.pluginContainer.watchChange(template, {
      event: 'update',
    });
    await update('app.html', fixedHtml);
    await vi.waitFor(() =>
      expect(send).toHaveBeenCalledWith({
        type: 'custom',
        event: 'analog:clear-error-overlay',
      }),
    );

    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id: encodeURIComponent(`${normalizePath(realpathSync(root))}/app.ts@App`),
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'update', updates: [] });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
  });

  it('recompiles the component after a template change', async () => {
    const { update } = await serve();
    await update('app.html', '<h1>After</h1><app-child />');
    const { code } = (await server!.transformRequest('/app.ts'))!;
    expect(code).toMatch(COMPILED_AFTER);
  });

  it.each([
    [
      'template file',
      'app.html',
      '<h1>After</h1><app-child />',
      COMPILED_AFTER,
    ],
    ['style dependency', '_vars.scss', '$color: blue;', /color: blue/],
    [
      'inline template',
      'app.ts',
      component().replace(
        "templateUrl: './app.html'",
        "template: '<h1>After</h1><app-child />'",
      ),
      COMPILED_AFTER,
    ],
  ])(
    'updates the component after a %s change',
    async (_, file, content, expected) => {
      const { code, send, update } = await serve(true);
      expect(code).toContain('angular:component-update');
      await update(file, content);
      const id = encodeURIComponent(`${root}/app.ts@App`);
      expect(send).toHaveBeenCalledWith('angular:component-update', {
        id,
        timestamp: expect.any(Number),
      });
      expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
      expect(await requestUpdate(id)).toMatch(expected);
    },
    30_000,
  );

  it('passes local dependencies to the update module', async () => {
    const { update } = await serve(true);
    await update('app.html', '<h1>After</h1><app-child />');
    const id = encodeURIComponent(`${root}/app.ts@App`);
    expect(await requestUpdate(id)).toMatch(
      /function App_UpdateMetadata\(App, ɵɵnamespaces, [^)]*\bChild\b/,
    );
  });

  it('updates a component edited after another component in its chunk', async () => {
    const { send, update } = await serve(true);
    await update('app.html', '<h1>After</h1><app-child />');
    await update('child.ts', child.replace('Before', 'After'));
    const id = encodeURIComponent(`${root}/child.ts@Child`);
    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('reloads the page after a class member change', async () => {
    const { send, update } = await serve(true);
    await update('app.ts', component(" title = 'next';"));
    expect(send).toHaveBeenCalledWith({ type: 'full-reload' });
    expect(send).not.toHaveBeenCalledWith(
      'angular:component-update',
      expect.anything(),
    );
  });

  it('clears pending component updates on document reload', async () => {
    const { update } = await serve(true);
    await update('app.html', '<h1>After</h1><app-child />');
    const id = encodeURIComponent(`${root}/app.ts@App`);
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);

    await server!.transformIndexHtml('/', '<html><body></body></html>');
    expect(await requestUpdate(id)).toBe('');
  });

  it('resolves component HMR ids relative to tsconfig rootDir', async () => {
    const { code, send, update } = await serve(true, undefined, false, {
      rootDir: '.',
    });
    const id = encodeURIComponent('app.ts@App');
    expect(code).toContain(id);

    await update('app.html', '<h1>After</h1><app-child />');
    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('resolves component HMR ids when tsconfig inherits rootDir from a workspace base tsconfig', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-hmr-monorepo-')));
    const appDir = resolve(root, 'apps/my-app');
    const srcDir = resolve(appDir, 'src');
    mkdirSync(srcDir, { recursive: true });
    writeFileSync(
      resolve(root, 'tsconfig.base.json'),
      JSON.stringify({
        compilerOptions: {
          rootDir: '.',
          strict: true,
          skipLibCheck: true,
          types: [],
        },
      }),
    );
    writeFileSync(
      resolve(appDir, 'tsconfig.json'),
      JSON.stringify({
        extends: '../../tsconfig.base.json',
        files: ['src/app.ts'],
      }),
    );
    writeFileSync(resolve(srcDir, 'app.ts'), component());
    writeFileSync(resolve(srcDir, 'child.ts'), child);
    writeFileSync(resolve(srcDir, 'app.html'), '<h1>Before</h1><app-child />');
    writeFileSync(
      resolve(srcDir, 'app.scss'),
      "@use './vars'; h1 { color: vars.$color; }",
    );
    writeFileSync(resolve(srcDir, '_vars.scss'), '$color: red;');

    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'development');
    server = await createServer({
      configFile: false,
      root: appDir,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        compilation: 'ngp',
        jit: false,
        disableTypeChecking: true,
        tsconfig: resolve(appDir, 'tsconfig.json'),
        workspaceRoot: root,
        liveReload: true,
      }),
    });

    const send = vi.spyOn(server.ws, 'send');
    const { code } = (await server.transformRequest('/src/app.ts'))!;
    const id = encodeURIComponent('apps/my-app/src/app.ts@App');
    expect(code).toContain(id);

    const plugin = server.config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    const updatedHtml = '<h1>After</h1><app-child />';
    writeFileSync(resolve(srcDir, 'app.html'), updatedHtml);
    await (plugin.handleHotUpdate as any)({
      file: normalizePath(resolve(srcDir, 'app.html')),
      read: () => updatedHtml,
      server,
      modules: [],
      timestamp: Date.now(),
    });

    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('selects the shortest relative HMR id across overlapping tsconfig rootDirs', async () => {
    const { code, send, update } = await serve(true, undefined, false, {
      rootDirs: ['..', '.'],
    });
    const id = encodeURIComponent('app.ts@App');
    expect(code).toContain(id);

    await update('app.html', '<h1>After</h1><app-child />');
    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('matches compiled and broadcast HMR ids under a symlinked rootDir', async () => {
    const { code, send, update } = await serve(true, undefined, true, {
      rootDir: '.',
    });
    const id = encodeURIComponent('app.ts@App');
    expect(code).toContain(id);

    await update('app.html', '<h1>After</h1><app-child />');
    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('rewrites only generated HMR ids for custom source formats when rootDir is set', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-hmr-format-')));
    const literalId = encodeURIComponent('widget.tsrx.ts@Widget');
    const widgetSource = (
      label: string,
    ) => `import { Component } from '@angular/core';

export const marker = ${JSON.stringify(literalId)};

@Component({ selector: 'app-widget', template: '<h1>${label}</h1>' })
export class Widget {}
`;
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          rootDir: '.',
          strict: true,
          skipLibCheck: true,
          types: [],
        },
        files: ['app.ts'],
      }),
    );
    writeFileSync(resolve(root, 'app.ts'), "export * from './widget.tsrx';\n");
    writeFileSync(resolve(root, 'widget.tsrx'), widgetSource('Before'));

    const tsrxFormat: NgpSourceFormat = {
      name: 'tsrx',
      test: (path) => path.endsWith('.tsrx'),
      include: '**/*.tsrx',
      toScanSource: (code) => code,
      async lower(code) {
        return {
          code,
          mapToSource: (map) =>
            typeof map === 'string' ? JSON.parse(map) : map,
          toSourceLocation: (line, column) => ({ line, column }),
        };
      },
    };

    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'development');
    const createWidgetServer = async (liveReload: boolean) => {
      const plugins = angular({
        compilation: 'ngp',
        jit: false,
        disableTypeChecking: true,
        tsconfig: resolve(root, 'tsconfig.json'),
        liveReload,
      });
      findNgpCompileApi(plugins)!.registerSourceFormat(tsrxFormat);
      return createServer({
        configFile: false,
        root,
        logLevel: 'silent',
        server: { middlewareMode: true, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        plugins,
      });
    };

    // With HMR disabled, application literals must be left untouched.
    server = await createWidgetServer(false);
    const { code: nonHmrCode } =
      (await server.transformRequest('/widget.tsrx'))!;
    expect(nonHmrCode).toContain(`marker = "${literalId}"`);
    await server.close();

    // With HMR enabled, generated HMR ids rewrite while application literals stay intact.
    server = await createWidgetServer(true);
    const send = vi.spyOn(server.ws, 'send');
    const { code } = (await server.transformRequest('/widget.tsrx'))!;
    const id = encodeURIComponent('widget.tsrx@Widget');
    expect(code).toContain(`marker = "${literalId}"`);
    expect(code).toMatch(
      new RegExp(
        `const\\s+id\\s*=\\s*['"]${id}['"];\\s*function\\s+Widget_HmrLoad\\s*\\(`,
      ),
    );
    expect(code).not.toMatch(
      new RegExp(
        `const\\s+id\\s*=\\s*['"]${literalId}['"];\\s*function\\s+Widget_HmrLoad\\s*\\(`,
      ),
    );

    const widgetFile = resolve(root, 'widget.tsrx');
    const updatedWidget = widgetSource('After');
    writeFileSync(widgetFile, updatedWidget);
    await server.environments.client.pluginContainer.watchChange(widgetFile, {
      event: 'update',
    });
    const plugin = server.config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    await (plugin.handleHotUpdate as any)({
      file: normalizePath(widgetFile),
      read: () => updatedWidget,
      server,
      modules: [],
      timestamp: Date.now(),
    });

    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('preserves valid JS when rewriting HMR ids containing single quotes', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-hmr-quote-')));
    const quotedDir = resolve(root, "bob's");
    mkdirSync(quotedDir, { recursive: true });
    const widgetSource = (
      label: string,
    ) => `import { Component } from '@angular/core';

@Component({ selector: 'app-widget', template: '<h1>${label}</h1>' })
export class Widget {}
`;
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          rootDir: '.',
          strict: true,
          skipLibCheck: true,
          types: [],
        },
        files: ['app.ts'],
      }),
    );
    writeFileSync(
      resolve(root, 'app.ts'),
      'export * from "./bob\'s/widget.tsrx";\n',
    );
    writeFileSync(resolve(quotedDir, 'widget.tsrx'), widgetSource('Before'));

    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'development');
    const plugins = angular({
      compilation: 'ngp',
      jit: false,
      disableTypeChecking: true,
      tsconfig: resolve(root, 'tsconfig.json'),
      liveReload: true,
    });
    findNgpCompileApi(plugins)!.registerSourceFormat({
      name: 'tsrx',
      test: (path) => path.endsWith('.tsrx'),
      include: '**/*.tsrx',
      toScanSource: (code) => code,
      async lower(code) {
        return {
          code,
          mapToSource: (map) =>
            typeof map === 'string' ? JSON.parse(map) : map,
          toSourceLocation: (line, column) => ({ line, column }),
        };
      },
    });
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins,
    });

    const send = vi.spyOn(server.ws, 'send');
    const { code } = (await server.transformRequest("/bob's/widget.tsrx"))!;
    const id = encodeURIComponent("bob's/widget.tsrx@Widget");
    expect(code).toMatch(
      /const\s+id\s*=\s*(['"])bob\\?'s%2Fwidget\.tsrx%40Widget\1;\s*function\s+Widget_HmrLoad\s*\(/,
    );

    const widgetFile = resolve(quotedDir, 'widget.tsrx');
    const updatedWidget = widgetSource('After');
    writeFileSync(widgetFile, updatedWidget);
    await server.environments.client.pluginContainer.watchChange(widgetFile, {
      event: 'update',
    });
    const plugin = server.config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    await (plugin.handleHotUpdate as any)({
      file: normalizePath(widgetFile),
      read: () => updatedWidget,
      server,
      modules: [],
      timestamp: Date.now(),
    });

    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });

  it('resolves component HMR ids relative to tsconfig rootDir in standalone plugin mode', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-hmr-standalone-')));
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          rootDir: '.',
          strict: true,
          skipLibCheck: true,
          types: [],
        },
        files: ['app.ts'],
      }),
    );
    writeFileSync(resolve(root, 'app.ts'), component());
    writeFileSync(resolve(root, 'child.ts'), child);
    writeFileSync(resolve(root, 'app.html'), '<h1>Before</h1><app-child />');
    writeFileSync(
      resolve(root, 'app.scss'),
      "@use './vars'; h1 { color: vars.$color; }",
    );
    writeFileSync(resolve(root, '_vars.scss'), '$color: red;');

    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'development');
    const ngpPlugin = ngpCompilePlugin({
      tsconfigGetter: () => resolve(root, 'tsconfig.json'),
      workspaceRoot: root,
      inlineStylesExtension: 'css',
      jit: false,
      include: [],
      liveReload: true,
      disableTypeChecking: true,
      fastCompileMode: 'full',
      isTest: false,
      isStackBlitz: false,
      isAstroIntegration: false,
      isVitestVscode: false,
    });
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: [ngpPlugin, liveReloadPlugin(ngpPlugin.api.componentUpdates)],
    });

    const send = vi.spyOn(server.ws, 'send');
    const { code } = (await server.transformRequest('/app.ts'))!;
    const id = encodeURIComponent('app.ts@App');
    expect(code).toContain(id);

    const updatedHtml = '<h1>After</h1><app-child />';
    writeFileSync(resolve(root, 'app.html'), updatedHtml);
    await (ngpPlugin.handleHotUpdate as any)({
      file: `${root}/app.html`,
      read: () => updatedHtml,
      server,
      modules: [],
      timestamp: Date.now(),
    });

    expect(send).toHaveBeenCalledWith('angular:component-update', {
      id,
      timestamp: expect.any(Number),
    });
    expect(send).not.toHaveBeenCalledWith({ type: 'full-reload' });
    expect(await requestUpdate(id)).toMatch(COMPILED_AFTER);
  });
});

describe('NGP angularCompilerOptions', () => {
  const tmp = resolve(import.meta.dirname, '../../../../tmp');
  let root: string;
  let server: ViteDevServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  async function transform(typeCheckHostBindings: boolean) {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-options-')));
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { strict: true, skipLibCheck: true, types: [] },
        files: ['map.ts'],
        angularCompilerOptions: { typeCheckHostBindings },
      }),
    );
    writeFileSync(
      resolve(root, 'map.ts'),
      `import { Component } from '@angular/core';

@Component({
  selector: 'x-map',
  template: '',
  host: { '[markers]': 'markers' },
})
export class XMap {
  protected markers: string[] = [];
}
`,
    );
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        compilation: 'ngp',
        jit: false,
        disableTypeChecking: true,
        tsconfig: resolve(root, 'tsconfig.json'),
      }),
    });
    return server.transformRequest('/map.ts');
  }

  it('reads them from the tsconfig', async () => {
    const result = await transform(false);
    expect(result?.code).toMatch(/ɵɵ(dom)?[pP]roperty\(["']markers["']/);
  });

  it('still checks host bindings when the tsconfig asks for it', async () => {
    await expect(transform(true)).rejects.toThrow(
      /Can't bind to 'markers' since it isn't a known property of 'x-map'/,
    );
  });
});

describe('NGP compile errors', () => {
  const tmp = resolve(import.meta.dirname, '../../../../tmp');
  let root: string;
  let server: ViteDevServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  const component = (
    template: string,
  ) => `import { Component } from '@angular/core';

@Component({ selector: 'app-root', template: '${template}' })
export class App {}
`;

  it('compiles a file fixed after a failed compile without a hot update', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-errors-')));
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { strict: true, skipLibCheck: true, types: [] },
        files: ['app.ts'],
      }),
    );
    writeFileSync(resolve(root, 'app.ts'), component('<x-unknown />'));
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        compilation: 'ngp',
        jit: false,
        disableTypeChecking: true,
        tsconfig: resolve(root, 'tsconfig.json'),
      }),
    });
    await expect(server.transformRequest('/app.ts')).rejects.toThrow(
      /'x-unknown' is not a known element/,
    );

    // As in `vite build --watch`, which has no hot update
    writeFileSync(resolve(root, 'app.ts'), component('<p>Fixed</p>'));
    server.moduleGraph.invalidateAll();

    const result = await server.transformRequest('/app.ts');
    expect(result?.code).toMatch(/ɵɵtext\(\d+, ["']Fixed["']\)/);
  });
});

describe.each([
  { compilation: 'ngp' as const },
  { compilation: 'ngtsc' as const, liveReload: false },
])('component styles ($compilation)', (backend) => {
  const tmp = resolve(import.meta.dirname, '../../../../tmp');
  let root: string;
  let server: ViteDevServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  it('scopes a selector written across lines as a one-line selector', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-styles-')));
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { strict: true, skipLibCheck: true, types: [] },
        files: ['app.ts'],
      }),
    );
    writeFileSync(
      resolve(root, 'app.ts'),
      `import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: '<div class="a"><p class="b">Hi</p></div>',
  styleUrl: './app.css',
})
export class App {}
`,
    );
    // A formatter's usual layout for a long selector: one compound per line.
    writeFileSync(
      resolve(root, 'app.css'),
      ':host(:is(\n    [data-x],\n    [data-y]\n  ))\n  > .a\n  > .b {\n  color: red;\n}\n',
    );
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        ...backend,
        jit: false,
        disableTypeChecking: true,
        tsconfig: resolve(root, 'tsconfig.json'),
      }),
    });
    const { code } = (await server.transformRequest('/app.ts'))!;

    // Each compound carries its scoping attribute and the child combinators survive.
    expect(code).toMatch(
      /\[_nghost-%COMP%\]:is\( *\[data-x\], *\[data-y\] *\) *> *\.a\[_ngcontent-%COMP%\] *> *\.b\[_ngcontent-%COMP%\]/,
    );
    // Never an attribute standing alone after a line break, which reads as a descendant.
    expect(code).not.toMatch(/\\n\[_ngcontent-%COMP%\]/);
  });

  it('preprocesses inline SCSS, external SCSS, and @use partial edits before ShadowCss', async () => {
    mkdirSync(tmp, { recursive: true });
    root = normalizePath(mkdtempSync(resolve(tmp, 'ngp-scss-')));
    writeFileSync(
      resolve(root, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: { strict: true, skipLibCheck: true, types: [] },
        files: ['app.ts'],
      }),
    );
    writeFileSync(
      resolve(root, '_tokens.scss'),
      '$accent: crimson;\n$ext-color: navy;\n',
    );
    writeFileSync(
      resolve(root, 'app.scss'),
      `@use './tokens';\n.ext { .inner { color: tokens.$ext-color; } }\n`,
    );
    writeFileSync(
      resolve(root, 'app.ts'),
      `import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  template: '<div class="card"><span class="ext"><b class="inner">Hi</b></span></div>',
  styleUrl: './app.scss',
  styles: [\`
    @use './tokens';
    .card {
      &:hover {
        color: tokens.$accent;
      }
    }
  \`],
})
export class App {}
`,
    );
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        ...backend,
        jit: false,
        inlineStylesExtension: 'scss',
        disableTypeChecking: true,
        tsconfig: resolve(root, 'tsconfig.json'),
      }),
    });
    const initial = (await server.transformRequest('/app.ts'))!;
    expect(initial.code).toMatch(
      /\.ext\[_ngcontent-%COMP%\]\s+\.inner\[_ngcontent-%COMP%\]/,
    );
    expect(initial.code).toContain('navy');
    expect(initial.code).toContain('.card[_ngcontent-%COMP%]:hover');
    expect(initial.code).toContain('crimson');
    expect(initial.code).not.toContain('$accent');
    expect(initial.code).not.toContain('@use');

    // Edit the shared Sass partial and trigger a hot update to verify partial invalidation.
    writeFileSync(
      resolve(root, '_tokens.scss'),
      '$accent: seagreen;\n$ext-color: teal;\n',
    );
    const compilerPlugin = server.config.plugins.find(
      (p) =>
        p.name === '@analogjs/vite-plugin-angular-ngp' ||
        p.name === '@analogjs/vite-plugin-angular',
    );
    if (
      compilerPlugin &&
      typeof compilerPlugin.handleHotUpdate === 'function'
    ) {
      await compilerPlugin.handleHotUpdate({
        file: resolve(root, '_tokens.scss'),
        modules: [],
        read: async () => readFileSync(resolve(root, '_tokens.scss'), 'utf-8'),
        server,
        timestamp: Date.now(),
      } as never);
    } else {
      await server.reloadModule(
        (await server.moduleGraph.getModuleByUrl('/app.ts'))!,
      );
    }
    const updated = (await server.transformRequest('/app.ts'))!;
    expect(updated.code).toContain('seagreen');
    expect(updated.code).toContain('teal');
  });
});

describe('NGP fileReplacements', () => {
  const repoNodeModules = resolve(
    import.meta.dirname,
    '../../../../node_modules',
  );
  let root: string | undefined;
  let server: ViteDevServer | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
    if (root) {
      rmSync(root, { recursive: true, force: true });
      root = undefined;
    }
  });

  function writeFiles(baseDir: string, files: Record<string, string>): void {
    for (const [relPath, content] of Object.entries(files)) {
      const fullPath = resolve(baseDir, relPath);
      mkdirSync(resolve(fullPath, '..'), { recursive: true });
      writeFileSync(fullPath, content);
    }
  }

  function createProject(files: Record<string, string>): string {
    root = normalizePath(
      realpathSync(mkdtempSync(resolve(tmpdir(), 'ngp-file-replacements-'))),
    );
    symlinkSync(repoNodeModules, resolve(root, 'node_modules'), 'junction');
    writeFiles(root, files);
    return root;
  }

  function createEnvProject(overrides?: {
    main?: string;
    envDev?: string;
    envProd?: string;
  }) {
    return createProject({
      'tsconfig.base.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
          paths: {
            '@acme/env': ['./libs/env/index.ts'],
          },
        },
      }),
      // Solution-style root tsconfig so out-of-program files fall back to an
      // inferred project without `paths` or `globals.d.ts` unless pulled in.
      'tsconfig.json': JSON.stringify({
        extends: './tsconfig.base.json',
        files: [],
        include: [],
        references: [{ path: './tsconfig.app.json' }],
      }),
      'tsconfig.app.json': JSON.stringify({
        extends: './tsconfig.base.json',
        files: ['src/main.ts'],
        include: ['src/**/*.d.ts'],
      }),
      'libs/env/index.ts': 'export interface AcmeEnv { apiUrl: string }\n',
      'src/globals.d.ts':
        'declare global {\n  interface Window {\n    __env: { apiUrl: string };\n  }\n}\nexport {};\n',
      'src/environments/environment.ts':
        overrides?.envDev ??
        'export const environment = { production: false, apiUrl: "http://localhost" };\n',
      'src/environments/environment.prod.ts':
        overrides?.envProd ??
        `import type { AcmeEnv } from '@acme/env';
export const environment: AcmeEnv & { production: boolean } = {
  production: true,
  apiUrl: window.__env.apiUrl,
};
`,
      'src/main.ts':
        overrides?.main ??
        `import { environment } from './environments/environment';
export const apiUrl: string = environment.apiUrl;
`,
    });
  }

  async function runBuildTransform(
    projectRoot: string,
    pluginOptions: PluginOptions,
    files: string[],
  ) {
    const config = await resolveConfig(
      {
        configFile: false,
        root: projectRoot,
        plugins: angular({
          compilation: 'ngp',
          jit: false,
          workspaceRoot: projectRoot,
          tsconfig: resolve(projectRoot, 'tsconfig.app.json'),
          ...pluginOptions,
        }),
      },
      'build',
    );
    const plugin = config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    const context = { addWatchFile: vi.fn() };
    const buildStart = (plugin.buildStart as any).bind(context);
    const transformHook = plugin.transform as any;
    const transform = (
      typeof transformHook === 'function'
        ? transformHook
        : transformHook.handler
    ).bind(context);
    const buildEnd = (plugin.buildEnd as any).bind(context);
    const closeBundle = (plugin.closeBundle as any).bind(context);

    const outputs = new Map<string, string>();
    try {
      await buildStart();
      for (const relPath of files) {
        const absPath = resolve(projectRoot, relPath);
        const result = await transform(readFileSync(absPath, 'utf-8'), absPath);
        outputs.set(relPath, result?.code ?? '');
      }
      await buildEnd();
      return outputs;
    } finally {
      await closeBundle();
    }
  }

  it.each(['tsgo', 'tsrs'] as const)(
    'type-checks an out-of-tsconfig replacement using paths and globals in build mode (%s)',
    async (typeChecker) => {
      const projectRoot = createEnvProject();

      await expect(
        runBuildTransform(
          projectRoot,
          {
            typeChecker,
            fileReplacements: [
              {
                replace: 'src/environments/environment.ts',
                with: 'src/environments/environment.prod.ts',
              },
            ],
          },
          ['src/environments/environment.prod.ts', 'src/main.ts'],
        ),
      ).resolves.toBeInstanceOf(Map);
    },
  );

  it.each(['tsgo', 'tsrs'] as const)(
    'type-checks an out-of-tsconfig replacement in dev mode (%s)',
    async (typeChecker) => {
      const projectRoot = createEnvProject();

      server = await createServer({
        configFile: false,
        root: projectRoot,
        logLevel: 'silent',
        server: { middlewareMode: true, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        plugins: angular({
          compilation: 'ngp',
          jit: false,
          workspaceRoot: projectRoot,
          tsconfig: resolve(projectRoot, 'tsconfig.app.json'),
          typeChecker,
          fileReplacements: [
            {
              replace: 'src/environments/environment.ts',
              with: 'src/environments/environment.prod.ts',
            },
          ],
        }),
      });

      const envResult = await server.transformRequest(
        '/src/environments/environment.ts',
      );
      expect(envResult?.code).toContain('window.__env.apiUrl');
      const mainResult = await server.transformRequest('/src/main.ts');
      expect(mainResult?.code).toContain('environment.apiUrl');
    },
  );

  it('reports real type errors inside the replacement file and mismatched consumers', async () => {
    const badProdRoot = createEnvProject({
      envProd: `import type { AcmeEnv } from '@acme/env';
export const environment: AcmeEnv = {
  apiUrl: 123,
};
`,
    });

    await expect(
      runBuildTransform(
        badProdRoot,
        {
          typeChecker: 'tsrs',
          fileReplacements: [
            {
              replace: 'src/environments/environment.ts',
              with: 'src/environments/environment.prod.ts',
            },
          ],
        },
        ['src/main.ts', 'src/environments/environment.prod.ts'],
      ),
    ).rejects.toThrow(/environment\.prod\.ts:.*TS2322/);

    rmSync(badProdRoot, { recursive: true, force: true });
    root = undefined;

    const mismatchRoot = createEnvProject({
      envProd: 'export const environment = { production: true };\n',
    });

    await expect(
      runBuildTransform(
        mismatchRoot,
        {
          typeChecker: 'tsrs',
          fileReplacements: [
            {
              replace: 'src/environments/environment.ts',
              with: 'src/environments/environment.prod.ts',
            },
          ],
        },
        ['src/main.ts', 'src/environments/environment.prod.ts'],
      ),
    ).rejects.toThrow(/main\.ts:.*TS2339.*apiUrl/);
  });

  it('compiles cross-directory @Component replacements with relative imports, templateUrl, and TCB relocation', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        files: [],
        include: [],
        references: [{ path: './tsconfig.app.json' }],
      }),
      'tsconfig.app.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/main.ts'],
      }),
      'src/banner/banner.ts': `import { Component } from '@angular/core';
@Component({ selector: 'app-banner', template: '<p>Dev</p>' })
export class BannerComponent {}
`,
      'src/alt-prod/helper.ts': 'export const PROD_LABEL = "Prod Banner";\n',
      'src/alt-prod/banner.prod.html': '<p>{{ label }}</p>\n',
      'src/alt-prod/banner.prod.ts': `import { Component } from '@angular/core';
import { PROD_LABEL } from './helper';
@Component({ selector: 'app-banner', templateUrl: './banner.prod.html' })
export class BannerComponent {
  readonly label = PROD_LABEL;
}
`,
      'src/main.ts': `import { Component } from '@angular/core';
import { BannerComponent } from './banner/banner';
@Component({
  selector: 'app-root',
  imports: [BannerComponent],
  template: '<app-banner />',
})
export class AppComponent {}
`,
    });

    // Put the replaced component first so build mode exercises TCB relocation
    // with the replacement file as `entries[0]`.
    const outputs = await runBuildTransform(
      projectRoot,
      {
        typeChecker: 'tsrs',
        fileReplacements: [
          {
            replace: 'src/banner/banner.ts',
            with: 'src/alt-prod/banner.prod.ts',
          },
        ],
      },
      ['src/alt-prod/banner.prod.ts', 'src/main.ts'],
    );

    const bannerJs = outputs.get('src/alt-prod/banner.prod.ts')!;
    expect(bannerJs).toContain('ɵcmp');
    expect(bannerJs).not.toContain('@Component(');
    expect(outputs.get('src/main.ts')).toContain('ɵcmp');
  });

  it('supports default exports, side-effect-only replacements, and dev export-shape changes', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        files: [],
        include: [],
        references: [{ path: './tsconfig.app.json' }],
      }),
      'tsconfig.app.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/main.ts'],
      }),
      'src/side-effect.ts': 'console.log("dev");\n',
      'src/side-effect.prod.ts': 'console.log("prod");\n',
      'src/env.ts':
        'export const label = "dev";\nexport default { production: false };\n',
      'src/env.prod.ts': 'export const label = "prod";\n',
      'src/main.ts': `import './side-effect';
import env, { label } from './env';
export const summary = \`\${label}:\${env.production}\`;
`,
    });

    server = await createServer({
      configFile: false,
      root: projectRoot,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        compilation: 'ngp',
        jit: false,
        workspaceRoot: projectRoot,
        tsconfig: resolve(projectRoot, 'tsconfig.app.json'),
        typeChecker: 'tsrs',
        fileReplacements: [
          { replace: 'src/side-effect.ts', with: 'src/side-effect.prod.ts' },
          { replace: 'src/env.ts', with: 'src/env.prod.ts' },
        ],
      }),
    });

    // Initially `env.prod.ts` lacks a default export, so importing default fails.
    await expect(server.transformRequest('/src/main.ts')).rejects.toThrow(
      /TS2613|TS1192|default export/,
    );

    // Add a default export to `env.prod.ts` and notify `watchChange`.
    const envProdPath = resolve(projectRoot, 'src/env.prod.ts');
    writeFileSync(
      envProdPath,
      'export const label = "prod";\nexport default { production: true };\n',
    );
    await server.environments.client.pluginContainer.watchChange(envProdPath, {
      event: 'update',
    });
    server.moduleGraph.invalidateAll();

    const mainResult = await server.transformRequest('/src/main.ts');
    expect(mainResult?.code).toContain('summary');
    const sideEffectResult = await server.transformRequest(
      '/src/side-effect.ts',
    );
    expect(sideEffectResult?.code).toContain('prod');
  });

  it.each(['tsgo', 'tsrs'] as const)(
    'compiles and type-checks a replaced @Component under a symlinked root with preserveSymlinks (%s)',
    async (typeChecker) => {
      root = normalizePath(
        realpathSync(mkdtempSync(resolve(tmpdir(), 'ngp-fr-symlink-'))),
      );
      const realRoot = resolve(root, 'real');
      const linkedRoot = resolve(root, 'linked');
      mkdirSync(realRoot, { recursive: true });
      symlinkSync(
        repoNodeModules,
        resolve(realRoot, 'node_modules'),
        'junction',
      );
      writeFiles(realRoot, {
        'tsconfig.json': JSON.stringify({
          files: [],
          include: [],
          references: [{ path: './tsconfig.app.json' }],
        }),
        'tsconfig.app.json': JSON.stringify({
          compilerOptions: {
            strict: true,
            skipLibCheck: true,
            target: 'ES2022',
            module: 'ES2022',
            moduleResolution: 'bundler',
            types: [],
          },
          files: ['src/main.ts'],
        }),
        'src/banner/banner.ts': `import { Component } from '@angular/core';
@Component({ selector: 'app-banner', template: '<p>Dev</p>' })
export class BannerComponent {}
`,
        'src/banner/banner.prod.ts': `import { Component } from '@angular/core';
@Component({ selector: 'app-banner', template: '<p>Prod</p>' })
export class BannerComponent {}
`,
        'src/main.ts': `import { Component } from '@angular/core';
import { BannerComponent } from './banner/banner';
@Component({
  selector: 'app-root',
  imports: [BannerComponent],
  template: '<app-banner />',
})
export class AppComponent {}
`,
      });
      symlinkSync(realRoot, linkedRoot, 'junction');

      server = await createServer({
        configFile: false,
        root: linkedRoot,
        resolve: { preserveSymlinks: true },
        logLevel: 'silent',
        server: { middlewareMode: true, ws: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        plugins: angular({
          compilation: 'ngp',
          jit: false,
          workspaceRoot: linkedRoot,
          tsconfig: resolve(linkedRoot, 'tsconfig.app.json'),
          typeChecker,
          fileReplacements: [
            {
              replace: 'src/banner/banner.ts',
              with: 'src/banner/banner.prod.ts',
            },
          ],
        }),
      });

      const bannerResult = await server.transformRequest(
        '/src/banner/banner.ts',
      );
      expect(bannerResult?.code).toContain('ɵcmp');
      expect(bannerResult?.code).toContain('Prod');
      expect(bannerResult?.code).not.toContain('@Component(');

      const mainResult = await server.transformRequest('/src/main.ts');
      expect(mainResult?.code).toContain('ɵcmp');
    },
  );

  it('does not apply SSR-only { replace, ssr } replacements to the client build', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        files: [],
        include: [],
        references: [{ path: './tsconfig.app.json' }],
      }),
      'tsconfig.app.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/main.ts'],
      }),
      'src/env.ts': 'export const clientOnly = "browser";\n',
      'src/env.ssr.ts': 'export const serverOnly = "node";\n',
      'src/main.ts': `import { clientOnly } from './env';
export const value: string = clientOnly;
`,
    });

    const outputs = await runBuildTransform(
      projectRoot,
      {
        typeChecker: 'tsrs',
        fileReplacements: [
          {
            replace: 'src/env.ts',
            ssr: 'src/env.ssr.ts',
          },
        ],
      },
      ['src/env.ts', 'src/main.ts'],
    );

    expect(outputs.get('src/env.ts')).toContain('browser');
    expect(outputs.get('src/main.ts')).toContain('clientOnly');
  });
});

describe('NGP preprocessor regressions', () => {
  const repoNodeModules = resolve(
    import.meta.dirname,
    '../../../../node_modules',
  );
  const roots: string[] = [];

  afterEach(() => {
    for (const dir of roots.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  function createProject(files: Record<string, string>): string {
    const projectRoot = normalizePath(
      realpathSync(mkdtempSync(resolve(tmpdir(), 'ngp-regressions-'))),
    );
    roots.push(projectRoot);
    symlinkSync(
      repoNodeModules,
      resolve(projectRoot, 'node_modules'),
      'junction',
    );
    for (const [relPath, content] of Object.entries(files)) {
      const fullPath = resolve(projectRoot, relPath);
      mkdirSync(resolve(fullPath, '..'), { recursive: true });
      writeFileSync(fullPath, content);
    }
    return projectRoot;
  }

  async function runBuildTransform(
    projectRoot: string,
    pluginOptions: PluginOptions,
    files: string[],
  ): Promise<Map<string, string>> {
    const config = await resolveConfig(
      {
        configFile: false,
        root: projectRoot,
        plugins: angular({
          compilation: 'ngp',
          jit: false,
          workspaceRoot: projectRoot,
          tsconfig: resolve(projectRoot, 'tsconfig.json'),
          ...pluginOptions,
        }),
      },
      'build',
    );
    const plugin = config.plugins.find(
      ({ name }) => name === '@analogjs/vite-plugin-angular-ngp',
    );
    if (!plugin) {
      throw new Error('Missing @analogjs/vite-plugin-angular-ngp plugin');
    }
    const context = { addWatchFile: vi.fn() };
    type HookFn = (...args: string[]) => Promise<{ code?: string } | void>;
    const extract = (hook: unknown): HookFn => {
      const fn =
        typeof hook === 'function'
          ? hook
          : (hook as { handler: (...args: unknown[]) => unknown }).handler;
      return fn.bind(context) as HookFn;
    };
    const buildStart = extract(plugin.buildStart);
    const transform = extract(plugin.transform);
    const buildEnd = extract(plugin.buildEnd);
    const closeBundle = extract(plugin.closeBundle);

    const outputs = new Map<string, string>();
    try {
      await buildStart();
      for (const relPath of files) {
        const absPath = resolve(projectRoot, relPath);
        const result = await transform(readFileSync(absPath, 'utf-8'), absPath);
        outputs.set(relPath, result?.code ?? '');
      }
      await buildEnd();
      return outputs;
    } finally {
      await closeBundle();
    }
  }

  it('emits ɵɵControlFeature for directives and components with ɵngControlCreate', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/controls.ts'],
      }),
      'src/controls.ts': `import { Component, Directive, Input } from '@angular/core';

interface ControlDirectiveHost<T extends string | null = null> {
  readonly __passThrough?: T;
}

@Directive({ selector: '[formField]' })
export class FormFieldDir {
  @Input() formField: unknown;
  ɵngControlCreate(_host: ControlDirectiveHost<'formField'>): void {}
}

@Directive({ selector: '[formControl]' })
export class FormControlDir {
  ɵngControlCreate(_host: ControlDirectiveHost): void {}
}

@Component({ selector: 'ctrl-cmp', template: '' })
export class ControlCmp {
  ɵngControlCreate(_host: ControlDirectiveHost<'value'>): void {}
}

@Directive({ selector: '[staticOnly]' })
export class StaticOnlyDir {
  static ɵngControlCreate(_host: ControlDirectiveHost<'formField'>): void {}
}

@Directive({ selector: '[plain]' })
export class PlainDir {}
`,
    });

    const outputs = await runBuildTransform(
      projectRoot,
      { disableTypeChecking: true },
      ['src/controls.ts'],
    );
    const code = outputs.get('src/controls.ts') ?? '';

    expect(code).toMatch(/ɵɵControlFeature\(["']formField["']\)/);
    expect(code).toContain('ɵɵControlFeature(null)');
    expect(code).toMatch(/ɵɵControlFeature\(["']value["']\)/);

    const staticStart = code.indexOf('class StaticOnlyDir');
    expect(staticStart).toBeGreaterThan(-1);
    expect(code.slice(staticStart)).not.toContain('ɵɵControlFeature');
  });

  it('resolves aliased named and default hostDirectives from .d.ts declarations', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/consumer.ts'],
        angularCompilerOptions: {
          strictTemplates: true,
        },
      }),
      'src/leaf.d.ts': `import * as i0 from '@angular/core';

export declare class LeafHostDir {
  leafIn: number;
  leafOut: i0.EventEmitter<string>;
  static ɵfac: i0.ɵɵFactoryDeclaration<LeafHostDir, never>;
  static ɵdir: i0.ɵɵDirectiveDeclaration<
    LeafHostDir,
    never,
    never,
    { leafIn: { alias: 'leafIn'; required: false } },
    { leafOut: 'leafOut' },
    never,
    never,
    true,
    never
  >;
}
`,
      'src/default_host.d.ts': `import * as i0 from '@angular/core';

declare class DefaultHostDir {
  defaultIn: boolean;
  defaultOut: i0.EventEmitter<number>;
  static ɵfac: i0.ɵɵFactoryDeclaration<DefaultHostDir, never>;
  static ɵdir: i0.ɵɵDirectiveDeclaration<
    DefaultHostDir,
    never,
    never,
    { defaultIn: { alias: 'defaultIn'; required: false } },
    { defaultOut: 'defaultOut' },
    never,
    never,
    true,
    never
  >;
}

export default DefaultHostDir;
`,
      'src/producer.d.ts': `import * as i0 from '@angular/core';
import { LeafHostDir as RenamedLeafHost } from './leaf';
import DefaultHostDir from './default_host';

export declare class ProducerDir {
  static ɵfac: i0.ɵɵFactoryDeclaration<ProducerDir, never>;
  static ɵdir: i0.ɵɵDirectiveDeclaration<
    ProducerDir,
    '[producer]',
    never,
    {},
    {},
    never,
    never,
    true,
    [
      {
        directive: typeof RenamedLeafHost;
        inputs: { leafIn: 'leafIn' };
        outputs: { leafOut: 'leafOut' };
      },
      {
        directive: typeof DefaultHostDir;
        inputs: { defaultIn: 'defaultIn' };
        outputs: { defaultOut: 'defaultOut' };
      },
    ]
  >;
}
`,
      'src/consumer.ts': `import { Component } from '@angular/core';
import { ProducerDir } from './producer';

@Component({
  selector: 'consumer-cmp',
  imports: [ProducerDir],
  template:
    '<div producer [leafIn]="42" (leafOut)="onLeaf($event)" [defaultIn]="true" (defaultOut)="onDefault($event)"></div>',
})
export class ConsumerCmp {
  onLeaf(_val: string): void {}
  onDefault(_val: number): void {}
}
`,
    });

    const outputs = await runBuildTransform(
      projectRoot,
      { typeChecker: 'tsrs' },
      ['src/consumer.ts'],
    );
    const code = outputs.get('src/consumer.ts') ?? '';

    expect(code).toContain('ɵcmp');
    expect(code).not.toContain('@Component(');
  });

  it('reports NG3004 diagnostic instead of crashing when an NgModule exports an unexported .d.ts class', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/consumer.ts'],
        angularCompilerOptions: {
          strictTemplates: true,
        },
      }),
      'src/producer.d.ts': `import * as i0 from '@angular/core';

declare class UnexportedCmp {
  static ɵfac: i0.ɵɵFactoryDeclaration<UnexportedCmp, never>;
  static ɵcmp: i0.ɵɵComponentDeclaration<
    UnexportedCmp,
    'unexp-cmp',
    never,
    {},
    {},
    never,
    never,
    false,
    never
  >;
}

export declare class ProducerModule {
  static ɵfac: i0.ɵɵFactoryDeclaration<ProducerModule, never>;
  static ɵmod: i0.ɵɵNgModuleDeclaration<
    ProducerModule,
    [typeof UnexportedCmp],
    never,
    [typeof UnexportedCmp]
  >;
  static ɵinj: i0.ɵɵInjectorDeclaration<ProducerModule>;
}
export {};
`,
      'src/consumer.ts': `import { Component } from '@angular/core';
import { ProducerModule } from './producer';

@Component({
  selector: 'consumer-cmp',
  imports: [ProducerModule],
  template: '<unexp-cmp></unexp-cmp>',
})
export class ConsumerCmp {}
`,
    });

    await expect(
      runBuildTransform(projectRoot, { disableTypeChecking: true }, [
        'src/consumer.ts',
      ]),
    ).rejects.toThrow(/Unable to import symbol UnexportedCmp.*not exported/);
  });

  it('normalizes experimental-local compilationMode to match local mode', async () => {
    const compileWithMode = async (
      compilationMode: 'local' | 'experimental-local',
    ): Promise<string> => {
      const projectRoot = createProject({
        'tsconfig.json': JSON.stringify({
          compilerOptions: {
            strict: true,
            skipLibCheck: true,
            target: 'ES2022',
            module: 'ES2022',
            moduleResolution: 'bundler',
            types: [],
          },
          files: ['src/app.ts'],
          angularCompilerOptions: {
            compilationMode,
          },
        }),
        'src/child.ts': `import { Component } from '@angular/core';

@Component({
  selector: 'app-child',
  template: 'hi',
})
export class ChildCmp {}
`,
        'src/app.ts': `import { Component } from '@angular/core';
import { ChildCmp } from './child';

@Component({
  selector: 'app-root',
  imports: [ChildCmp],
  template: '<app-child></app-child>',
})
export class AppCmp {}
`,
      });

      const outputs = await runBuildTransform(
        projectRoot,
        { disableTypeChecking: true },
        ['src/app.ts'],
      );
      return outputs.get('src/app.ts') ?? '';
    };

    const localCode = await compileWithMode('local');
    const experimentalLocalCode = await compileWithMode('experimental-local');

    expect(localCode).toContain('ɵɵgetComponentDepsFactory');
    expect(experimentalLocalCode).toContain('ɵɵgetComponentDepsFactory');
    expect(experimentalLocalCode).toBe(localCode);
  });

  it('compiles a newly added source-format module requested before watchChange', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        include: ['src/**/*.ts'],
      }),
      'src/initial.custom': `import { Component } from '@angular/core';
@Component({ selector: 'app-initial', template: '<p>Initial</p>' })
export class InitialCmp {}
`,
    });

    const plugins = angular({
      compilation: 'ngp',
      jit: false,
      disableTypeChecking: true,
      workspaceRoot: projectRoot,
      tsconfig: resolve(projectRoot, 'tsconfig.json'),
    });
    findNgpCompileApi(plugins)!.registerSourceFormat({
      name: 'custom',
      test: (path) => path.endsWith('.custom'),
      include: '**/*.custom',
      toScanSource: (code) => code,
      async lower(code) {
        return {
          code,
          mapToSource: (map) =>
            typeof map === 'string' ? JSON.parse(map) : map,
          toSourceLocation: (line, column) => ({ line, column }),
        };
      },
    });

    const devServer = await createServer({
      configFile: false,
      root: projectRoot,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins,
    });
    try {
      const initial = await devServer.transformRequest('/src/initial.custom');
      expect(initial?.code).toContain('ɵɵdefineComponent');

      writeFileSync(
        resolve(projectRoot, 'src/later.custom'),
        `import { Component } from '@angular/core';
@Component({ selector: 'app-later', template: '<p>Later</p>' })
export class LaterCmp {}
`,
      );

      const later = await devServer.transformRequest('/src/later.custom');
      expect(later?.code).toContain('ɵɵdefineComponent');
    } finally {
      await devServer.close();
    }
  });

  it('detects ɵNgFieldDirective from declaration-merged interfaces in .d.ts and .ts files', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: [
          'src/app.ts',
          'src/source_app.ts',
          'src/local_field.ts',
          'src/forms.d.ts',
          'src/lib.d.ts',
        ],
        angularCompilerOptions: {
          strictTemplates: true,
        },
      }),
      'src/forms.d.ts': `import * as i0 from '@angular/core';
declare const ɵNgFieldDirective: unique symbol;
export declare class FormField<T> {
  readonly formField: i0.InputSignal<T>;
  static ɵfac: i0.ɵɵFactoryDeclaration<FormField<any>, never>;
  static ɵdir: i0.ɵɵDirectiveDeclaration<
    FormField<any>,
    '[formField]',
    never,
    { formField: { alias: 'formField'; required: true; isSignal: true } },
    {},
    never,
    never,
    true,
    never
  >;
}
export interface FormField<T> {
  readonly [ɵNgFieldDirective]: true;
}
`,
      'src/local_field.ts': `import { Directive, input } from '@angular/core';
export const ɵNgFieldDirective: unique symbol = Symbol();
@Directive({ selector: '[formField]' })
export class FormField<T> {
  readonly formField = input.required<T>();
}
export interface FormField<T> {
  readonly [ɵNgFieldDirective]: true;
}
`,
      'src/lib.d.ts': `import * as i0 from '@angular/core';
export declare class MyFieldComponent {
  readonly value: i0.ModelSignal<string>;
  static ɵfac: i0.ɵɵFactoryDeclaration<MyFieldComponent, never>;
  static ɵcmp: i0.ɵɵComponentDeclaration<
    MyFieldComponent,
    'my-field',
    never,
    { value: { alias: 'value'; required: true; isSignal: true } },
    { value: 'valueChange' },
    never,
    never,
    true,
    never
  >;
}
`,
      'src/source_app.ts': `import { Component } from '@angular/core';
import { FormField } from './local_field';
import { MyFieldComponent } from './lib';

@Component({
  selector: 'my-source-form',
  imports: [FormField, MyFieldComponent],
  template: '<my-field [formField]="name" />',
})
export class MySourceFormComponent {
  name = '';
}
`,
      'src/app.ts': `import { Component } from '@angular/core';
import { FormField } from './forms';
import { MyFieldComponent } from './lib';

@Component({
  selector: 'my-form',
  imports: [FormField, MyFieldComponent],
  template: '<my-field [formField]="name" />',
})
export class MyFormComponent {
  name = '';
}
`,
    });

    const outputs = await runBuildTransform(
      projectRoot,
      { disableTypeChecking: true },
      ['src/local_field.ts', 'src/source_app.ts', 'src/app.ts'],
    );
    const dtsFormCode = outputs.get('src/app.ts') ?? '';
    const sourceFormCode = outputs.get('src/source_app.ts') ?? '';

    expect(dtsFormCode).toContain('ɵcmp');
    expect(dtsFormCode).not.toContain('@Component(');
    expect(sourceFormCode).toContain('ɵcmp');
    expect(sourceFormCode).not.toContain('@Component(');
  });

  it('parses template division after postfix increment and decrement operators', async () => {
    const projectRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/app.ts'],
      }),
      'src/app.ts': `import { Component } from '@angular/core';

@Component({
  selector: 'app-counter',
  template:
    '<button (click)="total = count++ / 2">Inc</button>' +
    '<button (click)="total = count-- / 2">Dec</button>',
})
export class CounterCmp {
  count = 4;
  total = 0;
}
`,
    });

    const outputs = await runBuildTransform(
      projectRoot,
      { disableTypeChecking: true },
      ['src/app.ts'],
    );
    const code = outputs.get('src/app.ts') ?? '';

    expect(code).toContain('ɵcmp');
    expect(code).toContain('count++ / 2');
    expect(code).toContain('count-- / 2');
  });

  it('reports NG1006, NG1005, and NG5001 decorator diagnostics with ngtsc parity', async () => {
    const duplicateDecoratorRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/dup.ts'],
      }),
      'src/dup.ts': `import { Component } from '@angular/core';

@Component({ selector: 'dup-a', template: '' })
@Component({ selector: 'dup-b', template: '' })
export class DupCmp {}
`,
    });

    await expect(
      runBuildTransform(duplicateDecoratorRoot, { disableTypeChecking: true }, [
        'src/dup.ts',
      ]),
    ).rejects.toThrow(
      /Cannot apply @Component decorator more than once on the same class/,
    );

    const hostBindingMethodRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/hb-method.ts'],
      }),
      'src/hb-method.ts': `import { Directive, HostBinding } from '@angular/core';

@Directive({ selector: '[hbMethod]' })
export class HbMethodDir {
  @HostBinding('class.active')
  isActive(): boolean {
    return true;
  }
}
`,
    });

    await expect(
      runBuildTransform(hostBindingMethodRoot, { disableTypeChecking: true }, [
        'src/hb-method.ts',
      ]),
    ).rejects.toThrow(/NG1005|@HostBinding/);

    const hostBindingBracketRoot = createProject({
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          types: [],
        },
        files: ['src/hb-bracket.ts'],
      }),
      'src/hb-bracket.ts': `import { Directive, HostBinding } from '@angular/core';

@Directive({ selector: '[hbBracket]' })
export class HbBracketDir {
  @HostBinding('[class.active]')
  isActive = true;
}
`,
    });

    await expect(
      runBuildTransform(hostBindingBracketRoot, { disableTypeChecking: true }, [
        'src/hb-bracket.ts',
      ]),
    ).rejects.toThrow(/NG5001|\[class\.active\]/);
  });
});
