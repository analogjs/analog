// Validation-only adapter: exposes the NGP API surface that
// `packages/vite-plugin-angular/src/lib/ngp-compile-plugin.ts` uses, backed by
// the full Rust compiler (`ng-transform`'s `WasmCompilerSession`) from
// https://github.com/alxhub/angular/tree/full-send instead of `HybridCompiler`.
//
//   ANALOG_NGP=true ANALOG_NGP_COMPILER=tools/ngp-full-send/api.mjs \
//     pnpm nx build analog-app
//
// See tools/ngp-full-send/README.md.
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { loadCompiler } from './dist/src/compiler_loader.js';
import { resolveCompilationMode as resolveRustCompilationMode } from './dist/src/compiler_options.js';

const require = createRequire(import.meta.url);
const defaultWasmBinding = fileURLToPath(
  new URL('./dist/ng_transform_wasm.cjs', import.meta.url),
);
const wasmBindingPath = process.env['ANALOG_NGRSC_WASM'] ?? defaultWasmBinding;
const wasm = require(wasmBindingPath);

const UPDATE_TYPES = ['Created', 'Deleted', 'Changed'];
const MISSING = new Set(['ENOENT', 'ENOTDIR', 'ENAMETOOLONG', 'EINVAL']);

function orNull(read) {
  try {
    return read();
  } catch (error) {
    if (MISSING.has(error?.code)) return null;
    throw error;
  }
}

function toStat(stats) {
  return {
    isFile: stats.isFile(),
    isDir: stats.isDirectory(),
    isSymlink: stats.isSymbolicLink(),
  };
}

// Disk access for the WebAssembly backend when the plugin passes no `hostFs`
const nodeHostFs = {
  read: (path) => orNull(() => new Uint8Array(fs.readFileSync(path))),
  metadata: (path) => orNull(() => toStat(fs.statSync(path))),
  symlinkMetadata: (path) => orNull(() => toStat(fs.lstatSync(path))),
  readLink: (path) => orNull(() => fs.readlinkSync(path, 'utf-8')),
  canonicalize: (path) => orNull(() => fs.realpathSync(path)),
  readDir: (path) =>
    orNull(() =>
      fs
        .readdirSync(path, { withFileTypes: true })
        .map((entry) => ({ ...toStat(entry), name: entry.name })),
    ),
};

class RustAnalyzer {
  overrides = new Map();
  queued = [];
  session;

  constructor(tsconfig, options) {
    this.tsconfig = tsconfig;
    this.options = options;
    this.hostFs = options.hostFs ?? nodeHostFs;
  }

  attach(session) {
    this.session = session;
    if (this.queued.length) {
      session.update_file_content(JSON.stringify(this.queued));
      this.queued = [];
    }
  }

  async getFileContent(path) {
    return (
      this.overrides.get(path) ??
      new TextDecoder().decode(this.hostFs.read(path) ?? new Uint8Array())
    );
  }

  async updateFileContent(updates) {
    for (const { filePath, content } of updates) {
      this.overrides.set(filePath, content);
    }
    if (!this.session) {
      this.queued.push(...updates);
      return updates.map((update) => update.filePath);
    }
    return JSON.parse(
      this.session.update_file_content(JSON.stringify(updates)),
    );
  }

  async invalidateFiles(updates) {
    for (const { filePath } of updates) this.overrides.delete(filePath);
    return JSON.parse(
      this.session.invalidate_files(
        JSON.stringify(
          updates.map(({ filePath, updateType }) => ({
            filePath,
            updateType: UPDATE_TYPES[updateType],
          })),
        ),
      ),
    );
  }

  close() {
    this.session?.free();
    this.session = undefined;
  }
}

function jsonSafe(value) {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'function' || typeof v === 'bigint' ? undefined : v,
    ),
  );
}

class RustCompiler {
  fileCache = new Map();
  compiled = new Map();

