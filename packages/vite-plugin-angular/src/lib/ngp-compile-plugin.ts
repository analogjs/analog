import * as compilerCli from '@angular/compiler-cli';
import { normalizeSelectorWhitespace } from './utils/normalize-selector-whitespace.js';
import { existsSync, promises as fsPromises, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type MagicString from 'magic-string';
import { glob } from 'tinyglobby';
import * as vite from 'vite';
import {
  discoverAnalogIntegrations,
  type ComponentRegistryEntries,
  type TransformFilter,
} from './analog-plugin-interop.js';
import {
  createAngularBuildContext,
  isAngularBuildContext,
  type AngularBuildContext,
  type AngularBuildContextOptions,
} from './angular-build-context.js';
import { ComponentScanner } from './component-scanner.js';
import type { FastCompileResolve } from './fast-compile-api.js';
import type { FastCompilePluginOptions } from './fast-compile-plugin.js';
import type {
  NgpCompileApi,
  NgpLoweredModule,
  NgpSourceFormat,
} from './ngp-compile-api.js';
import type { StylePreprocessor } from './style-preprocessor.js';
import { preprocessStylesheet } from './stylesheet-registry.js';
import { isIgnoredHmrFile } from './utils/compilation-shared.js';
import {
  createDepOptimizerConfig,
  getTsConfigPath,
  isProdMode,
  TS_EXT_REGEX,
  type TsConfigResolutionContext,
} from './utils/plugin-config.js';
import { releaseCssPreprocessorWorkers } from './utils/css-preprocessor-workers.js';
import { angularFullVersion } from './utils/devkit.js';
import { findHmrComponentUpdates } from './utils/hmr-component-updates.js';
import {
  NgpTypeChecker,
  type SourceLocation,
} from './utils/ngp-type-checker.js';
import {
  createReplacementShim,
  normalizeNgpFileReplacements,
  resolveReplacementPath,
  type NgpFileReplacement,
} from './utils/ngp-file-replacements.js';
import {
  canonicalPath,
  createNgpHostFs,
  fromWasmPath,
  toWasmPath,
  type NgpHostFs,
} from './utils/ngp-host-fs.js';
import { isRolldown } from './utils/rolldown.js';
import type { ComponentUpdates } from './live-reload-plugin.js';
import {
  LOAD_ANGULAR_VIRTUAL_ID_RE,
  loadAngularVirtualModule,
  RESOLVE_ANGULAR_VIRTUAL_ID_RE,
  resolveAngularVirtualId,
} from './virtual-modules-plugin.js';

const CLEAR_OVERLAY_EVENT = 'analog:clear-error-overlay';
const CLEAR_OVERLAY_MODULE_ID = '/@analog/ngp-overlay-clear.js';
const RESOLVED_CLEAR_OVERLAY_ID = `\0${CLEAR_OVERLAY_MODULE_ID}`;
const RESOLVE_CLEAR_OVERLAY_ID_RE = /^\/@analog\/ngp-overlay-clear\.js$/;
// eslint-disable-next-line no-control-regex
const LOAD_CLEAR_OVERLAY_ID_RE = /^\0\/@analog\/ngp-overlay-clear\.js$/;
const CLEAR_OVERLAY_CLIENT_CODE = `if (import.meta.hot) {
  import.meta.hot.on(${JSON.stringify(CLEAR_OVERLAY_EVENT)}, () => {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('vite-error-overlay').forEach((overlay) => {
      if (typeof overlay.close === 'function') overlay.close();
      else overlay.remove();
    });
  });
}
`;

// The unpublished NGP API is loaded at runtime. Model only the surface we use.
interface NgpDiagnostic {
  category: number;
  messageText: string;
}

interface NgpFile {
  filePath: string;
  diagnostics?: NgpDiagnostic[];
  classes: {
    className?: string;
    component?: {
      templateUrl?: { resolvedPath: string };
      styleUrls?: { resolvedPath: string }[];
      stylesFromUrls?: string[];
      styles?: string[];
    };
  }[];
}

interface NgpChunk {
  files: NgpFile[];
  removedFiles?: string[];
}

interface NgpResult {
  magicString: MagicString;
  diagnostics?: NgpDiagnostic[];
  tcb?: { code: string } | null;
  hmrUpdateModule?: string | null;
}

interface NgpAnalyzer {
  getFileContent(path: string): Promise<string>;
  updateFileContent(
    updates: { filePath: string; content: string }[],
  ): Promise<string[]>;
  invalidateFiles(
    updates: { filePath: string; updateType: number }[],
  ): Promise<string[]>;
  close(): void;
}

interface NgpCompiler {
  // Parsed templates by file, cleared by NGP's own update methods
  fileCache: Map<string, unknown>;
  optimize?: boolean;
  analyze?(): AsyncIterable<NgpChunk>;
  analyzeDelta?(): AsyncIterable<NgpChunk>;
  analyzeOptimized(): AsyncIterable<NgpChunk>;
  analyzeOptimizedDelta(): AsyncIterable<NgpChunk>;
  prepareChunk(chunk: NgpChunk): Promise<unknown>;
  processFile(
    path: string,
    content: string,
    ...args: [undefined, NgpFile, unknown] | [NgpFile, unknown]
  ): Promise<NgpResult>;
}

interface ComponentUpdate {
  file: string;
  className: string;
}

interface NgpAnalyzerOptions {
  nativeBinding?: string;
  backend?: 'wasm';
  wasmBinding?: string;
  enableHmr?: boolean;
  hostFs?: NgpHostFs;
}

/** NGP's `FileUpdateType`. */
const FILE_CREATED = 0;
const FILE_DELETED = 1;
const FILE_CHANGED = 2;

/** A module of a registered source format, lowered to its program file. */
interface SourceModule {
  sourceFile: string;
  /** The source it was lowered from. */
  source: string;
  format: NgpSourceFormat;
  lowered: NgpLoweredModule;
}

interface NgpStyleTransformRequest {
  containingFile: string;
  className: string;
  index: number;
  origin: 'component' | 'template' | 'external';
  resourcePath?: string;
  data: string;
}

interface NgpWasmCompiledFile {
  filePath: string;
  code: string;
  sourceMapJson?: string;
  tcbCode?: string;
  templateTargets?: { className: string }[];
  classes?: {
    className: string;
    templateUrlResolvedPath?: string;
    styleUrls?: { resolvedPath: string; url: string }[];
  }[];
}

interface NgpWasmCompileResponse {
  optionDiagnostics?: NgpDiagnostic[];
  diagnosticsMap?: Record<string, NgpDiagnostic[]>;
  files?: NgpWasmCompiledFile[];
  processErrors?: { filePath: string; message: string }[];
}

interface NgpWasmCompiler {
  compile(): Promise<NgpWasmCompileResponse>;
  emitHmrUpdateModule(
    filePath: string,
    className: string,
  ): Promise<string | null>;
  updateFileContent(
    updates: readonly { filePath: string; content: string }[],
  ): string[];
  invalidateFiles(
    updates: readonly { filePath: string; updateType: number }[],
  ): string[];
  getTsFileForTemplate?(
    templateRef: string,
  ): { tsFilePath: string; className: string }[] | null;
  close(): void;
}

interface NgpApi {
  createCompiler?(options: Record<string, unknown>): Promise<NgpWasmCompiler>;
  createAnalyzer(
    tsconfig: string,
    options: NgpAnalyzerOptions,
  ): Promise<NgpAnalyzer>;
  HybridCompiler: new (
    analyzer: NgpAnalyzer,
    options: Record<string, unknown> & {
      optimize: boolean;
      enableHmr: boolean;
    },
  ) => NgpCompiler;
  buildTypeCheckingConfig(options: Record<string, unknown>): unknown;
  resolveCompilationMode?: (
    options: Record<string, unknown>,
    extras?: { optimize?: boolean },
  ) => string;
}

function jsonSafe(value: unknown): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'function' || typeof v === 'bigint' ? undefined : v,
    ),
  ) as Record<string, unknown>;
}

function isFastCompileOptions(
  value: unknown,
): value is FastCompilePluginOptions {
  return (
    typeof value === 'object' &&
    value !== null &&
    !isAngularBuildContext(value) &&
    'tsconfigGetter' in value &&
    typeof (value as FastCompilePluginOptions).tsconfigGetter === 'function'
  );
}

// Interim NGP build bundled with this package until @angular/ngp is published
const BUNDLED_NGP = new URL('../../ngp/', import.meta.url);

