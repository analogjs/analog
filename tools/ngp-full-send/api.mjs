// Validation-only adapter: exposes the NGP API surface that
// `packages/vite-plugin-angular/src/lib/ngp-compile-plugin.ts` uses, backed by
// the full Rust compiler from https://github.com/alxhub/angular/tree/full-send
// (`createCompiler` in BatchingHost mode) instead of `HybridCompiler`.
//
// Analog is the compiler's host: it resolves and loads modules and resources, and
// runs each stylesheet, external or inline, through the plugin's Vite CSS pipeline.
//
//   ANALOG_NGP=true ANALOG_NGP_COMPILER=tools/ngp-full-send/api.mjs \
//     pnpm nx build analog-app
//
// See tools/ngp-full-send/README.md.
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { loadCompiler } from './dist/compiler.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const wasmBinding =
  process.env['ANALOG_NGRSC_WASM'] ??
  new URL('./dist/ng_transform.cjs', import.meta.url).pathname;

const FORMATS = {
  '.ts': 'ts',
  '.mts': 'ts',
  '.cts': 'ts',
  '.tsx': 'tsx',
  '.js': 'js',
  '.mjs': 'js',
  '.cjs': 'js',
  '.jsx': 'jsx',
};

function formatOf(file) {
  return /\.d\.[mc]?ts$/.test(file) ? 'dts' : FORMATS[path.extname(file)];
}

function jsonSafe(value) {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'function' || typeof v === 'bigint' ? undefined : v,
    ),
  );
}

function settle(requests, answer) {
  return Promise.all(
    requests.map(async (request) => {
      try {
        return await answer(request);
      } catch (error) {
        return { error: String(error?.message ?? error) };
      }
    }),
  );
}

class RustAnalyzer {
  overrides = new Map();
  queued = [];
  compiler;

  constructor(tsconfig, options) {
    this.tsconfig = tsconfig;
    this.options = options;
    this.config = ts.getParsedCommandLineOfConfigFile(
      tsconfig,
      {},
      { ...ts.sys, onUnRecoverableConfigFileDiagnostic() {} },
    );
    this.resolutionCache = ts.createModuleResolutionCache(
      path.dirname(tsconfig),
      (file) => file,
      this.config.options,
    );
  }

  read(file) {
    const override = this.overrides.get(file);
    if (override !== undefined) return override;
    const bytes = this.options.hostFs?.read(file);
    if (bytes) return new TextDecoder().decode(bytes);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf-8') : null;
  }

  host() {
    const preprocessStyle = this.options.preprocessStyle;
    return {
      resolve: (requests) =>
        settle(requests, ({ importer, specifier }) => {
          const { resolvedModule } = ts.resolveModuleName(
            specifier,
            importer,
            this.config.options,
            ts.sys,
            this.resolutionCache,
          );
          if (!resolvedModule) return null;
          const id = resolvedModule.resolvedFileName;
          return {
            id,
            idKind: 'path',
            format: formatOf(id),
            // Path-mapped workspace sources are compiled like the app's own
            external: formatOf(id) === 'dts' || id.includes('/node_modules/'),
          };
        }),
      resolveResource: (requests) =>
        settle(requests, ({ containingFile, url }) => {
          const id = path.resolve(path.dirname(containingFile), url);
          return fs.existsSync(id) ? { id, idKind: 'path' } : null;
        }),
      load: (requests) =>
        settle(requests, async ({ id, kind }) => {
          const code = this.read(id);
          if (code === null) return null;
          if (kind === 'module') return { code, format: formatOf(id) };
          if (kind === 'style' && preprocessStyle) {
            return {
              code: await preprocessStyle(code, {
                path: id,
                containingFile: id,
                order: 0,
                inline: false,
              }),
            };
          }
          return { code };
        }),
      transformStyle:
        preprocessStyle &&
        ((requests) =>
          settle(
            requests,
            async ({ containingFile, className, index, origin, data }) => ({
              code: await preprocessStyle(data, {
                // Template `<style>` blocks are CSS whatever `inlineStylesExtension` is
                path:
                  origin === 'template'
                    ? `${containingFile}.template-${className}-${index}.css`
                    : undefined,
                containingFile,
                className,
                order: index,
                inline: true,
              }),
            }),
          )),
    };
  }

  attach(compiler) {
    this.compiler = compiler;
    if (this.queued.length) {
      compiler.updateFileContent(this.queued);
      this.queued = [];
    }
  }

  async getFileContent(file) {
    return this.read(file) ?? '';
  }

  async updateFileContent(updates) {
    for (const { filePath, content } of updates) {
      this.overrides.set(filePath, content);
    }
    if (!this.compiler) {
      this.queued.push(...updates);
      return updates.map((update) => update.filePath);
    }
    return this.compiler.updateFileContent(updates);
  }

