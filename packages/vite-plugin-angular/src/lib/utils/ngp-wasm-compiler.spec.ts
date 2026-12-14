import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import {
  createServer,
  normalizePath,
  resolveConfig,
  type ViteDevServer,
} from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { angular } from '../angular-vite-plugin.js';
import { createNgpHostFs, fromWasmPath, toWasmPath } from './ngp-host-fs.js';
import {
  createWasmCompilerBackend,
  type NgpStyleTransformRequest,
  type NgpStyleTransformResult,
  type NgpWasmCompileResponse,
  type NgpWasmCompiler,
} from './ngp-wasm-compiler.js';

function createTempDir(prefix: string): string {
  return normalizePath(realpathSync(mkdtempSync(resolve(tmpdir(), prefix))));
}

describe('createWasmCompilerBackend', () => {
  let root: string | undefined;
  let server: ViteDevServer | undefined;

  afterEach(async () => {
    vi.unstubAllEnvs();
    await server?.close();
    server = undefined;
    if (root) {
      rmSync(root, { recursive: true, force: true });
      root = undefined;
    }
  });

  it('preprocesses inline, external, and external-template styles and maps partial invalidations to owning TS files without wildcard invalidation', async () => {
    root = createTempDir('ngp-wasm-styles-');
    const tokensPath = `${root}/_tokens.scss`;
    const linkedPath = `${root}/linked.scss`;
    const extPath = `${root}/app.scss`;
    const htmlPath = `${root}/app.html`;
    const tsPath = `${root}/app.ts`;
    const otherTsPath = `${root}/other.ts`;
    const tsconfigPath = `${root}/tsconfig.json`;

    writeFileSync(tokensPath, '$accent: crimson;\n$link-color: navy;\n');
    writeFileSync(
      extPath,
      `@use './tokens';\n.ext { color: tokens.$accent; }\n`,
    );
    writeFileSync(
      linkedPath,
      `@use './tokens';\n.linked { color: tokens.$link-color; }\n`,
    );
    writeFileSync(
      htmlPath,
      `<link rel="stylesheet" href="./linked.scss"><style>@use './tokens'; .tpl { color: tokens.$accent; }</style><div class="ext"></div>`,
    );
    writeFileSync(tsPath, 'export class App {}\n');
    writeFileSync(otherTsPath, 'export class Other {}\n');
    writeFileSync(tsconfigPath, '{}');

    const viteConfig = await resolveConfig(
      { configFile: false, root, logLevel: 'silent' },
      'serve',
    );
    const dependents = new Map<string, Set<string>>();
    const watchedFiles: string[] = [];
    const invalidatedCalls: { filePath: string; updateType: number }[][] = [];
    let transformStyle!: (
      requests: readonly NgpStyleTransformRequest[],
    ) => Promise<NgpStyleTransformResult[]>;
    let lastTransformed: NgpStyleTransformResult[] = [];

    const stubCompiler: NgpWasmCompiler = {
      async compile(): Promise<NgpWasmCompileResponse> {
        lastTransformed = await transformStyle([
          {
            containingFile: tsPath,
            className: 'App',
            index: 0,
            origin: 'external',
            resourcePath: extPath,
            data: `@use './tokens';\n.ext { color: tokens.$accent; }\n`,
          },
          {
            containingFile: htmlPath,
            className: 'App',
            index: 0,
            origin: 'external',
            resourcePath: linkedPath,
            data: `@use './tokens';\n.linked { color: tokens.$link-color; }\n`,
          },
          {
            containingFile: tsPath,
            className: 'App',
            index: 0,
            origin: 'component',
            data: `@use './tokens';\n:host(:is(\n  [data-a],\n  [data-b]\n)) { color: tokens.$accent; }`,
          },
          {
            containingFile: htmlPath,
            className: 'App',
            index: 0,
            origin: 'template',
            data: `@use './tokens';\n.tpl { color: tokens.$accent; }`,
          },
        ]);
        return {
          files: [
            {
              filePath: tsPath,
              code: `export class App { /* ${JSON.stringify(lastTransformed)} */ }`,
              templateTargets: [{ className: 'App' }],
              classes: [
                {
                  className: 'App',
                  templateUrlResolvedPath: htmlPath,
                  styleUrls: [{ resolvedPath: extPath, url: './app.scss' }],
                },
              ],
            },
            {
              filePath: otherTsPath,
              code: 'export class Other {}',
              classes: [],
            },
          ],
          emitFilter: {
            emitAll: true,
            emitted: [],
            needsEmit: [tsPath, otherTsPath],
          },
        };
      },
      async emitHmrUpdateModule() {
        return null;
      },
      updateFileContent() {
        return [];
      },
      invalidateFiles(updates) {
        invalidatedCalls.push([...updates]);
        return updates.map((u) => u.filePath);
      },
      recordSuccessfulEmit() {},
      getTsFileForTemplate(ref) {
        return ref === htmlPath
          ? [{ tsFilePath: tsPath, className: 'App' }]
          : null;
      },
      close() {},
    };

    const backend = await createWasmCompilerBackend({
      createCompiler: async (opts) => {
        const host = opts['host'] as {
          transformStyle: typeof transformStyle;
        };
        transformStyle = host.transformStyle;
        return stubCompiler;
      },
      tsconfig: tsconfigPath,
      angularOptions: {},
      enableHmr: true,
      inlineStylesExtension: 'scss',
      hostFs: createNgpHostFs(),
      toAnalyzerPath: (p) => p,
      fromAnalyzerPath: normalizePath,
      getViteConfig: () => viteConfig,
      getStylePreprocessor: () => undefined,
      dependents,
      toDepKey: normalizePath,
      onWatchFile: (p) => watchedFiles.push(p),
      fileChangedType: 2,
    });

    for await (const _chunk of backend.compiler.analyzeOptimized()) {
      // consume initial compile
    }

    // All 4 stylesheets preprocessed with Sass + whitespace normalization.
    expect(lastTransformed).toHaveLength(4);
    expect((lastTransformed[0] as { code: string }).code).toContain('crimson');
    expect((lastTransformed[1] as { code: string }).code).toContain('navy');
    expect((lastTransformed[2] as { code: string }).code).toContain(
      ':host(:is([data-a], [data-b]))',
    );
    expect((lastTransformed[3] as { code: string }).code).toContain('crimson');

    // External-template `<style>` and `<link>` deps resolve to owning `app.ts`, not `app.html`.
    expect([...(dependents.get(tokensPath) ?? [])]).toEqual([tsPath]);
    expect([...(dependents.get(linkedPath) ?? [])]).toEqual([tsPath]);
    expect(backend.getStyleDeps(tsPath)?.has(tokensPath)).toBe(true);
    expect(backend.getStyleDeps(tsPath)?.has(linkedPath)).toBe(true);
    expect(watchedFiles).toContain(tokensPath);
    expect(watchedFiles).toContain(linkedPath);

    // Invalidating the Sass partial sends ONLY the owning `app.ts` to Rust (never `_tokens.scss`).
    await backend.analyzer.invalidateFiles([
      { filePath: tokensPath, updateType: 2 },
    ]);
    expect(invalidatedCalls.at(-1)).toEqual([
      { filePath: tsPath, updateType: 2 },
    ]);

    // Invalidating a direct `<link>` stylesheet sends both the stylesheet and its owning `app.ts`.
    await backend.analyzer.invalidateFiles([
      { filePath: linkedPath, updateType: 2 },
    ]);
    expect(invalidatedCalls.at(-1)).toEqual([
      { filePath: linkedPath, updateType: 2 },
      { filePath: tsPath, updateType: 2 },
    ]);

    backend.analyzer.close();
  });

  it('filters delta chunks with emitFilter and records successful emits', async () => {
    root = createTempDir('ngp-wasm-delta-');
    const aPath = `${root}/a.ts`;
    const bPath = `${root}/b.ts`;
    const tsconfigPath = `${root}/tsconfig.json`;
    writeFileSync(aPath, 'export class A {}');
    writeFileSync(bPath, 'export class B {}');
    writeFileSync(tsconfigPath, '{}');

    const viteConfig = await resolveConfig(
      { configFile: false, root, logLevel: 'silent' },
      'serve',
    );
    const recordedEmits: string[][] = [];
    let pass = 0;

    const stubCompiler: NgpWasmCompiler = {
      async compile(): Promise<NgpWasmCompileResponse> {
        pass++;
        if (pass === 1) {
          return {
            files: [
              { filePath: aPath, code: 'export class A { v = 1; }' },
              { filePath: bPath, code: 'export class B { v = 1; }' },
            ],
            emitFilter: {
              emitAll: true,
              emitted: [],
              needsEmit: [aPath, bPath],
            },
          };
        }
        if (pass === 2) {
          return {
            files: [
              { filePath: aPath, code: 'export class A { v = 2; }' },
              { filePath: bPath, code: 'export class B { v = 1; }' },
            ],
            emitFilter: {
              emitAll: false,
              emitted: [aPath, bPath],
              needsEmit: [aPath],
            },
          };
        }
        return {
          files: [
            { filePath: aPath, code: 'export class A { v = 2; }' },
            { filePath: bPath, code: 'export class B { v = 1; }' },
          ],
          emitFilter: {
            emitAll: true,
            emitted: [],
            needsEmit: [aPath, bPath],
          },
        };
      },
      async emitHmrUpdateModule() {
        return null;
      },
      updateFileContent: () => [],
      invalidateFiles: () => [],
      recordSuccessfulEmit(files) {
        recordedEmits.push([...files]);
      },
      close() {},
    };

    const backend = await createWasmCompilerBackend({
      createCompiler: async () => stubCompiler,
      tsconfig: tsconfigPath,
      angularOptions: {},
      enableHmr: false,
      inlineStylesExtension: 'css',
      hostFs: createNgpHostFs(),
      toAnalyzerPath: (p) => p,
      fromAnalyzerPath: normalizePath,
      getViteConfig: () => viteConfig,
      getStylePreprocessor: () => undefined,
      dependents: new Map(),
      toDepKey: normalizePath,
      onWatchFile: () => {},
      fileChangedType: 2,
    });

    const initialFiles: string[] = [];
    for await (const chunk of backend.compiler.analyzeOptimized()) {
      initialFiles.push(...chunk.files.map((f) => f.filePath));
    }
    expect(initialFiles).toEqual([aPath, bPath]);
    expect(recordedEmits[0]).toEqual([aPath, bPath]);

    // Delta pass with `emitAll: false` only yields the changed file `a.ts`.
    const deltaFiles: string[] = [];
    for await (const chunk of backend.compiler.analyzeOptimizedDelta()) {
      deltaFiles.push(...chunk.files.map((f) => f.filePath));
    }
    expect(deltaFiles).toEqual([aPath]);
    expect(recordedEmits[1]).toEqual([aPath, bPath]);

    // Delta pass with `emitAll: true` (e.g. `.d.ts` baseline reset) yields all files.
    const resetFiles: string[] = [];
    for await (const chunk of backend.compiler.analyzeOptimizedDelta()) {
      resetFiles.push(...chunk.files.map((f) => f.filePath));
    }
    expect(resetFiles).toEqual([aPath, bPath]);

    backend.analyzer.close();
  });

  it('prunes removed style partials on recompile and watches newly added partials during HMR', async () => {
    root = createTempDir('ngp-wasm-prune-');
    const oldPartial = `${root}/_old.scss`;
    const newPartial = `${root}/_new.scss`;
    const hmrPartial = `${root}/_hmr.scss`;
    const tsPath = `${root}/app.ts`;
    const tsconfigPath = `${root}/tsconfig.json`;

    writeFileSync(oldPartial, '$c: red;\n');
    writeFileSync(newPartial, '$c: green;\n');
    writeFileSync(hmrPartial, '$c: blue;\n');
    writeFileSync(tsPath, 'export class App {}\n');
    writeFileSync(tsconfigPath, '{}');

    const viteConfig = await resolveConfig(
      { configFile: false, root, logLevel: 'silent' },
      'serve',
    );
    const dependents = new Map<string, Set<string>>();
    const watchedFiles: string[] = [];
    let transformStyle!: (
      requests: readonly NgpStyleTransformRequest[],
    ) => Promise<NgpStyleTransformResult[]>;
    let activeImport = './old';

    const stubCompiler: NgpWasmCompiler = {
      async compile(): Promise<NgpWasmCompileResponse> {
        await transformStyle([
          {
            containingFile: tsPath,
            className: 'App',
            index: 0,
            origin: 'component',
            data: `@use '${activeImport}'; .a { color: ${activeImport === './old' ? 'old' : 'new'}.$c; }`,
          },
        ]);
        return {
          files: [
            {
              filePath: tsPath,
              code: `export class App { /* ${activeImport} */ }`,
              templateTargets: [{ className: 'App' }],
              classes: [{ className: 'App' }],
            },
          ],
          emitFilter: {
            emitAll: false,
            emitted: [],
            needsEmit: [tsPath],
          },
        };
      },
      async emitHmrUpdateModule() {
        await transformStyle([
          {
            containingFile: tsPath,
            className: 'App',
            index: 0,
            origin: 'component',
            data: `@use './hmr'; .a { color: hmr.$c; }`,
          },
        ]);
        return 'export default function App_UpdateMetadata() {}';
      },
      updateFileContent: () => [tsPath],
      invalidateFiles: () => [tsPath],
      recordSuccessfulEmit: () => {},
      close() {},
    };

    const backend = await createWasmCompilerBackend({
      createCompiler: async (opts) => {
        transformStyle = (
          opts['host'] as { transformStyle: typeof transformStyle }
        ).transformStyle;
        return stubCompiler;
      },
      tsconfig: tsconfigPath,
      angularOptions: {},
      enableHmr: true,
      inlineStylesExtension: 'scss',
      hostFs: createNgpHostFs(),
      toAnalyzerPath: (p) => p,
      fromAnalyzerPath: normalizePath,
      getViteConfig: () => viteConfig,
      getStylePreprocessor: () => undefined,
      dependents,
      toDepKey: normalizePath,
      onWatchFile: (p) => watchedFiles.push(p),
      fileChangedType: 2,
    });

    for await (const _chunk of backend.compiler.analyzeOptimized()) {
      // initial compile uses _old.scss
    }
    expect(dependents.has(oldPartial)).toBe(true);
    expect(backend.getStyleDeps(tsPath)?.has(oldPartial)).toBe(true);

    // Swap to _new.scss and recompile: _old.scss should be pruned.
    activeImport = './new';
    await backend.analyzer.invalidateFiles([
      { filePath: tsPath, updateType: 2 },
    ]);
    for await (const _chunk of backend.compiler.analyzeOptimizedDelta()) {
      // delta compile uses _new.scss
    }
    expect(dependents.has(oldPartial)).toBe(false);
    expect(backend.getStyleDeps(tsPath)?.has(oldPartial)).toBe(false);
    expect(dependents.get(newPartial)?.has(tsPath)).toBe(true);
    expect(watchedFiles).toContain(newPartial);

    // HMR update introducing _hmr.scss immediately registers & watches it.
    const hmrTarget = Object.assign(
      Object.create(Object.getPrototypeOf(backend.compiler)),
      backend.compiler,
      { hmrUpdateTarget: 'App' },
    );
    const hmrRes = await hmrTarget.processFile(
      tsPath,
      'export class App {}\n',
      { filePath: tsPath, classes: [] },
      undefined,
    );
    expect(hmrRes.hmrUpdateModule).toContain('App_UpdateMetadata');
    expect(dependents.get(hmrPartial)?.has(tsPath)).toBe(true);
    expect(watchedFiles).toContain(hmrPartial);

    backend.analyzer.close();
  });

  it('normalizes WASM source map paths and populates sourcesContent when requested', async () => {
    root = createTempDir('ngp-wasm-map-');
    const tsconfigPath = `${root}/tsconfig.json`;
    writeFileSync(tsconfigPath, '{}');

    const viteConfig = await resolveConfig(
      { configFile: false, root, logLevel: 'silent' },
      'serve',
    );
    const wasmFilePath = '/D:/project/src/app.ts';
    const hostFilePath = fromWasmPath(wasmFilePath);
    const originalSource = 'export class App { value = 1; }\n';

    const backend = await createWasmCompilerBackend({
      createCompiler: async () => ({
        async compile() {
          return {
            files: [
              {
                filePath: wasmFilePath,
                code: originalSource,
                sourceMapJson: JSON.stringify({
                  version: 3,
                  sources: [wasmFilePath],
                  names: [],
                  mappings: 'AAAA',
                }),
              },
            ],
          };
        },
        emitHmrUpdateModule: async () => null,
        updateFileContent: () => [],
        invalidateFiles: () => [],
        close() {},
      }),
      tsconfig: tsconfigPath,
      angularOptions: {},
      enableHmr: false,
      inlineStylesExtension: 'css',
      hostFs: createNgpHostFs(),
      toAnalyzerPath: toWasmPath,
      fromAnalyzerPath: fromWasmPath,
      getViteConfig: () => viteConfig,
      getStylePreprocessor: () => undefined,
      dependents: new Map(),
      toDepKey: normalizePath,
      onWatchFile: () => {},
      fileChangedType: 2,
    });

    for await (const _chunk of backend.compiler.analyzeOptimized()) {
      // consume compile
    }
    const result = await backend.compiler.processFile(
      wasmFilePath,
      originalSource,
      { filePath: wasmFilePath, classes: [] },
      undefined,
    );
    const map = result.magicString.generateMap({
      source: hostFilePath,
      includeContent: true,
      hires: true,
    }) as unknown as { sources: string[]; sourcesContent?: string[] };

    expect(map.sources).toEqual(['D:/project/src/app.ts']);
    expect(map.sourcesContent).toEqual([originalSource]);

    backend.analyzer.close();
  });

  it('wires createCompiler end-to-end through ngpCompilePlugin when ANALOG_NGP_COMPILER exposes it', async () => {
    root = createTempDir('ngp-wasm-e2e-');
    const compilerModulePath = resolve(root, 'mock-wasm-compiler.mjs');
    const tokensPath = resolve(root, '_tokens.scss');
    const appPath = resolve(root, 'app.ts');
    const tsconfigPath = resolve(root, 'tsconfig.json');

    mkdirSync(root, { recursive: true });
    writeFileSync(
      tsconfigPath,
      JSON.stringify({
        compilerOptions: { strict: true, skipLibCheck: true, types: [] },
        files: ['app.ts'],
      }),
    );
    writeFileSync(tokensPath, '$accent: crimson;\n');
    writeFileSync(appPath, `export class App { static style = ''; }\n`);
    writeFileSync(
      compilerModulePath,
      `
export async function createCompiler(options) {
  let compiledCss = '';
  const appFile = ${JSON.stringify(toWasmPath(appPath))};
  const runCompile = async () => {
    const [res] = await options.host.transformStyle([
      {
        containingFile: appFile,
        className: 'App',
        index: 0,
        origin: 'component',
        data: "@use './tokens'; .card { color: tokens.$accent; }",
      },
    ]);
    compiledCss = res?.code ?? '';
    return {
      files: [
        {
          filePath: appFile,
          code: 'export class App { static styles = [' + JSON.stringify(compiledCss) + ']; }\\n',
          templateTargets: [{ className: 'App' }],
          classes: [{ className: 'App' }],
        },
      ],
      emitFilter: { emitAll: false, emitted: [], needsEmit: [appFile] },
    };
  };
  return {
    compile: runCompile,
    emitHmrUpdateModule: async () => null,
    updateFileContent: () => [appFile],
    invalidateFiles: (updates) => updates.map((u) => u.filePath),
    recordSuccessfulEmit: () => {},
    close: () => {},
  };
}
export async function createAnalyzer() {
  throw new Error('createAnalyzer should not be called when createCompiler is available');
}
export class HybridCompiler {}
export function buildTypeCheckingConfig() {
  return undefined;
}
`,
    );

    vi.stubEnv('ANALOG_NGP_COMPILER', compilerModulePath);
    server = await createServer({
      configFile: false,
      root,
      logLevel: 'silent',
      server: { middlewareMode: true, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      plugins: angular({
        compilation: 'ngp',
        jit: false,
        inlineStylesExtension: 'scss',
        disableTypeChecking: true,
        tsconfig: tsconfigPath,
      }),
    });

    const initial = (await server.transformRequest('/app.ts'))!;
    expect(initial.code).toContain('crimson');
    expect(initial.code).not.toContain('@use');

    // Update partial and trigger hot update through the plugin.
    writeFileSync(tokensPath, '$accent: seagreen;\n');
    const plugin = server.config.plugins.find(
      (p) => p.name === '@analogjs/vite-plugin-angular-ngp',
    )!;
    await (plugin.handleHotUpdate as (ctx: unknown) => Promise<unknown>)({
      file: tokensPath,
      modules: [],
      read: async () => '$accent: seagreen;\n',
      server,
      timestamp: Date.now(),
    });

    const updated = (await server.transformRequest('/app.ts'))!;
    expect(updated.code).toContain('seagreen');
  });

  it('keeps component and inline template style slots separate at the same index', async () => {
    root = createTempDir('ngp-wasm-slots-');
    const compPartial = `${root}/_comp.scss`;
    const tplPartial = `${root}/_tpl.scss`;
    const tsPath = `${root}/app.ts`;
    const tsconfigPath = `${root}/tsconfig.json`;

    writeFileSync(compPartial, '$c: coral;\n');
    writeFileSync(tplPartial, '$t: teal;\n');
    writeFileSync(tsPath, 'export class App {}\n');
    writeFileSync(tsconfigPath, '{}');

    const viteConfig = await resolveConfig(
      { configFile: false, root, logLevel: 'silent' },
      'serve',
    );
    const seenFilenames: string[] = [];
    const dependents = new Map<string, Set<string>>();
    let transformStyle!: (
      requests: readonly NgpStyleTransformRequest[],
    ) => Promise<NgpStyleTransformResult[]>;

    const backend = await createWasmCompilerBackend({
      createCompiler: async (opts) => {
        transformStyle = (
          opts['host'] as { transformStyle: typeof transformStyle }
        ).transformStyle;
        return {
          async compile() {
            await transformStyle([
              {
                containingFile: tsPath,
                className: 'App',
                index: 0,
                origin: 'component',
                data: `@use './comp'; .a { color: comp.$c; }`,
              },
              {
                containingFile: tsPath,
                className: 'App',
                index: 0,
                origin: 'template',
                data: `@use './tpl'; .b { color: tpl.$t; }`,
              },
            ]);
            return {
              files: [
                {
                  filePath: tsPath,
                  code: 'export class App {}\n',
                  templateTargets: [{ className: 'App' }],
                  classes: [{ className: 'App' }],
                },
              ],
            };
          },
          emitHmrUpdateModule: async () => null,
          updateFileContent: () => [],
          invalidateFiles: () => [],
          close() {},
        };
      },
      tsconfig: tsconfigPath,
      angularOptions: {},
      enableHmr: false,
      inlineStylesExtension: 'scss',
      hostFs: createNgpHostFs(),
      toAnalyzerPath: (p) => p,
      fromAnalyzerPath: normalizePath,
      getViteConfig: () => viteConfig,
      getStylePreprocessor: () => (code, filename) => {
        seenFilenames.push(filename);
        return code;
      },
      dependents,
      toDepKey: normalizePath,
      onWatchFile: () => {},
      fileChangedType: 2,
    });

    for await (const _chunk of backend.compiler.analyzeOptimized()) {
      // consume compile
    }

    expect(new Set(seenFilenames).size).toBe(2);
    expect(dependents.get(compPartial)?.has(tsPath)).toBe(true);
    expect(dependents.get(tplPartial)?.has(tsPath)).toBe(true);

    backend.analyzer.close();
  });

  it('prefers createAnalyzer when ANALOG_NGP_NATIVE_BINDING is set even if createCompiler exists', async () => {
    root = createTempDir('ngp-wasm-native-');
    const compilerModulePath = resolve(root, 'native-and-wasm.mjs');
    const appPath = resolve(root, 'app.ts');
    const tsconfigPath = resolve(root, 'tsconfig.json');

    mkdirSync(root, { recursive: true });
    writeFileSync(
      tsconfigPath,
      JSON.stringify({
        compilerOptions: { strict: true, skipLibCheck: true, types: [] },
        files: ['app.ts'],
      }),
    );
    writeFileSync(appPath, 'export class App {}\n');
    writeFileSync(
      compilerModulePath,
      `
export async function createCompiler() {
  throw new Error('createCompiler must not run when ANALOG_NGP_NATIVE_BINDING is set');
}
export async function createAnalyzer() {
  return {
    getFileContent: async () => 'export class App {}\\n',
    updateFileContent: async () => [],
    invalidateFiles: async () => [],
    close: () => {},
  };
}
export class HybridCompiler {
  fileCache = new Map();
  optimize = true;
  async *analyzeOptimized() {
    yield { files: [{ filePath: ${JSON.stringify(normalizePath(appPath))}, classes: [] }] };
  }
  analyzeOptimizedDelta() {
    return this.analyzeOptimized();
  }
  async prepareChunk() {}
  async processFile() {
    return {
      magicString: {
        toString: () => 'export class App { static fromNative = true; }\\n',
        generateMap: () => undefined,
      },
      diagnostics: [],
    };
  }
}
export function buildTypeCheckingConfig() {
  return undefined;
}
`,
    );

    vi.stubEnv('ANALOG_NGP_COMPILER', compilerModulePath);
    vi.stubEnv('ANALOG_NGP_NATIVE_BINDING', '/fake/native.node');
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
        tsconfig: tsconfigPath,
      }),
    });

    const transformed = (await server.transformRequest('/app.ts'))!;
    expect(transformed.code).toContain('fromNative = true');
  });
});