/**
 * @param needsHostFs Whether source formats are registered, which only the
 *   WebAssembly backend can read through `hostFs`.
 */
async function loadNgp(
  tsconfig: string,
  needsHostFs: boolean,
): Promise<{ api: NgpApi; analyzerOptions: NgpAnalyzerOptions }> {
  const nativeBinding = process.env['ANALOG_NGP_NATIVE_BINDING'];
  if (nativeBinding && needsHostFs) {
    throw new Error(
      "[@analogjs/vite-plugin-angular]: Source formats such as TSRX can't be compiled with a native NGP analyzer build. Unset ANALOG_NGP_NATIVE_BINDING to use NGP's default WebAssembly analyzer.",
    );
  }
  let modulePath = process.env['ANALOG_NGP_COMPILER'];
  if (!modulePath) {
    try {
      modulePath = createRequire(tsconfig).resolve('@angular/ngp');
    } catch {
      if (angularFullVersion < 220200) {
        throw new Error(
          "[@analogjs/vite-plugin-angular]: compilation: 'ngp' requires Angular v22.2 or later.",
        );
      }
      return {
        api: await import(new URL('api.mjs', BUNDLED_NGP).href),
        analyzerOptions: nativeBinding
          ? { nativeBinding }
          : {
              backend: 'wasm',
              wasmBinding: fileURLToPath(
                new URL('ng_analyze.cjs', BUNDLED_NGP),
              ),
            },
      };
    }
  }
  return {
    api: await import(pathToFileURL(resolve(modulePath)).href),
    analyzerOptions: nativeBinding
      ? { nativeBinding }
      : needsHostFs
        ? { backend: 'wasm' }
        : {},
  };
}

function transpile(
  source: string,
  filePath: string,
  map?: Parameters<typeof vite.transformWithEsbuild>[3],
) {
  return vite.transformWithOxc
    ? vite.transformWithOxc(
        source,
        filePath,
        { lang: 'ts', sourcemap: true },
        map,
      )
    : vite.transformWithEsbuild(
        source,
        filePath,
        { loader: 'ts', sourcemap: true },
        map,
      );
}