  async invalidateFiles(updates) {
    for (const { filePath } of updates) this.overrides.delete(filePath);
    return this.compiler?.invalidateFiles(updates) ?? [];
  }

  close() {
    this.compiler?.close();
    this.compiler = undefined;
  }
}

class RustCompiler {
  fileCache = new Map();
  compiled = new Map();

  constructor(analyzer, options) {
    this.analyzer = analyzer;
    this.options = options;
    this.optimize = options.optimize;
  }

  async open() {
    if (this.analyzer.compiler) return this.analyzer.compiler;
    const { tcbConfig: _tcbConfig, ...rawOptions } = this.options;
    const options = this.options;
    const compiler = await loadCompiler({
      host: this.analyzer.host(),
      wasmBinding,
      entryPoints: this.analyzer.config.fileNames,
      optimize: options.optimize,
      compilationMode: options.compilationMode,
      // HMR ids are relative to these, as in the hybrid compiler
      rootDir: options.rootDir,
      rootDirs: options.rootDirs,
      sourceMaps: true,
      includeClassMetadata: true,
      enableHmr: options.enableHmr,
      externalRuntimeStyles: Boolean(options.externalRuntimeStyles),
      preserveWhitespaces: options.preserveWhitespaces,
      supportJitMode: options.supportJitMode,
      supportTestBed: options.supportTestBed,
      rawOptions: jsonSafe(rawOptions),
    });
    this.analyzer.attach(compiler);
    return compiler;
  }

  async *analyzeOptimized() {
    yield await this.compile();
  }

  analyzeOptimizedDelta() {
    return this.analyzeOptimized();
  }

  async compile() {
    const response = await (await this.open()).compile();
    const optionErrors = (response.optionDiagnostics ?? []).filter(
      (diagnostic) => diagnostic.category === 1,
    );
    if (optionErrors.length) {
      throw new Error(optionErrors.map((d) => d.messageText).join('\n'));
    }
    const processErrors = new Map(
      (response.processErrors ?? []).map(({ filePath, message }) => [
        filePath,
        { category: 1, code: 0, messageText: message },
      ]),
    );
    const files = (response.files ?? []).map((file) => {
      this.compiled.set(file.filePath, file);
      return {
        filePath: file.filePath,
        diagnostics: [
          ...(response.diagnosticsMap?.[file.filePath] ?? []),
          ...(processErrors.has(file.filePath)
            ? [processErrors.get(file.filePath)]
            : []),
        ],
        classes: classesOf(file),
      };
    });
    return { files };
  }

  async prepareChunk() {
    return undefined;
  }

  async processFile(filePath) {
    if (this.hmrUpdateTarget) {
      return {
        magicString: compiledOutput(this.compiled.get(filePath)),
        hmrUpdateModule:
          (await this.analyzer.compiler.emitHmrUpdateModule(
            filePath,
            this.hmrUpdateTarget,
          )) ?? null,
      };
    }
    const file = this.compiled.get(filePath);
    if (!file) throw new Error(`ng-transform did not compile ${filePath}`);
    return {
      magicString: compiledOutput(file),
      diagnostics: [],
      tcb: file.tcbCode ? { code: file.tcbCode } : null,
    };
  }
}

// Every component (`templateTargets`) is listed, so the plugin can hot-update it and
// watch its resources. Styles are left out: the host already preprocessed them.
function classesOf(file) {
  const components = new Set(
    (file.templateTargets ?? []).map((target) => target.className),
  );
  return (file.classes ?? []).map((cls) => ({
    className: cls.className,
    component:
      components.has(cls.className) ||
      cls.templateUrlResolvedPath ||
      cls.styleUrls?.length
        ? {
            templateUrl: cls.templateUrlResolvedPath && {
              resolvedPath: cls.templateUrlResolvedPath,
            },
            styleUrls: (cls.styleUrls ?? []).map(({ resolvedPath }) => ({
              resolvedPath,
            })),
          }
        : undefined,
  }));
}

// The plugin reads compiled code through a MagicString's `toString` and `generateMap`
function compiledOutput(file) {
  return {
    toString: () => file.code,
    generateMap: () =>
      file.sourceMapJson ? JSON.parse(file.sourceMapJson) : undefined,
  };
}

export async function createAnalyzer(tsconfig, options) {
  return new RustAnalyzer(tsconfig, options);
}

export { RustCompiler as HybridCompiler };

// ng-transform derives its type-checking config from the raw compiler options
export function buildTypeCheckingConfig() {
  return undefined;
}

export function resolveCompilationMode(options) {
  return options.compilationMode ?? 'full';
}