  constructor(analyzer, options) {
    const { tcbConfig: _tcbConfig, ...rawOptions } = options;
    this.analyzer = analyzer;
    this.optimize = options.optimize;
    const request = {
      tsconfigPath: analyzer.tsconfig,
      analyzerOptions: {
        tsconfigPath: analyzer.tsconfig,
        optimize: options.optimize,
        enableHmr: options.enableHmr,
      },
      optimize: options.optimize,
      compilationMode: options.compilationMode,
      // HMR ids are relative to these, as in the hybrid compiler
      rootDir: options.rootDir,
      rootDirs: options.rootDirs,
      wantsSourceMaps: true,
      includeClassMetadata: true,
      rawOptions: jsonSafe(rawOptions),
      transformOptions: {
        enableHmr: options.enableHmr,
        externalRuntimeStyles: Boolean(options.externalRuntimeStyles),
        preserveWhitespaces: options.preserveWhitespaces,
        supportJitMode: options.supportJitMode,
        supportTestBed: options.supportTestBed,
        legacyOptionalChaining: Boolean(options.legacyOptionalChaining),
        enableI18nLegacyMessageIdFormat:
          options.enableI18nLegacyMessageIdFormat,
        i18nUseExternalIds: options.i18nUseExternalIds,
        i18nNormalizeLineEndingsInICUs: options.i18nNormalizeLineEndingsInICUs,
      },
    };
    this.session = new wasm.WasmCompilerSession(
      JSON.stringify(request),
      analyzer.hostFs,
    );
    analyzer.attach(this.session);
  }

  async *analyzeOptimized() {
    yield this.compile();
  }

  analyzeOptimizedDelta() {
    return this.analyzeOptimized();
  }

  compile() {
    const response = JSON.parse(this.session.compile());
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
        classes: classesOf(file, this.analyzer.hostFs),
      };
    });
    return { files };
  }

  async prepareChunk() {
    return undefined;
  }

  /**
   * ng-transform reads `styleUrls` itself. Overlay each one with the CSS the plugin
   * preprocessed from `stylesFromUrls`, and recompile the components that use it.
   */
  async applyStylesheets(file) {
    const updates = (file?.classes ?? []).flatMap(({ component }) =>
      (component?.stylesFromUrls ?? []).flatMap((content, index) => {
        const filePath = component.styleUrls[index].resolvedPath;
        return this.analyzer.overrides.get(filePath) === content
          ? []
          : [{ filePath, content }];
      }),
    );
    if (updates.length === 0) return;
    await this.analyzer.updateFileContent(updates);
    this.compile();
  }

  async processFile(path, _content, resources) {
    await this.applyStylesheets(resources);
    if (this.hmrUpdateTarget) {
      return {
        magicString: compiledOutput(this.compiled.get(path)),
        hmrUpdateModule:
          this.session.emit_hmr_update_module(path, this.hmrUpdateTarget) ??
          null,
      };
    }
    const file = this.compiled.get(path);
    if (!file) throw new Error(`ngrsc did not compile ${path}`);
    return {
      magicString: compiledOutput(file),
      diagnostics: [],
      tcb: file.tcbCode ? { code: file.tcbCode } : null,
    };
  }
}

// Every component (`templateTargets`) is listed, so the plugin can hot-update it.
// `stylesFromUrls` is the stylesheets' source, which the plugin preprocesses.
function classesOf(file, hostFs) {
  const components = new Set(
    (file.templateTargets ?? []).map((target) => target.className),
  );
  return (file.classes ?? []).map((cls) => {
    const stylesFromUrls = cls.styleUrls.map(({ resolvedPath }) => {
      const source = hostFs.read(resolvedPath);
      return source && new TextDecoder().decode(source);
    });
    return {
      className: cls.className,
      component:
        components.has(cls.className) ||
        cls.templateUrlResolvedPath ||
        cls.styleUrls.length
          ? {
              templateUrl: cls.templateUrlResolvedPath && {
                resolvedPath: cls.templateUrlResolvedPath,
              },
              styleUrls: cls.styleUrls.map(({ resolvedPath }) => ({
                resolvedPath,
              })),
              // A missing stylesheet is reported by ng-transform (NG2008)
              stylesFromUrls: stylesFromUrls.includes(null)
                ? undefined
                : stylesFromUrls,
            }
          : undefined,
    };
  });
}

// The plugin reads compiled code through a MagicString's `toString` and `generateMap`
function compiledOutput(file) {
  return {
    toString: () => file.code,
    generateMap: () =>
      file.sourceMapJson ? JSON.parse(file.sourceMapJson) : undefined,
  };
}

export async function createCompiler(options) {
  return loadCompiler({
    wasmBinding: wasmBindingPath,
    ...options,
  });
}

export async function createAnalyzer(tsconfig, options) {
  return new RustAnalyzer(tsconfig, options);
}

export { RustCompiler as HybridCompiler };

// ng-transform derives its type-checking config from the raw compiler options
export function buildTypeCheckingConfig() {
  return undefined;
}

export function resolveCompilationMode(options, extras) {
  return resolveRustCompilationMode(options, extras);
}