export function ngpCompilePlugin(
  optionsOrCtx?:
    | AngularBuildContext
    | FastCompilePluginOptions
    | AngularBuildContextOptions,
): vite.Plugin {
  const sharedCtx = isAngularBuildContext(optionsOrCtx)
    ? optionsOrCtx
    : isFastCompileOptions(optionsOrCtx)
      ? undefined
      : createAngularBuildContext({
          jit: false,
          ...optionsOrCtx,
          compilationBackend: 'ngp',
        });

  const options: FastCompilePluginOptions = sharedCtx
    ? sharedCtx.options
    : (optionsOrCtx as FastCompilePluginOptions);

  if (options.jit || options.fastCompileMode === 'partial') {
    throw new Error(
      "compilation: 'ngp' requires jit: false and fastCompileMode: 'full'.",
    );
  }

  let configContext: TsConfigResolutionContext | undefined;
  let resolvedConfig: vite.ResolvedConfig;
  let transformFilter: TransformFilter | undefined;
  let componentRegistries: ComponentRegistryEntries[] = [];
  let stylePreprocessor: StylePreprocessor | undefined;
  let watchMode = false;
  let hmr = false;
  let activeBuilds = 0;
  let analyzer: NgpAnalyzer | undefined;
  let compiler: NgpCompiler | undefined;
  let typeChecker: NgpTypeChecker | undefined;
  /** The most recent compilation eligible to report errors for each file. */
  const backgroundChecks = new Map<string, symbol>();
  /** Each file's reported background type errors, until a newer check of it is clean. */
  const backgroundErrors = new Map<string, string>();
  let api: NgpApi;
  let toAnalyzerPath = (path: string) => path;
  let fromAnalyzerPath = vite.normalizePath;
  const filesByPath = new Map<string, { file: NgpFile; chunk: NgpChunk }>();
  const chunkContexts = new Map<NgpChunk, Promise<unknown>>();
  const output = new Map<string, Promise<NgpResult>>();
  const emittedMaps = new Map<string, string>();
  // Last compiled source of each file, compared on edits for HMR
  const sources = new Map<string, string>();
  // Watched files mapped to the source files that depend on them
  const dependents = new Map<string, Set<string>>();
  // Style dependency files discovered inside WasmCompiler's `transformStyle` callback,
  // keyed by owning normalized file path so Vite watches them in `buildStart`/`transform`.
  const wasmStyleDepsByOwner = new Map<string, Set<string>>();
  const allowedVirtualRawPaths =
    sharedCtx?.virtualRawPaths ?? new Set<string>();
  const hmrUpdateCode = new Map<string, string>();
  const classNames = sharedCtx
    ? sharedCtx.hmr.classNames
    : new Map<string, Set<string>>();
  const fileEmitter = sharedCtx
    ? (file: string, className: string) => ({
        hmrUpdateCode: sharedCtx.hmr.getPendingUpdate(file, className),
      })
    : (file: string, className: string) => ({
        hmrUpdateCode: hmrUpdateCode.get(`${file}@${className}`),
      });
  sharedCtx?.hmr.setFileEmitter(fileEmitter);

  const componentUpdates: ComponentUpdates = sharedCtx
    ? sharedCtx.hmr
    : {
        classNames,
        fileEmitter,
        hasPendingUpdate(file, className) {
          if (className) {
            return hmrUpdateCode.has(`${file}@${className}`);
          }
          const prefix = `${file}@`;
          for (const key of hmrUpdateCode.keys()) {
            if (key.startsWith(prefix)) {
              return true;
            }
          }
          return false;
        },
        getPendingUpdate(file, className) {
          return hmrUpdateCode.get(`${file}@${className}`);
        },
        deletePendingUpdate(file, className) {
          if (className) {
            hmrUpdateCode.delete(`${file}@${className}`);
            return;
          }
          const prefix = `${file}@`;
          for (const key of [...hmrUpdateCode.keys()]) {
            if (key.startsWith(prefix)) {
              hmrUpdateCode.delete(key);
            }
          }
        },
        clearPendingUpdates() {
          hmrUpdateCode.clear();
        },
      };
  let pending = Promise.resolve();
  const excluded = [
    /node_modules/,
    /[?&]raw\b/,
    /type=script/,
    /@ng\/component/,
  ];
  const filter = vite.createFilter(TS_EXT_REGEX, excluded);
  const sourceFilter = vite.createFilter(null, excluded);
  const transformHookFilter: {
    id: {
      include?: RegExp[];
      exclude: RegExp[];
    };
  } = {
    id: {
      include: [TS_EXT_REGEX],
      exclude: excluded,
    },
  };

  // Source formats registered through `api.ngp`, the component registry their
  // lowering looks selectors up in, and their modules by program file
  // (`x.tsrx` → `x.tsrx.ts`)
  const sourceFormats: NgpSourceFormat[] = [];
  const scanner = new ComponentScanner();
  const sourceModules = new Map<string, SourceModule>();
  // Per program file: how often it was removed, which cancels a lowering in
  // progress, and the lowered code the analyzer has
  const removals = new Map<string, number>();
  const analyzed = new Map<string, string>();
  // Which modules of each format NGP compiles: its `include` under the tsconfig's directory
  const includes = new Map<NgpSourceFormat, (file: string) => boolean>();
  const moduleFormatOf = (file: string): NgpSourceFormat | undefined =>
    sourceFormats.find(
      (format) => format.test(file) && includes.get(format)?.(file),
    );
  let devServer: vite.ViteDevServer | undefined;
  // The program files a file change lowered again, for the hot update after it
  const reloweredByChange = new Map<string, string[]>();
  const programFileOf = (file: string): string | undefined => {
    const programFile = `${file}.ts`;
    return sourceModules.has(programFile) ? programFile : undefined;
  };
  const sourceFileOf = (file: string): string =>
    sourceModules.get(file)?.sourceFile ?? file;

  // Virtual re-export shims for `fileReplacements`: NGP's analyzer always
  // canonicalizes paths via realpathSync, while `tsgo`/`tsrs` follow the
  // configured/preserveSymlinks path as well.
  const analyzerReplacementShims = new Map<string, string>();
  const typeCheckerReplacementShims = new Map<string, string>();
  const replacementsByWith = new Map<string, NgpFileReplacement[]>();
  const preserveSymlinks = (): boolean =>
    Boolean(
      (sharedCtx?.resolvedConfig ?? resolvedConfig)?.resolve?.preserveSymlinks,
    );

  function resolveProgramFile(filePath: string): string {
    if (filesByPath.has(filePath)) {
      return filePath;
    }
    const resolved = resolveReplacementPath(filePath, false);
    return filesByPath.has(resolved) ? resolved : filePath;
  }

  function indexReplacementByWith(key: string, pair: NgpFileReplacement): void {
    const list = replacementsByWith.get(key) ?? [];
    if (!list.includes(pair)) {
      list.push(pair);
      replacementsByWith.set(key, list);
    }
  }

  function applyReplacementShim(
    pair: NgpFileReplacement,
    withCode: string,
  ): { analyzerChanged: boolean; analyzerShim: string } {
    const analyzerShim = createReplacementShim(
      pair.analyzerReplacePath,
      pair.analyzerWithPath,
      withCode,
    );
    const analyzerChanged =
      analyzerReplacementShims.get(pair.analyzerReplacePath) !== analyzerShim;
    analyzerReplacementShims.set(pair.analyzerReplacePath, analyzerShim);

    const typeCheckerShim =
      pair.replacePath === pair.analyzerReplacePath &&
      pair.withPath === pair.analyzerWithPath
        ? analyzerShim
        : createReplacementShim(pair.replacePath, pair.withPath, withCode);
    typeCheckerReplacementShims.set(pair.replacePath, typeCheckerShim);
    if (pair.analyzerReplacePath !== pair.replacePath) {
      typeCheckerReplacementShims.set(pair.analyzerReplacePath, analyzerShim);
    }
    return { analyzerChanged, analyzerShim };
  }

  async function initFileReplacements(): Promise<void> {
    analyzerReplacementShims.clear();
    typeCheckerReplacementShims.clear();
    replacementsByWith.clear();
    const pairs = normalizeNgpFileReplacements(
      options.fileReplacements,
      options.workspaceRoot,
      preserveSymlinks(),
    );
    if (pairs.length === 0) return;

    await Promise.all(
      pairs.map(async (pair) => {
        indexReplacementByWith(pair.withPath, pair);
        indexReplacementByWith(pair.analyzerWithPath, pair);

        const withCode = await readSource(pair.analyzerWithPath);
        if (withCode !== undefined) {
          applyReplacementShim(pair, withCode);
        }
      }),
    );
  }

  async function syncFileReplacementShims(
    id: string,
    event: 'create' | 'update' | 'delete',
  ): Promise<void> {
    if (!analyzer || replacementsByWith.size === 0) return;
    const normalizedId = vite.normalizePath(id);
    const canonicalId = resolveReplacementPath(id, false);
    const matched = new Set<NgpFileReplacement>([
      ...(replacementsByWith.get(normalizedId) ?? []),
      ...(replacementsByWith.get(canonicalId) ?? []),
    ]);
    if (matched.size === 0) return;

    const updates: { filePath: string; content: string }[] = [];
    const deleted: { filePath: string; updateType: number }[] = [];

    for (const pair of matched) {
      const withCode =
        event === 'delete'
          ? undefined
          : await readSource(pair.analyzerWithPath);
      if (withCode === undefined) {
        typeCheckerReplacementShims.delete(pair.replacePath);
        typeCheckerReplacementShims.delete(pair.analyzerReplacePath);
        if (analyzerReplacementShims.delete(pair.analyzerReplacePath)) {
          deleted.push({
            filePath: toAnalyzerPath(pair.analyzerReplacePath),
            updateType: FILE_CHANGED,
          });
        }
      } else {
        const { analyzerChanged, analyzerShim } = applyReplacementShim(
          pair,
          withCode,
        );
        if (analyzerChanged) {
          updates.push({
            filePath: toAnalyzerPath(pair.analyzerReplacePath),
            content: analyzerShim,
          });
        }
      }
    }

    if (updates.length === 0 && deleted.length === 0) return;
    if (updates.length > 0) {
      await enqueueIndex(() => analyzer!.updateFileContent(updates));
    }
    if (deleted.length > 0) {
      await enqueueIndex(() => analyzer!.invalidateFiles(deleted));
    }
    output.clear();
  }

  function resolveTsConfigPath(): string {
    if (sharedCtx) {
      return sharedCtx.resolveTsConfigPath();
    }
    const ctx = configContext ?? {
      root: resolvedConfig?.root || '.',
      isProd: isProdMode(resolvedConfig?.mode),
      isLib: !!resolvedConfig?.build?.lib,
    };
    return getTsConfigPath(
      ctx.root,
      options.tsconfigGetter(),
      ctx.isProd,
      options.isTest,
      ctx.isLib,
      options.workspaceRoot,
    );
  }

  const ngp: NgpCompileApi = {
    registerSourceFormat(format) {
      if (!sourceFormats.includes(format)) {
        sourceFormats.push(format);
        scanner.registerSourceFormat(format);
        // Custom source formats expose a runtime `test(path)` predicate rather
        // than a static regex, so drop the `.ts`-only include filter when any
        // format is registered.
        delete transformHookFilter.id.include;
      }
    },
  };

  const compilerApi = {
    angularCompiler: true as const,
    getTsConfigPath: resolveTsConfigPath,
    getSourceMap: (id: string): string | undefined =>
      emittedMaps.get(vite.normalizePath(id)),
    hasEmitted: (id: string): boolean =>
      filesByPath.has(resolveProgramFile(vite.normalizePath(id))),
    output,
    ready: (): Promise<void> => pending,
    componentUpdates,
    ngp,
  };

  /** Lowers a module of a source format. Returns whether its TypeScript changed. */
  async function lowerSourceModule(
    sourceFile: string,
    source: string,
    format: NgpSourceFormat,
    resolve: FastCompileResolve,
  ): Promise<boolean> {
    const programFile = `${sourceFile}.ts`;
    if (existsSync(programFile)) {
      throw new Error(
        `[@analogjs/vite-plugin-angular]: ${programFile} has the name NGP compiles ${sourceFile} as. Rename one of them.`,
      );
    }
    const removed = removals.get(programFile);
    const lowered = await format.lower(source, sourceFile, {
      scanImports: (specifiers) =>
        scanner.scanImports(specifiers, sourceFile, resolve),
      resolveSelector: (className, moduleSpecifier, containingFile) =>
        scanner.lookupSelector(
          className,
          sharedCtx?.componentRegistries ?? componentRegistries,
          moduleSpecifier !== undefined
            ? {
                moduleSpecifier,
                containingFile: containingFile ?? sourceFile,
              }
            : undefined,
        ),
    });
    // Removed while it was lowered
    if (removals.get(programFile) !== removed) return false;
    const changed =
      sourceModules.get(programFile)?.lowered.code !== lowered.code;
    sourceModules.set(programFile, { sourceFile, source, format, lowered });
    return changed;
  }

  /** Lowers every module of the registered source formats under `root`. */
  async function lowerSourceModules(
    root: string,
    resolve: FastCompileResolve,
  ): Promise<void> {
    scanner.reset(root);
    sourceModules.clear();
    const sourceRoot = vite.normalizePath(realpathSync(root));
    await Promise.all(
      sourceFormats.map(async (format) => {
        includes.set(
          format,
          vite.createFilter(format.include, '**/node_modules/**', {
            resolve: sourceRoot,
          }),
        );
        const files = await glob(format.include, {
          cwd: sourceRoot,
          absolute: true,
          ignore: ['**/node_modules/**'],
        });
        await Promise.all(
          files.map(async (file) => {
            const sourceFile = canonicalPath(file);
            const source = await fsPromises.readFile(sourceFile, 'utf-8');
            await lowerSourceModule(sourceFile, source, format, resolve);
          }),
        );
      }),
    );
    // The analyzer reads them through `hostFs` when it's created
    analyzed.clear();
    for (const [programFile, { lowered }] of sourceModules) {
      analyzed.set(programFile, lowered.code);
    }
  }

  /**
   * Lowers the source modules a change to `file` affects again: the module
   * itself, and those that looked up selectors in it. Returns the program
   * files whose TypeScript changed.
   */
  async function relowerSourceModules(
    file: string,
    resolve: FastCompileResolve,
  ): Promise<string[]> {
    const affected = [file, ...(scanner.importersByFile.get(file) ?? [])]
      .map(programFileOf)
      .filter((programFile) => programFile !== undefined);
    scanner.invalidate(file);
    const changed = await Promise.all(
      affected.map(async (programFile) => {
        const sourceModule = sourceModules.get(programFile);
        if (!sourceModule) return [];
        const { sourceFile, format } = sourceModule;
        const source = await readSource(sourceFile);
        if (source === undefined) return [];
        const relowered = await lowerSourceModule(
          sourceFile,
          source,
          format,
          resolve,
        );
        return relowered ? [programFile] : [];
      }),
    );
    return changed.flat();
  }

  // Lowering and the analyzer updates that follow it, one change at a time, so
  // the modules a change lowers again reach the analyzer together
  let sourceWork: Promise<unknown> = Promise.resolve();
  function withSourceLock<T>(work: () => Promise<T>): Promise<T> {
    const run = sourceWork.catch(() => undefined).then(work);
    sourceWork = run;
    return run;
  }

  /** Sends the analyzer the lowered modules it doesn't have yet. */
  async function syncProgramFiles(): Promise<void> {
    const updates = [...sourceModules]
      .filter(
        ([filePath, { lowered }]) => analyzed.get(filePath) !== lowered.code,
      )
      .map(([filePath, { lowered }]) => ({ filePath, content: lowered.code }));
    if (updates.length === 0) return;
    for (const { filePath, content } of updates)
      analyzed.set(filePath, content);
    await enqueueIndex(() =>
      analyzer!.updateFileContent(
        updates.map(({ filePath, content }) => ({
          filePath: toAnalyzerPath(filePath),
          content,
        })),
      ),
    );
  }

  /** Reads a source file, or `undefined` if it was removed. */
  function readSource(file: string): Promise<string | undefined> {
    return fsPromises
      .readFile(file, 'utf-8')
      .catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return undefined;
        throw error;
      });
  }

  /** Lowers a module added after the build started, if NGP compiles it. */
  async function addSourceModule(
    sourceFile: string,
    format: NgpSourceFormat,
    source: string,
    resolve: FastCompileResolve,
  ): Promise<void> {
    const programFile = `${sourceFile}.ts`;
    await lowerSourceModule(sourceFile, source, format, resolve);
    const sourceModule = sourceModules.get(programFile);
    // Removed while it was lowered
    if (!sourceModule) return;
    // The analyzer reads it through `hostFs`
    analyzed.set(programFile, sourceModule.lowered.code);
    await enqueueIndex(() =>
      analyzer!.invalidateFiles([
        { filePath: toAnalyzerPath(programFile), updateType: FILE_CREATED },
      ]),
    );
  }

  /** Drops a removed module, and any lowering of it still in progress. */
  async function removeSourceModule(sourceFile: string): Promise<void> {
    const programFile = `${sourceFile}.ts`;
    removals.set(programFile, (removals.get(programFile) ?? 0) + 1);
    analyzed.delete(programFile);
    if (!sourceModules.delete(programFile)) return;
    await enqueueIndex(() =>
      analyzer!.invalidateFiles([
        { filePath: toAnalyzerPath(programFile), updateType: FILE_DELETED },
      ]),
    );
  }

  /**
   * Lowers a module for its transform, as fast compile does on every
   * transform, so the selectors it looks up are current. A transform that
   * started before a hot update can carry the previous code; it compiles the
   * latest lowering instead.
   */
  async function lowerForTransform(
    sourceFile: string,
    format: NgpSourceFormat,
    code: string,
    resolve: FastCompileResolve,
  ): Promise<NgpLoweredModule | undefined> {
    const programFile = `${sourceFile}.ts`;
    if (!sourceModules.has(programFile)) {
      // Requested before its `create` event, or added during `vite build --watch`
      await addSourceModule(sourceFile, format, code, resolve);
    } else if (code === (await readSource(sourceFile))) {
      await lowerSourceModule(sourceFile, code, format, resolve);
    }
    return sourceModules.get(programFile)?.lowered;
  }

  /** Maps a type error in a program file to the source module's location. */
  function toSourceLocation(location: SourceLocation): SourceLocation {
    const sourceModule = sourceModules.get(vite.normalizePath(location.file));
    const mapped = sourceModule?.lowered.toSourceLocation(
      location.line - 1,
      location.character - 1,
    );
    return mapped
      ? {
          file: sourceModule!.sourceFile,
          line: mapped.line + 1,
          character: mapped.column + 1,
        }
      : location;
  }

  sharedCtx?.registerCompiler({
    name: '@analogjs/vite-plugin-angular-ngp',
    getTsConfigPath: compilerApi.getTsConfigPath,
    getSourceMap: compilerApi.getSourceMap,
    hasEmitted: compilerApi.hasEmitted,
  });

  async function prepareResources(
    file: NgpFile,
    watch: (path: string) => void,
  ): Promise<NgpFile> {
    const hostFilePath = fromAnalyzerPath(file.filePath);
    watch(hostFilePath);
    for (const dep of wasmStyleDepsByOwner.get(hostFilePath) ?? []) {
      watch(dep);
    }
    const activeConfig = sharedCtx?.resolvedConfig ?? resolvedConfig;
    const activeStylePreprocessor =
      sharedCtx?.stylePreprocessor ?? stylePreprocessor;

    return {
      ...file,
      classes: await Promise.all(
        file.classes.map(async (metadata, classIndex) => {
          const component = metadata.component;
          if (!component) return metadata;
          if (component.templateUrl) {
            const tplPath = fromAnalyzerPath(
              component.templateUrl.resolvedPath,
            );
            watch(tplPath);
            for (const dep of wasmStyleDepsByOwner.get(tplPath) ?? []) {
              watch(dep);
            }
          }
          for (const style of component.styleUrls ?? [])
            watch(fromAnalyzerPath(style.resolvedPath));
          const preprocess = async (
            content: string,
            path: string,
            order: number,
            inline: boolean,
          ) => {
            const preprocessed = preprocessStylesheet(
              content,
              path,
              activeStylePreprocessor,
              {
                filename: path,
                containingFile: hostFilePath,
                resourceFile: inline ? undefined : path,
                className: metadata.className,
                order,
                inline,
              },
            );
            const result = await vite.preprocessCSS(
              preprocessed,
              path,
              activeConfig,
            );
            result.deps?.forEach(watch);
            return normalizeSelectorWhitespace(result.code);
          };
          return {
            ...metadata,
            component: {
              ...component,
              styles:
                component.styles &&
                (await Promise.all(
                  component.styles.map((style, index) =>
                    preprocess(
                      style,
                      `${hostFilePath}.inline-${classIndex}-${index}.${options.inlineStylesExtension}`,
                      index,
                      true,
                    ),
                  ),
                )),
              stylesFromUrls:
                component.stylesFromUrls &&
                (await Promise.all(
                  component.stylesFromUrls.map((style, index) =>
                    preprocess(
                      style,
                      fromAnalyzerPath(
                        component.styleUrls![index].resolvedPath,
                      ),
                      index,
                      false,
                    ),
                  ),
                )),
            },
          };
        }),
      ),
    };
  }

  async function indexChunks(update?: () => Promise<string[]>): Promise<void> {
    if (update) {
      const invalidated = await update();
      for (const filePath of invalidated) {
        output.delete(fromAnalyzerPath(filePath));
        compiler!.fileCache.delete(filePath);
      }
      chunkContexts.clear();
    } else {
      filesByPath.clear();
      chunkContexts.clear();
      output.clear();
      if (!compiler) {
        const angularOptions = compilerCli.readConfiguration(
          resolveTsConfigPath(),
        ).options as Record<string, unknown>;
        const compilationMode = api.resolveCompilationMode?.(angularOptions, {
          optimize: true,
        });
        compiler = new api.HybridCompiler(analyzer!, {
          ...angularOptions,
          ...(compilationMode ? { compilationMode } : {}),
          optimize: compilationMode !== 'local',
          enableHmr: hmr,
          tcbConfig: api.buildTypeCheckingConfig(angularOptions),
        });
      }
    }
    const useOptimized = compiler!.optimize !== false;
    const chunks = update
      ? useOptimized || !compiler!.analyzeDelta
        ? compiler!.analyzeOptimizedDelta()
        : compiler!.analyzeDelta()
      : useOptimized || !compiler!.analyze
        ? compiler!.analyzeOptimized()
        : compiler!.analyze();
    for await (const chunk of chunks) {
      for (const file of chunk.files) {
        const normPath = fromAnalyzerPath(file.filePath);
        filesByPath.set(normPath, { file, chunk });
        output.delete(normPath);
        compiler!.fileCache.delete(file.filePath);
      }
      for (const removed of chunk.removedFiles ?? []) {
        const normPath = fromAnalyzerPath(removed);
        filesByPath.delete(normPath);
        output.delete(normPath);
      }
    }
  }

  function enqueueIndex(update: () => Promise<string[]>): Promise<void> {
    pending = pending.catch(() => {}).then(() => indexChunks(update));
    return pending;
  }

  function getChunkContext(chunk: NgpChunk): Promise<unknown> {
    let context = chunkContexts.get(chunk);
    if (!context) {
      context = compiler!.prepareChunk(chunk);
      chunkContexts.set(chunk, context);
    }
    return context;
  }

  function backgroundTypeChecking(): boolean {
    return (
      watchMode && options.backgroundTypeChecking === true && !options.isTest
    );
  }

  function beginBackgroundCheck(key: string): symbol | undefined {
    if (!backgroundTypeChecking() || options.disableTypeChecking === true)
      return;
    const check = Symbol();
    backgroundChecks.set(key, check);
    return check;
  }

  async function checkTypes(
    filePath: string,
    sourceCode: string,
    tcbCode?: string | null,
    backgroundCheck?: symbol,
  ): Promise<void> {
    const key = backgroundTypeChecking() ? checkKey(filePath) : undefined;
    if (
      key &&
      (!backgroundCheck || backgroundChecks.get(key) !== backgroundCheck)
    ) {
      return;
    }
    typeChecker ??= new NgpTypeChecker(
      resolveTsConfigPath(),
      options.typeChecker,
      {
        inMemoryFiles: () => {
          const files = new Map<string, string>(typeCheckerReplacementShims);
          for (const [file, { lowered }] of sourceModules) {
            files.set(file, lowered.code);
          }
          return files;
        },
        mapLocation: toSourceLocation,
      },
    );
    if (!watchMode) {
      typeChecker.queueFile(filePath, sourceCode, tcbCode);
      return;
    }
    const check = typeChecker.checkFile(filePath, sourceCode, tcbCode);
    if (key) {
      const settle = (message: string | undefined) => {
        if (backgroundChecks.get(key) !== backgroundCheck) return;
        backgroundChecks.delete(key);
        reportBackgroundCheck(key, message);
      };
      check
        .then(
          (typeErrors) =>
            settle(typeErrors.length ? typeErrors.join('\n') : undefined),
          (error: unknown) => settle(String(error)),
        )
        .catch((error: unknown) => {
          resolvedConfig.logger.error(String(error));
        });
      return;
    }
    const typeErrors = await check;
    if (typeErrors.length) {
      throw new Error(typeErrors.join('\n'));
    }
  }

  function checkKey(filePath: string): string {
    return canonicalPath(resolve(filePath));
  }

  /**
   * Records a file's newest background check: its errors go to the terminal (once per
   * distinct message, so a failure shared by a batch is not repeated per file), and the
   * error overlay shows the newest error still open, or clears when none is.
   */
  function reportBackgroundCheck(
    key: string,
    message: string | undefined,
  ): void {
    if (message === undefined) {
      if (!backgroundErrors.delete(key)) return;
    } else {
      const known = [...backgroundErrors.values()].includes(message);
      backgroundErrors.delete(key);
      backgroundErrors.set(key, message);
      if (!known) resolvedConfig.logger.error(message, { timestamp: true });
    }
    refreshErrorOverlay();
  }

  function refreshErrorOverlay(): void {
    const open = [...backgroundErrors].at(-1);
    if (!open) {
      // Clear Vite's overlay via a custom event instead of `{ type: 'update', updates: [] }`:
      // component HMR sends custom events rather than Vite updates, so Vite's client keeps
      // `isFirstUpdate = true` and would trigger `location.reload()` on an empty update.
      devServer?.ws.send({ type: 'custom', event: CLEAR_OVERLAY_EVENT });
      return;
    }
    const [id, message] = open;
    devServer?.ws.send({
      type: 'error',
      err: {
        message,
        stack: '',
        id,
        plugin: '@analogjs/vite-plugin-angular-ngp',
      },
    });
  }

  async function processFile(
    normPath: string,
    activeCompiler: NgpCompiler,
    watch: (path: string) => void,
  ) {
    const { file: analyzed, chunk } = filesByPath.get(normPath)!;
    const [file, context, content] = await Promise.all([
      prepareResources(analyzed, (path) => {
        const key = sourceFileOf(checkKey(path));
        dependents.set(key, (dependents.get(key) ?? new Set()).add(normPath));
        watch(key);
      }),
      getChunkContext(chunk),
      analyzer!.getFileContent(analyzed.filePath),
    ]);
    sources.set(normPath, content);
    const result =
      activeCompiler.processFile.length >= 5
        ? await activeCompiler.processFile(
            file.filePath,
            content,
            undefined,
            file,
            context,
          )
        : await activeCompiler.processFile(
            file.filePath,
            content,
            file,
            context,
          );
    return { file, content, result };
  }

  function compileFile(
    normPath: string,
    watch: (path: string) => void,
  ): Promise<NgpResult> | undefined {
    if (!filesByPath.has(normPath)) return undefined;
    let task = output.get(normPath);
    if (!task) {
      const key = backgroundTypeChecking() ? checkKey(normPath) : normPath;
      const backgroundCheck = beginBackgroundCheck(key);
      task = (async () => {
        // Analyzer updates queued before this compile land first
        await pending;
        if (!filesByPath.has(normPath)) {
          throw new Error(`${sourceFileOf(normPath)} was removed.`);
        }
        const { file, content, result } = await processFile(
          normPath,
          compiler!,
          watch,
        );
        const errors = [
          ...(file.diagnostics ?? []),
          ...(result.diagnostics ?? []),
        ].filter((diagnostic) => diagnostic.category === 1);
        if (errors.length) {
          throw new Error(
            `${sourceFileOf(normPath)}: ${errors.map((error) => error.messageText).join('\n')}`,
          );
        }
        if (options.disableTypeChecking !== true) {
          await checkTypes(
            fromAnalyzerPath(file.filePath),
            content,
            result.tcb?.code,
            backgroundCheck,
          );
        }
        return result;
      })();
      if (backgroundCheck) {
        void task.catch(() => {
          if (backgroundChecks.get(key) === backgroundCheck) {
            backgroundChecks.delete(key);
          }
        });
      }
      output.set(normPath, task);
    }
    return task;
  }

  function componentNames(normPath: string): string[] {
    return (filesByPath.get(normPath)?.file.classes ?? []).flatMap(
      ({ className, component }) => (component && className ? [className] : []),
    );
  }

  // Components to update in place, following the Angular CLI's rule
  async function findComponentUpdates(
    normPath: string,
    read: () => string | Promise<string>,
  ): Promise<ComponentUpdate[]> {
    if (!TS_EXT_REGEX.test(normPath)) {
      return [...(dependents.get(checkKey(normPath)) ?? [])].flatMap((file) =>
        componentNames(file).map((className) => ({ file, className })),
      );
    }
    const stale = sources.get(normPath);
    if (stale === undefined) return [];
    const matchedClassNames = findHmrComponentUpdates(
      normPath,
      stale,
      await read(),
      new Set(componentNames(normPath)),
    );
    return (matchedClassNames ?? []).map((className) => ({
      file: normPath,
      className,
    }));
  }

  async function emitHmrUpdate(file: string, className: string) {
    // NGP emits only the update module of the class named by `hmrUpdateTarget`,
    // and only when it doesn't reuse the file's previously processed output
    const target = Object.assign(
      Object.create(Object.getPrototypeOf(compiler)),
      compiler,
      { hmrUpdateTarget: className, reuseProcessedFiles: false },
    );
    const { result } = await processFile(file, target, () => {});
    return (
      result.hmrUpdateModule &&
      (await transpile(result.hmrUpdateModule, file)).code
    );
  }

  async function sendComponentUpdates(
    updates: ComponentUpdate[],
    server: vite.ViteDevServer,
  ): Promise<boolean> {
    try {
      for (const file of new Set(updates.map((update) => update.file))) {
        await compileFile(file, () => {});
      }
      const codes = await Promise.all(
        updates.map(({ file, className }) => emitHmrUpdate(file, className)),
      );
      if (codes.some((code) => !code)) return false;
      updates.forEach(({ file, className }, index) => {
        // Components of a source module update through the module itself
        const sourceFile = sourceModules.get(file)?.sourceFile;
        const moduleFile = sourceFile ?? file;
        if (sharedCtx) {
          sharedCtx.hmr.setPendingUpdate(moduleFile, className, codes[index]!);
        } else {
          hmrUpdateCode.set(`${moduleFile}@${className}`, codes[index]!);
        }
        let fileClasses = componentUpdates.classNames.get(moduleFile);
        if (!fileClasses) {
          fileClasses = new Set<string>();
          componentUpdates.classNames.set(moduleFile, fileClasses);
        }
        fileClasses.add(className);
        server.moduleGraph
          .getModulesByFile(moduleFile)
          ?.forEach((mod) => server.moduleGraph.invalidateModule(mod));
        server.ws.send('angular:component-update', {
          id: encodeURIComponent(`${moduleFile}@${className}`),
          timestamp: Date.now(),
        });
      });
      return true;
    } catch {
      // A full reload reports the compilation error
      return false;
    }
  }

  return {
    name: '@analogjs/vite-plugin-angular-ngp',
    enforce: 'pre',
    api: compilerApi,
    config(config, { command, mode }) {
      watchMode = command === 'serve';
      const isProd = isProdMode(config.mode ?? mode);
      if (sharedCtx) {
        sharedCtx.initConfig(config, { command, mode });
      } else {
        configContext = {
          root: config.root || '.',
          isProd,
          isLib: !!config.build?.lib,
        };
      }
      const depOptimizer = createDepOptimizerConfig({
        tsconfig: resolveTsConfigPath(),
        isProd,
        jit: false,
        watchMode,
        isTest: options.isTest,
        isAstroIntegration: options.isAstroIntegration,
        meta: this?.meta,
      });
      return {
        ...(isRolldown(this?.meta) ? { oxc: {} as any } : { esbuild: false }),
        ...depOptimizer,
      };
    },
    async configResolved(config) {
      resolvedConfig = config;
      hmr =
        watchMode &&
        options.liveReload &&
        !options.isTest &&
        config.server.hmr !== false;
      const integrations = sharedCtx
        ? await sharedCtx.resolveConfig(config)
        : await discoverAnalogIntegrations(config);
      transformFilter = integrations.transformFilter;
      componentRegistries = integrations.componentRegistries;
      stylePreprocessor = integrations.stylePreprocessor;
    },
    configureServer(server) {
      devServer = server;
    },
    // Runs on the dev server with or without HMR, and in `vite build --watch`
    async watchChange(id, { event }) {
      if (!watchMode || this.environment.name === 'client') {
        await syncFileReplacementShims(id, event);
        const notified = typeChecker
          ?.notifyFileChanged(id, event)
          .catch((error) => {
            if (!watchMode) throw error;
            resolvedConfig.logger.error(String(error));
          });
        // A background checker orders the change before later checks itself, so the dev
        // server need not wait behind checks still running to recompile the file.
        if (backgroundTypeChecking()) {
          const file = checkKey(id);
          const key = programFileOf(file) ?? file;
          backgroundChecks.delete(key);
          for (const dependent of dependents.get(file) ?? []) {
            backgroundChecks.delete(checkKey(dependent));
          }
          for (const importer of scanner.importersByFile.get(file) ?? []) {
            const importerProgram = programFileOf(checkKey(importer));
            if (importerProgram) {
              backgroundChecks.delete(checkKey(importerProgram));
            }
          }
          if (event === 'delete' && backgroundErrors.delete(key)) {
            refreshErrorOverlay();
          }
          for (const normPath of output.keys()) {
            if (backgroundErrors.has(checkKey(normPath))) {
              output.delete(normPath);
            }
          }
        } else {
          await notified;
        }
      }
      if (!analyzer || sourceFormats.length === 0) return;
      const file = canonicalPath(id);
      const resolve: FastCompileResolve = (spec, importer) =>
        this.resolve(spec, importer, { skipSelf: true });
      await withSourceLock(async () => {
        scanner.invalidate(file);
        const format = moduleFormatOf(file);
        if (event === 'update') {
          reloweredByChange.set(
            file,
            await relowerSourceModules(file, resolve),
          );
        } else if (event === 'delete') {
          await removeSourceModule(file);
        } else if (
          event === 'create' &&
          format &&
          !sourceModules.has(`${file}.ts`)
        ) {
          const source = await readSource(file);
          if (source !== undefined) {
            await addSourceModule(file, format, source, resolve);
          }
        }
        await syncProgramFiles();
      });
      // Modules that looked up selectors in `file` lower again when transformed
      for (const importer of scanner.importersByFile.get(file) ?? []) {
        devServer?.moduleGraph
          .getModulesByFile(importer)
          ?.forEach((mod) => devServer!.moduleGraph.invalidateModule(mod));
      }
    },
    async buildStart() {
      if (!watchMode) activeBuilds++;
      if (!analyzer) {
        const tsconfig = resolveTsConfigPath();
        const hasSourceFormats = sourceFormats.length > 0;
        const ngp = await loadNgp(tsconfig, hasSourceFormats);
        const useWasmCompiler = typeof ngp.api.createCompiler === 'function';
        const isWasm =
          ngp.analyzerOptions.backend === 'wasm' || useWasmCompiler;
        toAnalyzerPath = isWasm ? toWasmPath : (path) => path;
        fromAnalyzerPath = isWasm ? fromWasmPath : vite.normalizePath;
        api = ngp.api;
        if (hasSourceFormats) {
          await lowerSourceModules(dirname(tsconfig), (specifier, importer) =>
            this.resolve(specifier, importer, { skipSelf: true }),
          );
        }
        await initFileReplacements();
        const useHostFs = hasSourceFormats || isWasm;
        const hostFs = useHostFs
          ? createNgpHostFs(
              hasSourceFormats
                ? (path) => sourceModules.get(path)?.lowered.code
                : undefined,
              replacementsByWith.size > 0
                ? (path) => analyzerReplacementShims.get(path)
                : undefined,
            )
          : undefined;
        if (useWasmCompiler) {
          const angularOptions = compilerCli.readConfiguration(tsconfig)
            .options as Record<string, unknown>;
          const compilationMode = api.resolveCompilationMode?.(angularOptions, {
            optimize: true,
          });
          const optimize = compilationMode !== 'local';
          const wasmOverrides = new Map<string, string>();
          const wasmCompiled = new Map<string, NgpWasmCompiledFile>();
          const decoder = new TextDecoder();
          const wasmCompiler = await api.createCompiler!({
            tsconfigPath: toAnalyzerPath(tsconfig),
            hostFs,
            optimize,
            ...(compilationMode ? { compilationMode } : {}),
            rootDir:
              typeof angularOptions['rootDir'] === 'string'
                ? toAnalyzerPath(angularOptions['rootDir'])
                : undefined,
            rootDirs: Array.isArray(angularOptions['rootDirs'])
              ? angularOptions['rootDirs'].map((dir) =>
                  toAnalyzerPath(String(dir)),
                )
              : undefined,
            sourceMaps: true,
            includeClassMetadata: true,
            enableHmr: hmr,
            externalRuntimeStyles: Boolean(
              angularOptions['externalRuntimeStyles'],
            ),
            preserveWhitespaces: angularOptions['preserveWhitespaces'],
            supportJitMode: angularOptions['supportJitMode'],
            supportTestBed: angularOptions['supportTestBed'],
            legacyOptionalChaining: Boolean(
              angularOptions['legacyOptionalChaining'],
            ),
            enableI18nLegacyMessageIdFormat:
              angularOptions['enableI18nLegacyMessageIdFormat'],
            i18nUseExternalIds: angularOptions['i18nUseExternalIds'],
            i18nNormalizeLineEndingsInICUs:
              angularOptions['i18nNormalizeLineEndingsInICUs'],
            rawOptions: jsonSafe(angularOptions),
            host: {
              async transformStyle(
                requests: readonly NgpStyleTransformRequest[],
              ) {
                const activeConfig =
                  sharedCtx?.resolvedConfig ?? resolvedConfig;
                const activeStylePreprocessor =
                  sharedCtx?.stylePreprocessor ?? stylePreprocessor;
                return Promise.all(
                  requests.map(async (req) => {
                    const hostContainingFile = fromAnalyzerPath(
                      req.containingFile,
                    );
                    const inline = req.origin !== 'external';
                    const stylePath = req.resourcePath
                      ? fromAnalyzerPath(req.resourcePath)
                      : `${hostContainingFile}.inline-${req.className}-${req.index}.${options.inlineStylesExtension}`;
                    const recordDep = (depPath: string) => {
                      const depKey = sourceFileOf(checkKey(depPath));
                      let ownerSet =
                        wasmStyleDepsByOwner.get(hostContainingFile);
                      if (!ownerSet) {
                        ownerSet = new Set();
                        wasmStyleDepsByOwner.set(hostContainingFile, ownerSet);
                      }
                      ownerSet.add(depKey);
                      let depOwners = dependents.get(depKey);
                      if (!depOwners) {
                        depOwners = new Set();
                        dependents.set(depKey, depOwners);
                      }
                      depOwners.add(hostContainingFile);
                    };
                    if (!inline) {
                      recordDep(stylePath);
                    }
                    try {
                      const preprocessed = preprocessStylesheet(
                        req.data,
                        stylePath,
                        activeStylePreprocessor,
                        {
                          filename: stylePath,
                          containingFile: hostContainingFile,
                          resourceFile: inline ? undefined : stylePath,
                          className: req.className,
                          order: req.index,
                          inline,
                        },
                      );
                      const result = await vite.preprocessCSS(
                        preprocessed,
                        stylePath,
                        activeConfig,
                      );
                      result.deps?.forEach(recordDep);
                      return { code: normalizeSelectorWhitespace(result.code) };
                    } catch (err) {
                      return {
                        error: err instanceof Error ? err.message : String(err),
                      };
                    }
                  }),
                );
              },
            },
          });

          const toMagicString = (file: NgpWasmCompiledFile) =>
            ({
              toString: () => file.code,
              generateMap: () =>
                file.sourceMapJson ? JSON.parse(file.sourceMapJson) : undefined,
            }) as unknown as MagicString;

          const compileWasmChunk = async (): Promise<NgpChunk> => {
            const response = await wasmCompiler.compile();
            const optionErrors = (response.optionDiagnostics ?? []).filter(
              (diagnostic) => diagnostic.category === 1,
            );
            if (optionErrors.length) {
              throw new Error(
                optionErrors.map((d) => d.messageText).join('\n'),
              );
            }
            const processErrors = new Map(
              (response.processErrors ?? []).map(({ filePath, message }) => [
                filePath,
                { category: 1, code: 0, messageText: message },
              ]),
            );
            const nextPaths = new Set<string>();
            const files: NgpFile[] = (response.files ?? []).map((file) => {
              nextPaths.add(file.filePath);
              wasmCompiled.set(file.filePath, file);
              const templateTargets = new Set(
                (file.templateTargets ?? []).map((t) => t.className),
              );
              return {
                filePath: file.filePath,
                diagnostics: [
                  ...(response.diagnosticsMap?.[file.filePath] ?? []),
                  ...(processErrors.has(file.filePath)
                    ? [processErrors.get(file.filePath)!]
                    : []),
                ],
                classes: (file.classes ?? []).map((cls) => ({
                  className: cls.className,
                  component:
                    templateTargets.has(cls.className) ||
                    cls.templateUrlResolvedPath ||
                    (cls.styleUrls?.length ?? 0) > 0
                      ? {
                          templateUrl: cls.templateUrlResolvedPath
                            ? { resolvedPath: cls.templateUrlResolvedPath }
                            : undefined,
                          styleUrls: (cls.styleUrls ?? []).map(
                            ({ resolvedPath }) => ({ resolvedPath }),
                          ),
                        }
                      : undefined,
                })),
              };
            });
            const removedFiles: string[] = [];
            for (const prevPath of [...wasmCompiled.keys()]) {
              if (!nextPaths.has(prevPath)) {
                wasmCompiled.delete(prevPath);
                removedFiles.push(prevPath);
              }
            }
            return { files, removedFiles };
          };

          analyzer = {
            async getFileContent(path) {
              const override = wasmOverrides.get(path);
              if (override !== undefined) return override;
              const bytes = hostFs!.read(path);
              return bytes ? decoder.decode(bytes) : '';
            },
            async updateFileContent(updates) {
              for (const { filePath, content } of updates) {
                wasmOverrides.set(filePath, content);
              }
              return wasmCompiler.updateFileContent(updates);
            },
            async invalidateFiles(updates) {
              const expanded: { filePath: string; updateType: number }[] = [];
              const seen = new Set<string>();
              const push = (filePath: string, updateType: number) => {
                const key = `${updateType}:${filePath}`;
                if (!seen.has(key)) {
                  seen.add(key);
                  expanded.push({ filePath, updateType });
                }
              };
              for (const u of updates) {
                wasmOverrides.delete(u.filePath);
                push(u.filePath, u.updateType);
                // If a CSS partial or external resource changed, also invalidate owning
                // components so `transformStyle` re-runs fresh.
                const depKey = sourceFileOf(
                  checkKey(fromAnalyzerPath(u.filePath)),
                );
                for (const owner of dependents.get(depKey) ?? []) {
                  push(toAnalyzerPath(owner), FILE_CHANGED);
                }
              }
              return wasmCompiler.invalidateFiles(expanded);
            },
            close() {
              wasmCompiler.close();
            },
          };

          const wasmCompilerFacade: NgpCompiler & {
            hmrUpdateTarget?: string;
          } = {
            fileCache: new Map(),
            optimize,
            async *analyzeOptimized() {
              yield await compileWasmChunk();
            },
            async *analyzeOptimizedDelta() {
              yield await compileWasmChunk();
            },
            async *analyze() {
              yield await compileWasmChunk();
            },
            async *analyzeDelta() {
              yield await compileWasmChunk();
            },
            async prepareChunk() {
              return undefined;
            },
            async processFile(path) {
              const file = wasmCompiled.get(path);
              if (this.hmrUpdateTarget) {
                const hmrUpdateModule = await wasmCompiler.emitHmrUpdateModule(
                  path,
                  this.hmrUpdateTarget,
                );
                return {
                  magicString: file
                    ? toMagicString(file)
                    : ({
                        toString: () => '',
                        generateMap: () => undefined,
                      } as unknown as MagicString),
                  hmrUpdateModule,
                };
              }
              if (!file) {
                throw new Error(`WasmCompiler did not compile ${path}`);
              }
              return {
                magicString: toMagicString(file),
                diagnostics: [],
                tcb: file.tcbCode ? { code: file.tcbCode } : null,
              };
            },
          };
          compiler = wasmCompilerFacade;
        } else {
          analyzer = await api.createAnalyzer(toAnalyzerPath(tsconfig), {
            ...ngp.analyzerOptions,
            enableHmr: hmr,
            hostFs,
          });
          if (!useHostFs && analyzerReplacementShims.size > 0) {
            await analyzer.updateFileContent(
              [...analyzerReplacementShims].map(([filePath, content]) => ({
                filePath: toAnalyzerPath(filePath),
                content,
              })),
            );
          }
        }
        pending = indexChunks();
      }
      await pending;
      for (const path of dependents.keys()) {
        this.addWatchFile(path);
      }
    },
    transformIndexHtml() {
      if (!backgroundTypeChecking() || resolvedConfig.server.hmr === false) {
        return;
      }
      const base = resolvedConfig.base?.startsWith('/')
        ? resolvedConfig.base
        : '/';
      return [
        {
          tag: 'script',
          attrs: {
            type: 'module',
            src: posix.join(base, CLEAR_OVERLAY_MODULE_ID),
          },
          injectTo: 'head',
        },
      ];
    },
    resolveId: {
      filter: {
        id: [RESOLVE_ANGULAR_VIRTUAL_ID_RE, RESOLVE_CLEAR_OVERLAY_ID_RE],
      },
      handler(id, importer) {
        if (backgroundTypeChecking() && id === CLEAR_OVERLAY_MODULE_ID) {
          return RESOLVED_CLEAR_OVERLAY_ID;
        }
        return resolveAngularVirtualId(id, importer, {
          jit: false,
          resolvedConfig: sharedCtx?.resolvedConfig ?? resolvedConfig,
          allowedVirtualRawPaths,
        });
      },
    },
    load: {
      filter: {
        id: [LOAD_ANGULAR_VIRTUAL_ID_RE, LOAD_CLEAR_OVERLAY_ID_RE],
      },
      async handler(id) {
        if (backgroundTypeChecking() && id === RESOLVED_CLEAR_OVERLAY_ID) {
          return CLEAR_OVERLAY_CLIENT_CODE;
        }
        return loadAngularVirtualModule(
          this,
          id,
          sharedCtx?.resolvedConfig ?? resolvedConfig,
          allowedVirtualRawPaths,
        );
      },
    },
    transform: {
      filter: transformHookFilter,
      async handler(code, id) {
        const activeTransformFilter =
          sharedCtx?.transformFilter ?? transformFilter;
        const filePath = vite.normalizePath(id.split('?')[0]);
        const sourceFormat = scanner.sourceFormatOf(filePath);
        if (
          !(sourceFormat ? sourceFilter(id) : filter(id)) ||
          activeTransformFilter?.(code, id) === false
        ) {
          return;
        }
        const backgroundCheck =
          !sourceFormat &&
          !filesByPath.has(resolveProgramFile(filePath)) &&
          backgroundTypeChecking()
            ? beginBackgroundCheck(checkKey(filePath))
            : undefined;
        await pending;
        let lowered: NgpLoweredModule | undefined;
        let compiledFile = sourceFormat
          ? filePath
          : resolveProgramFile(filePath);
        if (sourceFormat) {
          const sourceFile = canonicalPath(filePath);
          const format = moduleFormatOf(sourceFile);
          if (!format) {
            this.error(
              `${filePath} is outside ${dirname(resolveTsConfigPath())}, where '${sourceFormat.name}' modules are compiled from.`,
            );
          }
          lowered = await withSourceLock(async () => {
            const result = await lowerForTransform(
              sourceFile,
              format,
              code,
              (spec, importer) =>
                this.resolve(spec, importer, { skipSelf: true }),
            );
            await syncProgramFiles();
            return result;
          });
          if (!lowered) {
            this.error(`${filePath} was removed while it was compiled.`);
          }
          if (lowered.error) {
            this.error({
              message: lowered.error.message,
              id: filePath,
              loc: lowered.error.loc && {
                file: filePath,
                ...lowered.error.loc,
              },
            });
          }
          compiledFile = `${sourceFile}.ts`;
          // Transform the module again when a component it looked up changes
          for (const dependency of scanner.dependenciesOf(sourceFile)) {
            this.addWatchFile(dependency);
          }
        }
        const compiledCode = lowered ? lowered.code : code;
        const watch = (path: string) => this.addWatchFile(path);
        const hadCachedOutput = output.has(compiledFile);
        let result: NgpResult | undefined;
        try {
          result = await compileFile(compiledFile, watch);
        } catch (error) {
          // A failed compile stays cached until its file is updated, so only
          // report it if it compiled this content
          if (
            !sources.has(compiledFile) ||
            sources.get(compiledFile) === compiledCode
          ) {
            throw error;
          }
        }
        if (
          filesByPath.has(compiledFile) &&
          sources.get(compiledFile) !== compiledCode
        ) {
          if (lowered) analyzed.set(compiledFile, compiledCode);
          await enqueueIndex(() =>
            analyzer!.updateFileContent([
              {
                filePath: toAnalyzerPath(compiledFile),
                content: compiledCode,
              },
            ]),
          );
          result = await compileFile(compiledFile, watch);
        } else if (
          hadCachedOutput &&
          result &&
          backgroundTypeChecking() &&
          options.disableTypeChecking !== true
        ) {
          const entry = filesByPath.get(compiledFile);
          const key = checkKey(compiledFile);
          if (
            entry &&
            backgroundErrors.has(key) &&
            !backgroundChecks.has(key)
          ) {
            const recheck = beginBackgroundCheck(key);
            await checkTypes(
              fromAnalyzerPath(entry.file.filePath),
              compiledCode,
              result.tcb?.code,
              recheck,
            );
          }
        } else if (!result && lowered) {
          this.error(
            `${filePath} is not part of the TypeScript program of ${resolveTsConfigPath()}. Import it, or add it to the tsconfig's \`include\`.`,
          );
        } else if (!result && options.disableTypeChecking !== true) {
          await checkTypes(filePath, code, undefined, backgroundCheck);
        }
        let source = result?.magicString.toString() ?? code;
        if (result) {
          const analyzerFile = filesByPath.get(compiledFile)!.file.filePath;
          if (analyzerFile !== filePath) {
            // Component HMR ids name the analyzer's file; the dev server knows the module
            source = source.replaceAll(
              encodeURIComponent(`${analyzerFile}@`),
              encodeURIComponent(`${filePath}@`),
            );
          }
        }
        const map = result?.magicString.generateMap({
          source: compiledFile,
          includeContent: true,
          hires: true,
        });
        const transpiled = await transpile(source, compiledFile, map);
        const outputMap =
          lowered && transpiled.map
            ? lowered.mapToSource(JSON.stringify(transpiled.map))
            : transpiled.map;
        if (outputMap) {
          emittedMaps.set(
            filePath,
            typeof outputMap === 'string'
              ? outputMap
              : JSON.stringify(outputMap),
          );
        }
        return {
          code: transpiled.code,
          map: outputMap as vite.Rollup.SourceMapInput,
        };
      },
    },
    async handleHotUpdate(ctx) {
      if (
        sharedCtx
          ? sharedCtx.hmr.isIgnoredFile(ctx.file)
          : isIgnoredHmrFile(ctx.file)
      ) {
        return [];
      }
      const normPath = vite.normalizePath(ctx.file);
      const resolvedPath = resolveProgramFile(normPath);
      const sourceFile = canonicalPath(ctx.file);
      const programFile = programFileOf(sourceFile);
      const updates = await withSourceLock(async () => {
        // Lowered again in `watchChange`, which runs first
        const relowered = reloweredByChange.get(sourceFile) ?? [];
        reloweredByChange.delete(sourceFile);
        const lowered = programFile
          ? sourceModules.get(programFile)?.lowered
          : undefined;
        // In place only for a module that lowered without errors, which no
        // other module was lowered again against
        const componentUpdates =
          hmr &&
          !lowered?.error &&
          relowered.every((file) => file === programFile)
            ? await findComponentUpdates(
                programFile ?? resolvedPath,
                lowered ? () => lowered.code : ctx.read,
              )
            : [];
        if (
          !programFile &&
          !(
            analyzerReplacementShims.size > 0 &&
            analyzerReplacementShims.has(
              resolveReplacementPath(ctx.file, false),
            )
          )
        ) {
          for (const owner of dependents.get(checkKey(ctx.file)) ?? []) {
            output.delete(owner);
          }
          await enqueueIndex(() =>
            analyzer!.invalidateFiles([
              {
                filePath: toAnalyzerPath(resolvedPath),
                updateType: FILE_CHANGED,
              },
            ]),
          );
        }
        await syncProgramFiles();
        return componentUpdates;
      });
      if (updates.length && (await sendComponentUpdates(updates, ctx.server))) {
        return [];
      }
      hmrUpdateCode.clear();
      componentUpdates.classNames.clear();
      sharedCtx?.hmr.clearPendingUpdates();
      ctx.server.moduleGraph.invalidateAll();
      ctx.server.ws.send({ type: 'full-reload' });
      return [];
    },
    async buildEnd(error) {
      if (error || watchMode || !typeChecker) return;
      const typeErrors = await typeChecker.flushQueue();
      if (typeErrors.length) {
        throw new Error(typeErrors.join('\n'));
      }
    },
    async closeBundle() {
      // The dev environments share one checker and analyzer.
      if (watchMode && this.environment.name !== 'client') return;
      activeBuilds = Math.max(0, activeBuilds - 1);
      if (activeBuilds > 0) return;
      await pending.catch(() => undefined);
      if (watchMode) await Promise.allSettled(output.values());
      if (activeBuilds > 0) return;
      backgroundChecks.clear();
      backgroundErrors.clear();
      const checker = typeChecker;
      if (watchMode) {
        await checker?.close().catch((error) => {
          resolvedConfig.logger.error(String(error));
        });
      }
      typeChecker = undefined;
      try {
        analyzer?.close();
      } finally {
        analyzer = undefined;
        compiler = undefined;
        filesByPath.clear();
        chunkContexts.clear();
        output.clear();
        emittedMaps.clear();
        sources.clear();
        dependents.clear();
        wasmStyleDepsByOwner.clear();
        sourceModules.clear();
        analyzed.clear();
        analyzerReplacementShims.clear();
        typeCheckerReplacementShims.clear();
        replacementsByWith.clear();
        if (!watchMode) {
          releaseCssPreprocessorWorkers();
          // Vite can begin the next watch build while the backend closes.
          await checker?.close();
        }
      }
    },
  };
}
