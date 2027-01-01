import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { union } from 'es-toolkit';
import * as compilerCli from '@angular/compiler-cli';
import type { NgtscProgram } from '@angular/compiler-cli';
import type * as ts from 'typescript';
import type * as vite from 'vite';
import {
  normalizePath,
  preprocessCSS,
  type ModuleNode,
  type Plugin,
  type ResolvedConfig,
  type ViteDevServer,
} from 'vite';

import {
  createAngularBuildContext,
  isAngularBuildContext,
  resolveHmrRootDirs,
  type AngularBuildContext,
  type AngularBuildContextOptions,
} from './angular-build-context.js';
import {
  StyleUrlsResolver,
  TemplateUrlsResolver,
} from './component-resolvers.js';
import { ANGULAR_DECORATOR_CALL_RE } from './compiler/constants.js';
import {
  findTemplateOwnerModules,
  getModulesForChangedFile,
  handleDirectComponentStyleHmr,
  isModuleForChangedResource,
  markModuleSelfAccepting,
} from './component-styles-plugin.js';
import {
  COMPONENT_STYLE_SHEET_RE,
  isComponentStyleSheet,
} from './encapsulation-plugin.js';
import {
  augmentHostWithCaching,
  augmentHostWithModuleResolution,
  augmentHostWithResources,
  augmentProgramWithVersioning,
  getFileVersion,
  mergeTransformers,
  trackInput,
  trackSystemInputs,
} from './host.js';
import { createHotUpdateBatcher } from './hot-update-batch.js';
import type { EmitFileResult } from './models.js';
import type {
  FileReplacementSSR,
  FileReplacementWith,
} from './plugins/file-replacements.plugin.js';
import {
  describeStylesheetContent,
  injectViteIgnoreForHmrMetadata,
  stripNonProgramTypeScript,
} from './utils/compilation-shared.js';
import { releaseCssPreprocessorWorkers } from './utils/css-preprocessor-workers.js';
import {
  activateDeferredDebug,
  debugCompiler,
  debugCompilerV,
  debugEmit,
  debugEmitV,
  debugHmr,
  debugHmrV,
  debugStyles,
} from './utils/debug.js';
import {
  createJitResourceTransformer,
  SourceFileCache,
} from './utils/devkit.js';
import { collectHmrCandidates } from './utils/hmr-candidates.js';
import { toJitInlineStyleId } from './utils/jit-inline-styles.js';
import {
  createDepOptimizerConfig,
  EXCLUDED_TS_EXT_REGEX,
  isProdMode,
  TS_EXT_REGEX,
} from './utils/plugin-config.js';
import { getJsTransformConfigKey } from './utils/rolldown.js';
import { markStylePathSafe } from './utils/safe-module-paths.js';
import type { SourceFileCache as SourceFileCacheType } from './utils/source-file-cache.js';
import { registerVirtualRawPath } from './utils/virtual-resources.js';
import {
  LOAD_ANGULAR_VIRTUAL_ID_RE,
  loadAngularVirtualModule,
  RESOLVE_ANGULAR_VIRTUAL_ID_RE,
  resolveAngularVirtualId,
} from './virtual-modules-plugin.js';

const require = createRequire(import.meta.url);

interface DeclarationFile {
  declarationFileDir: string;
  declarationPath: string;
  data: string;
}

export interface FileMetadataResult {
  errors?: string[];
  warnings?: string[];
  hmrUpdateCodes?: Map<string, string>;
  hmrEligible?: boolean;
}

export function evictDeletedFileMetadata(
  file: string,
  {
    classNamesMap,
    fileTransformMap,
  }: {
    classNamesMap: Map<string, Set<string>>;
    fileTransformMap: Map<string, string>;
  },
): void {
  const normalizedFile = normalizePath(file.split('?')[0]);
  classNamesMap.delete(normalizedFile);
  fileTransformMap.delete(normalizedFile);
}

export function createFsWatcherCacheInvalidator(
  invalidateFsCaches: () => void,
  invalidateTsconfigCaches: () => void,
  performCompilation: () => Promise<void>,
): () => Promise<void> {
  return async (): Promise<void> => {
    invalidateFsCaches();
    invalidateTsconfigCaches();
    await performCompilation();
  };
}

/**
 * Compiles Angular TypeScript sources using `@angular/compiler-cli` (`NgtscProgram`).
 */
export function ngtscCompilePlugin(
  ctxOrOptions?: AngularBuildContext | AngularBuildContextOptions,
): Plugin {
  const ctx = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions
    : createAngularBuildContext({
        ...ctxOrOptions,
        compilationBackend: 'ngtsc',
      });

  const ts = require('typescript') as typeof import('typescript');

  let cachedBuilder:
    | ts.BuilderProgram
    | ts.EmitAndSemanticDiagnosticsBuilderProgram
    | undefined;
  let nextProgram: NgtscProgram | undefined;
  let cachedHost: ts.CompilerHost | undefined;
  let cachedHostKey: string | undefined;

  function invalidateFsCaches(): void {
    ctx.tsconfigResolver.invalidateIncludeCache();
  }

  function invalidateTsconfigCaches(): void {
    ctx.tsconfigResolver.invalidateTsconfigCaches();
    cachedHost = undefined;
    cachedHostKey = undefined;
  }

  const sourceFileCache: SourceFileCacheType = new SourceFileCache();
  const tsSourceFileCache = new Map<string, ts.SourceFile>();

  function invalidateSourceFiles(files: Set<string>): void {
    for (const file of files) {
      tsSourceFileCache.delete(normalizePath(file));
    }
    sourceFileCache.invalidate(files);
  }

  const { jit, isTest } = ctx.options;
  const isBuildWatch = (): boolean =>
    !jit &&
    !isTest &&
    ctx.resolvedConfig?.command === 'build' &&
    !!ctx.resolvedConfig.build?.watch;
  // Version of each file the last `vite build --watch` compilation depends on,
  // `undefined` for the ones it looked for and didn't find.
  const buildInputs = new Map<string, string | undefined>();
  const buildLinks = new Map<string, string>();
  let viteServer: ViteDevServer | undefined;

  const styleUrlsResolver = new StyleUrlsResolver();
  const templateUrlsResolver = new TemplateUrlsResolver();
  let outputFile: ((file: string) => void) | undefined;
  const outputFiles = new Map<string, EmitFileResult>();

  // Vite resolves module ids through symlinks unless `resolve.preserveSymlinks`
  // is enabled, while the TypeScript program names files by the tsconfig path
  // as given. Match Vite's symlink policy so `/var/...` and `/private/var/...`
  // (macOS) or a symlinked workspace name the same file when symlinks are
  // resolved, while linked workspace libraries keep their symlinked paths
  // under `node_modules/` when `preserveSymlinks` is enabled.
  const realPaths = new Map<string, string>();
  const resolveProgramPath = (file: string): string => {
    const normalizedFile = normalizePath(file);
    if (ctx.resolvedConfig?.resolve?.preserveSymlinks) {
      return normalizedFile;
    }
    const cachedPath = realPaths.get(normalizedFile);
    if (cachedPath !== undefined) {
      return cachedPath;
    }

    let realPath: string;
    try {
      realPath = normalizePath(realpathSync.native(normalizedFile));
    } catch {
      // Not on disk (yet): leave it as is and don't cache it.
      return normalizedFile;
    }
    realPaths.set(normalizedFile, realPath);
    return realPath;
  };

  // TypeScript keeps the path of a relative import through a symlink, so a
  // program can have the same file under both paths.
  const getProgramPaths = (file: string): Set<string> =>
    new Set([resolveProgramPath(file), normalizePath(file)]);

  const normalizeEmitterLookupId = (file: string): string => {
    const normalizedFile = normalizePath(file);

    if (!normalizedFile.startsWith('/@fs/')) {
      return resolveProgramPath(normalizedFile);
    }

    const fsPath = normalizedFile
      .slice('/@fs'.length)
      .replace(/^\/([A-Za-z]:\/)/, '$1');

    return resolveProgramPath(fsPath);
  };

  const describeEmitMarkers = (content: string) => ({
    contentLength: content.length,
    hasCmp: content.includes('ɵcmp'),
    hasFac: content.includes('ɵfac'),
    hasProv: content.includes('ɵprov'),
    hasDecorate: content.includes('__decorate'),
    hasMetadata: content.includes('__metadata'),
  });

  const fileEmitter = (file: string): EmitFileResult | undefined => {
    const normalizedFile = normalizeEmitterLookupId(file);
    const hadCachedEmit = outputFiles.has(normalizedFile);
    outputFile?.(normalizedFile);
    const emittedResult = outputFiles.get(normalizedFile);
    debugEmitV('fileEmitter lookup', {
      requestFile: file,
      normalizedFile,
      hadCachedEmit,
      hasOutputFileHook: !!outputFile,
      emitted: !!emittedResult,
      knownOutputCount: outputFiles.size,
      contentLength: emittedResult?.content?.length ?? 0,
      errorCount: emittedResult?.errors?.length ?? 0,
      warningCount: emittedResult?.warnings?.length ?? 0,
    });
    return emittedResult;
  };

  ctx.hmr.setFileEmitter((file, className) => ({
    hmrUpdateCode: ctx.hmr.getPendingUpdate(
      normalizeEmitterLookupId(file),
      className,
    ),
  }));

  const compilerApi = {
    angularCompiler: true as const,
    getTsConfigPath: (): string => ctx.resolveTsConfigPath(),
    getSourceMap: (id: string): string | undefined =>
      outputFiles.get(normalizeEmitterLookupId(id))?.map,
    hasEmitted: (id: string): boolean =>
      outputFiles.has(normalizeEmitterLookupId(id)),
  };

  ctx.registerCompiler({
    name: '@analogjs/vite-plugin-angular',
    getTsConfigPath: compilerApi.getTsConfigPath,
    getSourceMap: compilerApi.getSourceMap,
    hasEmitted: compilerApi.hasEmitted,
  });

  let initialCompilation = false;
  let activeBuilds = 0;
  let closeRequested = false;
  // A build reports every file's type errors at `buildEnd`, as `ng build` does,
  // rather than stopping at the first file. Keyed by environment name.
  const buildErrors = new Map<string, Set<string>>();
  const declarationFiles: DeclarationFile[] = [];
  const fileTransformMap = new Map<string, string>();
  const pendingWatcherChangedFiles = new Set<string>();
  const componentStyleDeps = new Map<string, Set<string>>();
  let styleTransform: (
    code: string,
    filename: string,
  ) => Promise<vite.PreprocessCSSResult>;
  let pendingCompilation: Promise<void> | null = null;
  let compilationLock = Promise.resolve();
  const pendingChangedFiles = new Set<string>();
  const hotUpdates = createHotUpdateBatcher((ids) => {
    const changedFiles = [...pendingChangedFiles];
    pendingChangedFiles.clear();
    return performCompilation(ctx.resolvedConfig!, ids, changedFiles);
  });
  function scheduleHotUpdate(file: string, ids: string[]): Promise<void> {
    pendingChangedFiles.add(normalizePath(file.split('?')[0]));
    return hotUpdates.schedule(file, ids);
  }

  function releaseCompilation(): void {
    cachedBuilder = undefined;
    nextProgram = undefined;
    cachedHost = undefined;
    cachedHostKey = undefined;
    outputFile = undefined;
    outputFiles.clear();
    realPaths.clear();
    fileTransformMap.clear();
    pendingChangedFiles.clear();
    pendingWatcherChangedFiles.clear();
    componentStyleDeps.clear();
    buildInputs.clear();
    buildLinks.clear();
    tsSourceFileCache.clear();
    sourceFileCache.clear();
    sourceFileCache.modifiedFiles.clear();
    sourceFileCache.babelFileCache?.clear();
    sourceFileCache.typeScriptFileCache?.clear();
    sourceFileCache.referencedFiles = undefined;
    ctx.tsconfigResolver.invalidateAll();
    releaseCssPreprocessorWorkers();
    ctx.styles.clear();
  }

  async function closeCompilation(): Promise<void> {
    closeRequested = false;
    hotUpdates.close();
    await compilationLock;
    declarationFiles.forEach(
      ({ declarationFileDir, declarationPath, data }) => {
        mkdirSync(declarationFileDir, { recursive: true });
        writeFileSync(declarationPath, data, 'utf-8');
      },
    );
    declarationFiles.length = 0;
    // Vite closes the bundle after every `vite build --watch` rebuild.
    if (!isBuildWatch()) {
      releaseCompilation();
    }
  }

  /**
   * Starts the next compilation from scratch. Environments that are still
   * building keep emitting from the previous program until it is replaced.
   */
  function resetCompilation(): void {
    const emitFromPreviousProgram = outputFile;
    releaseCompilation();
    outputFile = emitFromPreviousProgram;
  }

  /**
   * Files to recompile since the last `vite build --watch` compilation, or
   * `undefined` if its program can't be reused. Compares file versions
   * because the bundler doesn't watch files outside its module graph, such as
   * type-only imports.
   */
  function takeChangedBuildInputs(): string[] | undefined {
    const program = nextProgram?.compiler.getCurrentProgram();
    // A preprocessor can read files that aren't tracked.
    if (!program || ctx.stylePreprocessor) {
      return undefined;
    }
    for (const [path, target] of buildLinks) {
      if (ts.sys.realpath?.(path) !== target) {
        return undefined;
      }
    }

    const changedFiles = new Set<string>();
    for (const [file, previousVersion] of buildInputs) {
      const version = getFileVersion(file);
      if (version === previousVersion) {
        continue;
      }
      const isAddedOrDeleted =
        version === undefined || previousVersion === undefined;
      if (isAddedOrDeleted) {
        return undefined;
      }
      const styleOwners = [...componentStyleDeps]
        .filter(([, deps]) =>
          [...deps].some((dep) => dep === file || dirname(dep) === file),
        )
        .map(([owner]) => owner);
      const isOnlyResource =
        !program.getSourceFile(file) &&
        (styleOwners.length > 0 || findCompilerResourceOwners(file).length > 0);
      if (!isOnlyResource && !isSelfContainedModule(program, file)) {
        return undefined;
      }
      changedFiles.add(file);
      styleOwners.forEach((owner) => changedFiles.add(owner));
    }
    changedFiles.forEach((file) => buildInputs.delete(file));
    return [...changedFiles];
  }

  /**
   * Whether a source only affects the files that import it, both before and
   * after its change. Scripts and `declare global` reach files that don't.
   */
  function isSelfContainedModule(program: ts.Program, file: string): boolean {
    const previousSource = program.getSourceFile(file);
    if (!previousSource || previousSource.isDeclarationFile) {
      return false;
    }
    const source = ts.createSourceFile(
      file,
      ts.sys.readFile(file) ?? '',
      ts.ScriptTarget.Latest,
    );
    return ![previousSource, source].some(mayDeclareGlobals);
  }

  /** Whether files that don't import a file can still see its declarations. */
  function mayDeclareGlobals(sourceFile: ts.SourceFile): boolean {
    return (
      !ts.isExternalModule(sourceFile) ||
      sourceFile.statements.some(ts.isModuleDeclaration)
    );
  }

  /** An edit to an import can add or remove some of these without changing them. */
  function getGlobalFiles(program: ts.Program): string {
    return program
      .getSourceFiles()
      .filter(mayDeclareGlobals)
      .map((sourceFile) => sourceFile.fileName)
      .join('\n');
  }

  function normalizeSourceMapSources(map: string, id: string): string {
    const sourceMap = JSON.parse(map) as {
      sources?: string[];
      sourceRoot?: string;
    };
    const sourceDirectory = dirname(id);
    const sourceRoot = sourceMap.sourceRoot ?? '';
    sourceMap.sources = sourceMap.sources?.map((source) => {
      if (isAbsolute(source) || /^[a-z][a-z\d+.-]*:/i.test(source)) {
        return normalizePath(source);
      }
      return normalizePath(resolve(sourceDirectory, sourceRoot, source));
    });
    delete sourceMap.sourceRoot;
    return JSON.stringify(sourceMap);
  }

  async function performCompilation(
    config: ResolvedConfig,
    ids?: string[],
    changedFiles?: string[],
  ): Promise<void> {
    let releaseLock: (() => unknown) | undefined;
    const previousLock = compilationLock;
    compilationLock = new Promise<void>((r) => {
      releaseLock = r;
    });
    try {
      await previousLock;
      await ctx.refreshIntegrations(config);
      await _doPerformCompilation(config, ids, changedFiles);
    } catch (error) {
      if (isBuildWatch()) {
        resetCompilation();
      }
      throw error;
    } finally {
      releaseLock!();
    }
  }

  /**
   * This method shares mutable state and performs the actual compilation work.
   * It should not be called concurrently. Use `performCompilation` which wraps
   * this method in a lock to ensure only one compilation runs at a time.
   */
  async function _doPerformCompilation(
    config: ResolvedConfig,
    ids?: string[],
    changedFiles?: string[],
  ): Promise<void> {
    const isProd = isProdMode(config.mode);
    const buildWatch = isBuildWatch();
    const startTime = Date.now();
    if (buildWatch) {
      // A symlink can point somewhere else now.
      realPaths.clear();
      ctx.tsconfigResolver.invalidateAll();
      changedFiles = takeChangedBuildInputs();
      if (!changedFiles) {
        resetCompilation();
      }
    }
    const previousProgram = nextProgram;
    const watcherChangedFiles =
      !changedFiles?.length && pendingWatcherChangedFiles.size > 0
        ? [...pendingWatcherChangedFiles]
        : [];
    if (watcherChangedFiles.length > 0) {
      pendingWatcherChangedFiles.clear();
    }
    const actualChangedFiles = changedFiles?.length
      ? changedFiles
      : [...(ids ?? []), ...watcherChangedFiles];
    const staleSourceFiles = new Map<string, ts.SourceFile>();
    if (previousProgram && actualChangedFiles.length > 0) {
      const prevTsProgram = previousProgram.compiler.getCurrentProgram();
      for (const file of actualChangedFiles) {
        for (const programFile of getProgramPaths(file)) {
          const staleSource = prevTsProgram.getSourceFile(programFile);
          if (staleSource) {
            staleSourceFiles.set(programFile, staleSource);
          }
        }
      }
    }

    const modifiedFiles = new Set<string>();
    for (const file of [...(ids ?? []), ...actualChangedFiles]) {
      const normalized = normalizePath(file);
      const programFile = resolveProgramPath(file);
      modifiedFiles.add(normalized);
      modifiedFiles.add(programFile);
      fileTransformMap.delete(file);
      fileTransformMap.delete(normalized);
      fileTransformMap.delete(programFile);
      componentStyleDeps.delete(programFile);
    }
    invalidateSourceFiles(modifiedFiles);

    const resolvedTsConfigPath = ctx.resolveTsConfigPath();
    const cached = ctx.tsconfigResolver.getCachedTsconfigOptions(
      resolvedTsConfigPath,
      config,
    );

    // Clone options before mutation (preserve cache purity)
    const tsCompilerOptions = { ...cached.options };
    let rootNames = [...cached.rootNames];

    if (
      config.resolve?.preserveSymlinks ??
      ctx.resolvedConfig?.resolve?.preserveSymlinks
    ) {
      tsCompilerOptions['preserveSymlinks'] = true;
    }

    if (ctx.shouldExternalizeStyles()) {
      tsCompilerOptions['externalRuntimeStyles'] = true;
    }

    if (ctx.shouldEnableLiveReload()) {
      tsCompilerOptions['_enableHmr'] = true;
      // Workaround for https://github.com/angular/angular/issues/59310
      tsCompilerOptions['supportTestBed'] = true;
    }

    debugCompiler('tsCompilerOptions (NgtscProgram path)', {
      liveReload: ctx.options.liveReload,
      viteHmr: ctx.hasViteHmrTransport(),
      externalizeStylesRequested: ctx.externalizeStylesRequested,
      shouldExternalize: ctx.shouldExternalizeStyles(),
      externalRuntimeStyles: !!tsCompilerOptions['externalRuntimeStyles'],
      hmrEnabled: !!tsCompilerOptions['_enableHmr'],
    });

    if (tsCompilerOptions['compilationMode'] === 'partial') {
      // These options can't be false in partial mode
      tsCompilerOptions['supportTestBed'] = true;
      tsCompilerOptions['supportJitMode'] = true;
    }

    if (!isTest && config.build?.lib) {
      tsCompilerOptions['declaration'] = true;
      tsCompilerOptions['declarationMap'] = ctx.watchMode;
      tsCompilerOptions['inlineSources'] = true;
    }

    if (isTest) {
      // Allow `TestBed.overrideXXX()` APIs.
      tsCompilerOptions['supportTestBed'] = true;
    }

    if (ctx.options.disableTypeChecking && !tsCompilerOptions['declaration']) {
      // TypeScript otherwise checks each file it emits. Declarations are left
      // alone, because their emit reports errors of its own.
      tsCompilerOptions['noCheck'] = true;
    }

    const replacements = ctx.options.fileReplacements.map((rp) =>
      join(
        ctx.options.workspaceRoot,
        (rp as FileReplacementSSR).ssr || (rp as FileReplacementWith).with,
      ),
    );
    // Merge + dedupe root names
    rootNames = [
      ...new Set(
        union(
          union(rootNames, ctx.tsconfigResolver.ensureIncludeCache()),
          replacements,
        ).map(resolveProgramPath),
      ),
    ];
    const hostKey = JSON.stringify(
      buildWatch ? [tsCompilerOptions, rootNames] : tsCompilerOptions,
    );
    let host: ts.CompilerHost;

    if (buildWatch && nextProgram) {
      if (cachedHostKey !== hostKey) {
        resetCompilation();
      } else if (!changedFiles?.length) {
        return;
      }
    }

    if (cachedHost && cachedHostKey === hostKey) {
      host = cachedHost;
    } else {
      const cachedSystem: ts.System = {
        ...ts.sys,
        readFile(path: string, encoding?: string) {
          const normalized = normalizePath(path);
          if (fileTransformMap.has(normalized)) {
            return fileTransformMap.get(normalized);
          }

          const file = ts.sys.readFile.call(null, path, encoding);

          if (file) {
            fileTransformMap.set(normalized, file);
          }

          return file;
        },
      };
      host = ts.createIncrementalCompilerHost(
        tsCompilerOptions,
        // `fileTransformMap` holds what the previous build passed to
        // `transform`, so a rebuild has to read from disk.
        buildWatch
          ? trackSystemInputs(ts.sys, buildInputs, buildLinks)
          : cachedSystem,
      );
      augmentHostWithModuleResolution(host, tsCompilerOptions);
      if (ctx.shouldEnableLiveReload() && !host.useCaseSensitiveFileNames()) {
        ctx.hmr.getCanonicalFileName = host.getCanonicalFileName.bind(host);
      }
      cachedHost = host;
      cachedHostKey = hostKey;

      // Only store cache if in watch mode
      if (ctx.watchMode || buildWatch) {
        augmentHostWithCaching(host, tsSourceFileCache);
      }
    }
    ctx.hmr.setRootDirs(
      resolveHmrRootDirs(tsCompilerOptions, host.getCurrentDirectory()),
    );

    if (!jit) {
      const externalizeStyles = !!tsCompilerOptions['externalRuntimeStyles'];
      const stylesheetRegistry = externalizeStyles
        ? ctx.styles.ensureRegistry()
        : ctx.styles.resetRegistry(false);
      debugStyles('stylesheet registry initialized (NgtscProgram path)', {
        externalizeStyles,
      });
      augmentHostWithResources(host, styleTransform, {
        inlineStylesExtension: ctx.options.inlineStylesExtension,
        isProd,
        stylesheetRegistry,
        sourceFileCache,
        stylePreprocessor: ctx.stylePreprocessor,
        logger: ctx.resolvedConfig?.logger,
        isBuild: ctx.resolvedConfig?.command === 'build',
        onStyleDependencies: (containingFile, deps) => {
          const owner = resolveProgramPath(containingFile);
          let tracked = componentStyleDeps.get(owner);
          if (!tracked) {
            tracked = new Set<string>();
            componentStyleDeps.set(owner, tracked);
          }
          for (const dep of deps) {
            tracked.add(normalizePath(dep));
            if (buildWatch) {
              trackInput(buildInputs, dep, startTime);
              // Vite expands a glob dependency to the files that match now.
              trackInput(buildInputs, dirname(dep), startTime);
            }
          }
        },
      });
    }

    /**
     * Creates a new NgtscProgram to analyze/re-analyze
     * the source files and create a file emitter.
     * This is shared between an initial build and a hot update.
     */
    let typeScriptProgram: ts.Program;
    let angularProgram: NgtscProgram | undefined;
    let angularCompiler: NgtscProgram['compiler'] | undefined;
    // Declaration changes can invalidate diagnostics in unchanged consumers.
    let builder:
      | ts.BuilderProgram
      | ts.EmitAndSemanticDiagnosticsBuilderProgram;
    const oldBuilder = ids?.some((id) => EXCLUDED_TS_EXT_REGEX.test(id))
      ? undefined
      : (cachedBuilder ?? ts.readBuilderProgram(tsCompilerOptions, host));

    if (!jit) {
      // Create the Angular specific program that contains the Angular compiler
      angularProgram = new compilerCli.NgtscProgram(
        rootNames,
        tsCompilerOptions,
        host,
        nextProgram,
      );
      angularCompiler = angularProgram.compiler;
      typeScriptProgram = angularProgram.compiler.getCurrentProgram();
      augmentProgramWithVersioning(typeScriptProgram);

      builder = ts.createEmitAndSemanticDiagnosticsBuilderProgram(
        typeScriptProgram,
        host,
        oldBuilder as ts.EmitAndSemanticDiagnosticsBuilderProgram,
      );

      nextProgram = angularProgram;
    } else {
      builder = ts.createEmitAndSemanticDiagnosticsBuilderProgram(
        rootNames,
        tsCompilerOptions,
        host,
        oldBuilder as ts.EmitAndSemanticDiagnosticsBuilderProgram,
      );

      typeScriptProgram = builder.getProgram();
    }

    if (!ctx.watchMode && !buildWatch) {
      // When not in watch mode, the startup cost of the incremental analysis can be avoided by
      // using an abstract builder that only wraps a TypeScript program.
      builder = ts.createAbstractBuilder(typeScriptProgram, host, oldBuilder);
    }
    cachedBuilder = builder;

    if (angularCompiler) {
      await angularCompiler.analyzeAsync();

      if (buildWatch) {
        // ngtsc only hands its analysis to the next program once template
        // diagnostics were requested, which never happens without type checking:
        // https://github.com/angular/angular/blob/v22.0.0/packages/compiler-cli/src/ngtsc/core/src/compiler.ts
        angularCompiler.incrementalStrategy?.setIncrementalState?.(
          angularCompiler.incrementalCompilation.state,
          typeScriptProgram,
        );
      }

      if (!ctx.options.disableTypeChecking) {
        // TypeScript builds the program diagnostics lazily and records why each
        // file is in the program as an index into `referencedFiles`, which
        // includes the shim references Angular tags onto every source file.
        // `prepareEmit()` below removes those tags, so a diagnostic that
        // explains a file (e.g. TS6059 for a file outside `rootDir`) would
        // otherwise throw while it is built for the first file's diagnostics.
        typeScriptProgram.getOptionsDiagnostics();
      }
    }

    // Gate component HMR updates with Angular CLI's candidate rule: only
    // edits confined to component templates/styles produce HMR payloads; any
    // TS logic or unsupported metadata edit clears pending updates so Vite
    // performs a full reload.
    const batchHmrUpdates = new Map<string, Map<string, string>>();
    if (
      ctx.shouldEnableLiveReload() &&
      angularProgram &&
      angularCompiler &&
      previousProgram &&
      actualChangedFiles.length > 0
    ) {
      const changedProgramFiles = new Set(
        actualChangedFiles.map(resolveProgramPath),
      );
      const candidates = collectHmrCandidates(
        changedProgramFiles,
        angularProgram,
        staleSourceFiles,
      );

      let aborted = false;
      const checkedErrorFiles = new Set<string>();
      for (const node of candidates) {
        if (!ts.isClassDeclaration(node) || !node.name) {
          continue;
        }
        const sourceFile = node.getSourceFile();
        const candidateFile = normalizePath(sourceFile.fileName);

        if (!checkedErrorFiles.has(candidateFile)) {
          checkedErrorFiles.add(candidateFile);
          const candidateDiagnostics = getDiagnosticsForSourceFile(
            sourceFile,
            !!ctx.options.disableTypeChecking,
            builder,
            angularCompiler,
          );
          if (
            candidateDiagnostics.some(
              (d) => d.category === ts.DiagnosticCategory?.Error,
            )
          ) {
            aborted = true;
            break;
          }
        }

        const updateCode = angularCompiler.emitHmrUpdateModule(node);
        if (updateCode == null) {
          aborted = true;
          break;
        }

        const className = node.name.getText();
        let fileUpdates = batchHmrUpdates.get(candidateFile);
        if (!fileUpdates) {
          fileUpdates = new Map<string, string>();
          batchHmrUpdates.set(candidateFile, fileUpdates);
        }
        fileUpdates.set(className, updateCode);
        debugHmr('NgtscProgram emitHmrUpdateModule', {
          file: candidateFile,
          className,
        });
      }

      if (aborted || batchHmrUpdates.size === 0) {
        batchHmrUpdates.clear();
        ctx.hmr.clearPendingUpdates();
      } else {
        for (const [candidateFile, fileUpdates] of batchHmrUpdates) {
          ctx.hmr.registerComponentPath(candidateFile);
          for (const [className, updateCode] of fileUpdates) {
            ctx.hmr.addClassName(candidateFile, className);
            ctx.hmr.setPendingUpdate(candidateFile, className, updateCode);
          }
        }
      }
    } else if (actualChangedFiles.length > 0) {
      ctx.hmr.clearPendingUpdates();
    }

    const beforeTransformers = jit
      ? [
          compilerCli.constructorParametersDownlevelTransform(
            builder.getProgram(),
          ),
          createJitResourceTransformer(() =>
            builder.getProgram().getTypeChecker(),
          ),
        ]
      : [];

    const transformers = mergeTransformers(
      { before: beforeTransformers },
      jit ? {} : angularCompiler!.prepareEmit().transformers,
    );

    const fileMetadata = getFileMetadata(
      builder,
      angularCompiler,
      // HMR update modules are only needed by the dev server.
      ctx.watchMode && ctx.options.liveReload,
      ctx.options.disableTypeChecking,
      ctx.hmr.classNames,
      batchHmrUpdates,
    );

    const writeFileCallback: ts.WriteFileCallback = (
      _filename,
      content,
      _a,
      _b,
      sourceFiles,
    ) => {
      if (!sourceFiles?.length) {
        return;
      }

      const filename = normalizePath(sourceFiles[0].fileName);

      // Skip declaration outputs and declaration source files.
      if (
        filename.includes('ngtypecheck.ts') ||
        _filename.endsWith('.d.ts') ||
        _filename.endsWith('.d.mts') ||
        _filename.endsWith('.d.cts')
      ) {
        return;
      }

      // TS emits the .js.map file separately — attach it to the entry for
      // the same source file so the transform hook can return the map and
      // coverage tools can chain maps back to the original TS. The .map can
      // arrive before or after the .js, so upsert in either order. Match
      // only `.js.map` (not `.d.ts.map`) so a future `declarationMap: true`
      // doesn't clobber the JS source map with the declaration map.
      if (/\.[cm]?js\.map$/.test(_filename)) {
        const existing = outputFiles.get(filename);
        outputFiles.set(filename, {
          ...(existing ?? { dependencies: [] }),
          map: content,
        });
        return;
      }

      // A build has to collect diagnostics too, unless type checking is off.
      const metadata =
        ctx.watchMode || !ctx.options.disableTypeChecking
          ? fileMetadata(filename)
          : {};
      if (ctx.hmr.classNames.get(filename)?.size) {
        ctx.hmr.registerComponentPath(filename);
      } else if (ctx.hmr.getCanonicalFileName) {
        ctx.hmr.removeComponentPath(filename);
      }
      const existing = outputFiles.get(filename);

      outputFiles.set(filename, {
        ...(existing ?? {}),
        content,
        dependencies: [],
        errors: metadata.errors,
        warnings: metadata.warnings,
        hmrUpdateCodes: metadata.hmrUpdateCodes,
        hmrEligible: metadata.hmrEligible,
      });
      debugEmitV('registered ngtsc output', {
        filename,
        ...describeEmitMarkers(content),
        errorCount: metadata.errors?.length ?? 0,
        warningCount: metadata.warnings?.length ?? 0,
        hmrEligible: !!metadata.hmrEligible,
        knownOutputCount: outputFiles.size,
      });
    };

    const writeOutputFile = (id: string): void => {
      const sourceFile = builder.getSourceFile(resolveProgramPath(id));
      if (!sourceFile) {
        return;
      }

      // Library builds need every declaration file written again.
      const reusableOutput =
        buildWatch && !tsCompilerOptions['declaration']
          ? outputFiles.get(normalizePath(sourceFile.fileName))
          : undefined;
      if (reusableOutput) {
        if (!ctx.options.disableTypeChecking) {
          // Another file can change these diagnostics without changing the emit.
          Object.assign(reusableOutput, fileMetadata(sourceFile.fileName));
        }
        return;
      }

      let content = '';
      let map: string | undefined;
      let mapFilename: string | undefined;
      builder.emit(
        sourceFile,
        (filename, data) => {
          if (/\.[cm]?js$/.test(filename)) {
            content = data;
          }

          if (/\.[cm]?js\.map$/.test(filename)) {
            map = data;
            mapFilename = filename;
          }

          if (
            !ctx.watchMode &&
            !isTest &&
            /\.d\.ts/.test(filename) &&
            !filename.includes('.ngtypecheck.')
          ) {
            // output to library root instead /src
            const root = resolveProgramPath(config.root);
            const relativePath = normalizePath(
              relative(root, filename),
            ).replace(/^src\//, '');
            const declarationPath = resolve(
              root,
              config.build.outDir,
              relativePath,
            );

            declarationFiles.push({
              declarationFileDir: dirname(declarationPath),
              declarationPath,
              data,
            });
          }
        },
        undefined /* cancellationToken */,
        undefined /* emitOnlyDtsFiles */,
        transformers,
      );

      writeFileCallback(id, content, false, undefined, [sourceFile]);
      if (map !== undefined && mapFilename !== undefined) {
        // Use the filename TypeScript emitted (handles `.cts`/`.mts` as well
        // as `.ts`) instead of regex-replacing the source `.ts` extension.
        writeFileCallback(mapFilename, map, false, undefined, [sourceFile]);
      }

      if (angularCompiler) {
        angularCompiler.incrementalCompilation.recordSuccessfulEmit(sourceFile);
      }
    };

    if (ctx.watchMode) {
      const idsToEmit = new Set([...(ids ?? []), ...batchHmrUpdates.keys()]);
      if (idsToEmit.size > 0) {
        idsToEmit.forEach((id) => writeOutputFile(id));
      } else if (isTest) {
        /**
         * Only block the server from starting up
         * during testing.
         */
        while (
          (
            builder as ts.EmitAndSemanticDiagnosticsBuilderProgram
          ).emitNextAffectedFile(
            writeFileCallback,
            undefined,
            undefined,
            transformers,
          )
        ) {
          /* empty */
        }
      }
    }

    if (buildWatch && angularCompiler) {
      if (
        previousProgram &&
        getGlobalFiles(typeScriptProgram) !==
          getGlobalFiles(previousProgram.compiler.getCurrentProgram())
      ) {
        outputFiles.clear();
      }
      const changedSources = new Set<string>();
      // Other files only see a file's declarations.
      const changedDeclarations = new Set<string>();
      const changedPaths = new Set(
        actualChangedFiles.flatMap((file) => [...getProgramPaths(file)]),
      );
      for (const programFile of changedPaths) {
        const sourceFile = builder.getSourceFile(programFile);
        const staleSourceFile = staleSourceFiles.get(programFile);
        if (!sourceFile || sourceFile.text === staleSourceFile?.text) {
          continue;
        }
        changedSources.add(sourceFile.fileName);
        if (
          !staleSourceFile ||
          !previousProgram ||
          getDeclarations(typeScriptProgram, sourceFile) !==
            getDeclarations(
              previousProgram.compiler.getCurrentProgram(),
              staleSourceFile,
            )
        ) {
          changedDeclarations.add(sourceFile.fileName);
        }
      }
      // The dependencies are transitive, so when none of them changed, none of
      // those files is affected either.
      const unaffected = new Set<string>();
      const isAffected = (sourceFile: ts.SourceFile): boolean => {
        if (changedSources.has(sourceFile.fileName)) {
          return true;
        }
        if (
          changedDeclarations.size === 0 ||
          unaffected.has(sourceFile.fileName)
        ) {
          return false;
        }
        const dependencies = builder.getAllDependencies(sourceFile);
        if (dependencies.some((file) => changedDeclarations.has(file))) {
          return true;
        }
        dependencies.forEach((file) => unaffected.add(file));
        return false;
      };
      for (const file of outputFiles.keys()) {
        const sourceFile = builder.getSourceFile(file);
        // `safeToSkipEmit` covers Angular semantics. TypeScript also inlines
        // `const enum` values and elides imports based on other files.
        if (
          !sourceFile ||
          !angularCompiler.incrementalCompilation.safeToSkipEmit?.(
            sourceFile,
          ) ||
          isAffected(sourceFile)
        ) {
          outputFiles.delete(file);
        }
      }
    }

    if (!isTest) {
      /**
       * Perf: Output files on demand so the dev server
       * isn't blocked when emitting files.
       */
      outputFile = writeOutputFile;
    }
  }

  function findCompilerResourceOwners(resourceFile: string): string[] {
    const compiler = nextProgram?.compiler;
    if (!compiler) {
      return [];
    }
    const candidates = new Set([
      resolveProgramPath(resourceFile),
      normalizePath(resourceFile.split('?')[0]),
    ]);
    const isHtml = /\.(html|htm)$/i.test(resourceFile);
    const owners = new Set<string>();
    for (const candidate of candidates) {
      const nodes = isHtml
        ? compiler.getComponentsWithTemplateFile(candidate)
        : compiler.getComponentsWithStyleFile(candidate);
      for (const node of nodes) {
        owners.add(normalizePath(node.getSourceFile().fileName));
      }
    }
    return [...owners];
  }

  return {
    name: '@analogjs/vite-plugin-angular',
    api: compilerApi,
    async config(config, { command, mode }) {
      activateDeferredDebug(command);
      const resolution = ctx.initConfig(config, { command, mode });

      // Do a preliminary resolution for dep optimizer (before configResolved)
      const preliminaryTsConfigPath = ctx.resolveTsConfigPath();

      const jsTransformConfigKey = getJsTransformConfigKey(this?.meta);

      const depOptimizer = createDepOptimizerConfig({
        tsconfig: preliminaryTsConfigPath,
        isProd: resolution.isProd,
        jit: ctx.options.jit,
        watchMode: ctx.watchMode,
        isTest: ctx.options.isTest,
        isAstroIntegration: ctx.options.isAstroIntegration,
        meta: this?.meta,
      });

      return {
        ...(config[jsTransformConfigKey] === undefined
          ? { [jsTransformConfigKey]: false as const }
          : {}),
        ...depOptimizer,
      };
    },
    configResolved(config) {
      ctx.setResolvedConfig(config);
      realPaths.clear();

      if (!jit) {
        styleTransform = (code: string, filename: string) =>
          preprocessCSS(code, filename, config);
      }
    },
    configureServer(server) {
      viteServer = server;
      hotUpdates.configureServer(server);
      server.httpServer?.once('close', () => {
        realPaths.clear();
      });

      // Add/unlink changes the TypeScript program shape, not just file
      // contents, so we need to invalidate both include discovery and the
      // cached tsconfig root names before recompiling.
      const invalidateCompilationOnFsChange = createFsWatcherCacheInvalidator(
        invalidateFsCaches,
        invalidateTsconfigCaches,
        () => performCompilation(ctx.resolvedConfig!),
      );
      server.watcher.on('add', (file) => {
        if (EXCLUDED_TS_EXT_REGEX.test(file)) {
          invalidateSourceFiles(
            new Set([normalizePath(file), resolveProgramPath(file)]),
          );
        }
        return invalidateCompilationOnFsChange();
      });
      server.watcher.on('unlink', (file) => {
        const id = normalizePath(file);
        const programPath = resolveProgramPath(file);
        realPaths.delete(id);
        const keys = new Set([id, programPath]);
        for (const key of keys) {
          outputFiles.delete(key);
          tsSourceFileCache.delete(key);
          componentStyleDeps.delete(key);
          ctx.hmr.removeComponentPath(key);
          ctx.hmr.deletePendingUpdate(key);
          ctx.styles.registry?.removeSource(key);
          evictDeletedFileMetadata(key, {
            classNamesMap: ctx.hmr.classNames,
            fileTransformMap,
          });
        }
        sourceFileCache.invalidate(keys);
        return invalidateCompilationOnFsChange();
      });
      server.watcher.on('change', (file) => {
        const normalized = normalizePath(file);
        const programFile = resolveProgramPath(file);
        fileTransformMap.delete(file);
        fileTransformMap.delete(normalized);
        fileTransformMap.delete(programFile);
        if (file.includes('tsconfig')) {
          invalidateTsconfigCaches();
        }
        if (isTest || !ctx.hasViteHmrTransport()) {
          pendingWatcherChangedFiles.add(normalized);
        }
      });
    },
    async buildStart() {
      activeBuilds++;
      // Vite keys its CSS preprocessor worker cache by the top-level resolved
      // config object. Passing `this.environment.config` misses that cache
      // and falls back to a worker Vite never closes, which keeps Vitest
      // from exiting after AOT tests with `.scss` styleUrls. (#2556)
      if (!jit) {
        styleTransform = (code: string, filename: string) =>
          preprocessCSS(code, filename, ctx.resolvedConfig!);
      }

      // Browser mode also creates a server that may never transform TypeScript.
      if (!ctx.deferInitialCompilation) {
        pendingCompilation = performCompilation(
          (this.environment?.config as unknown as ResolvedConfig | undefined) ??
            ctx.resolvedConfig!,
        );
        await pendingCompilation;
        pendingCompilation = null;

        initialCompilation = true;
      }
    },
    async buildEnd(): Promise<void> {
      const environment = this.environment?.name ?? '';
      const errors = [...(buildErrors.get(environment) ?? [])];
      buildErrors.delete(environment);
      // Environments (e.g. client and ssr) build in parallel and share this
      // plugin's compilation state, so only reset after the last one ends.
      activeBuilds = Math.max(0, activeBuilds - 1);
      if (activeBuilds === 0) {
        if (closeRequested) {
          await closeCompilation();
        } else if (!ctx.watchMode && !isBuildWatch()) {
          releaseCompilation();
        }
      }
      if (errors.length > 0) {
        this.error(
          `${errors.length} TypeScript/Angular error(s):\n\n${errors.join('\n\n')}`,
        );
      }
    },
    async handleHotUpdate(hmrCtx) {
      if (ctx.hmr.isIgnoredFile(hmrCtx.file)) {
        debugHmr('ignored file change', { file: hmrCtx.file });
        return [];
      }

      if (TS_EXT_REGEX.test(hmrCtx.file)) {
        const [fileId] = hmrCtx.file.split('?');
        const programFileId = normalizeEmitterLookupId(fileId);
        const hadComponentClasses =
          !!ctx.hmr.classNames.get(programFileId)?.size;
        debugHmr('TS file changed', { file: hmrCtx.file, fileId });

        await scheduleHotUpdate(hmrCtx.file, [fileId]);

        // Every request for an inline stylesheet resolves to one stable
        // synthetic module per style (`<file>.<Class>-<n>.css?direct&ngcomp=…`),
        // whatever content hash the component asks for. The recompile above
        // registered the new content, so drop Vite's cached transform of those
        // modules; otherwise the dev server keeps serving the old CSS until it
        // restarts.
        for (const source of ctx.styles.registry?.getSourcesForOwner(
          programFileId,
        ) ?? []) {
          hmrCtx.server.moduleGraph
            .getModulesByFile(source)
            ?.forEach((mod) => hmrCtx.server.moduleGraph.invalidateModule(mod));
        }

        if (EXCLUDED_TS_EXT_REGEX.test(fileId)) {
          // Declaration dependencies have no runtime modules for Vite to invalidate.
          hmrCtx.server.moduleGraph.invalidateAll();
          hmrCtx.server.ws.send({ type: 'full-reload', triggeredBy: fileId });
          return [];
        }

        let result: EmitFileResult | undefined;

        if (ctx.shouldEnableLiveReload()) {
          result = fileEmitter(fileId);
          const fileClassNames = ctx.hmr.classNames.get(programFileId);
          debugHmr('TS file emitted', {
            fileId,
            hmrEligible: !!result?.hmrEligible,
            hasClassName: !!fileClassNames?.size,
          });
          debugHmrV('ts hmr evaluation', {
            file: hmrCtx.file,
            fileId,
            hasResult: !!result,
            hmrEligible: !!result?.hmrEligible,
            hasClassName: !!fileClassNames?.size,
            classNames: fileClassNames ? [...fileClassNames] : undefined,
            updateCodes: result?.hmrUpdateCodes
              ? Object.fromEntries(
                  [...result.hmrUpdateCodes].map(([name, code]) => [
                    name,
                    describeStylesheetContent(code),
                  ]),
                )
              : undefined,
            errors: result?.errors?.length ?? 0,
            warnings: result?.warnings?.length ?? 0,
            hint: result?.hmrEligible
              ? 'A TS-side component change, including inline template edits, produced an Angular HMR payload.'
              : 'No Angular HMR payload was emitted for this TS change; the change may not affect component template state.',
          });
        }

        const tsUpdateIds =
          ctx.shouldEnableLiveReload() &&
          result?.hmrEligible &&
          result.hmrUpdateCodes?.size
            ? ctx.hmr.toComponentUpdateIds(fileId, result.hmrUpdateCodes.keys())
            : [];

        if (tsUpdateIds.length > 0) {
          for (const relativeFileId of tsUpdateIds) {
            debugHmr('sending component update', { relativeFileId });
            debugHmrV('ts hmr component update payload', {
              file: hmrCtx.file,
              fileId,
              relativeFileId,
            });
            ctx.hmr.sendComponentUpdate(hmrCtx.server, relativeFileId);
          }

          return hmrCtx.modules.map((mod) => {
            if (mod.id === hmrCtx.file) {
              return markModuleSelfAccepting(mod);
            }

            return mod;
          });
        }

        if (
          ctx.shouldEnableLiveReload() &&
          (hadComponentClasses || !!ctx.hmr.classNames.get(programFileId)?.size)
        ) {
          hmrCtx.modules.forEach((mod) =>
            hmrCtx.server.moduleGraph.invalidateModule(mod),
          );
          hmrCtx.server.ws.send({ type: 'full-reload', triggeredBy: fileId });
          return [];
        }

        return hmrCtx.modules;
      }

      if (/\.(html|htm|css|less|sass|scss)$/.test(hmrCtx.file)) {
        debugHmr('resource file changed', { file: hmrCtx.file });
        const resourceFile = hmrCtx.file.split('?')[0];
        fileTransformMap.delete(normalizePath(resourceFile));
        fileTransformMap.delete(resolveProgramPath(resourceFile));
        // Angular component resources frequently enter HMR with incomplete
        // watcher context. In practice `ctx.modules` may only contain the
        // source file, only the `?direct` module, or nothing at all after a
        // TS-driven component refresh. Resolve the full live module set from
        // Vite's module graph and our stylesheet registry before deciding how
        // to hot update the resource.
        const stylesheetRegistry = ctx.styles.registry;
        const fileModules = await getModulesForChangedFile(
          hmrCtx.server,
          hmrCtx.file,
          hmrCtx.modules,
          stylesheetRegistry,
        );
        /**
         * Check to see if this was a direct request
         * for an external resource (styles, html).
         */
        const directModules = fileModules.filter(
          (mod) =>
            !!mod.id &&
            mod.id.includes('?direct') &&
            isModuleForChangedResource(mod, hmrCtx.file, stylesheetRegistry),
        );
        const isDirect = directModules[0];
        const isInline = fileModules.find(
          (mod) =>
            !!mod.id &&
            mod.id.includes('?inline') &&
            isModuleForChangedResource(mod, hmrCtx.file, stylesheetRegistry),
        );
        debugHmrV('resource direct/inline detection', {
          file: hmrCtx.file,
          hasDirect: !!isDirect,
          directIds: directModules.map((mod) => mod.id),
          hasInline: !!isInline,
          inlineId: isInline?.id,
        });

        if (isDirect || isInline) {
          if (ctx.shouldExternalizeStyles() && directModules.length > 0) {
            const directComponentStyleModules = directModules.filter(
              (mod) =>
                !!mod.id &&
                !!mod.file &&
                mod.type === 'css' &&
                isComponentStyleSheet(mod.id),
            );
            debugHmrV('resource direct branch', {
              file: hmrCtx.file,
              directIds: directComponentStyleModules.map((mod) => mod.id),
              shouldExternalize: ctx.shouldExternalizeStyles(),
              isComponentStyle: directComponentStyleModules.length > 0,
            });
            if (directComponentStyleModules.length > 0) {
              return handleDirectComponentStyleHmr({
                server: hmrCtx.server,
                file: hmrCtx.file,
                directModule: directComponentStyleModules[0],
                directModules: directComponentStyleModules,
                fileModules,
                stylesheetRegistry,
                stylePreprocessor: ctx.stylePreprocessor,
              });
            }
          }
          return fileModules;
        }

        // Resolve owning TS components from Angular's compiler resource graph
        // first (works for arbitrary templateUrl/styleUrl filenames and shared
        // resources), then merge Vite importers and filename fallback.
        const ownerModulesById = new Map<string, ModuleNode>();
        const ownerIdsSet = new Set<string>();

        for (const ownerFile of findCompilerResourceOwners(hmrCtx.file)) {
          ownerIdsSet.add(ownerFile);
          hmrCtx.server.moduleGraph
            .getModulesByFile(ownerFile)
            ?.forEach((mod) => {
              if (mod.id) {
                ownerModulesById.set(mod.id, mod);
              }
            });
          const byId = hmrCtx.server.moduleGraph.getModuleById?.(ownerFile);
          if (byId?.id) {
            ownerModulesById.set(byId.id, byId);
          }
        }

        for (const mod of fileModules) {
          for (const imp of mod.importers) {
            if (imp.id) {
              ownerIdsSet.add(imp.id);
              ownerModulesById.set(imp.id, imp);
            }
          }
        }

        if (ownerIdsSet.size === 0 && /\.(html|htm)$/.test(hmrCtx.file)) {
          for (const mod of findTemplateOwnerModules(
            hmrCtx.server,
            hmrCtx.file,
          )) {
            if (mod.id) {
              ownerIdsSet.add(mod.id);
              ownerModulesById.set(mod.id, mod);
            }
          }
        }

        const ownerIds = [...ownerIdsSet];
        const ownerModules = [...ownerModulesById.values()];
        if (ownerIds.length === 0) {
          return [];
        }

        ownerModules.forEach((mod) =>
          hmrCtx.server.moduleGraph.invalidateModule(mod),
        );
        await scheduleHotUpdate(hmrCtx.file, ownerIds);

        const mods: ModuleNode[] = [];
        const componentUpdateIds: string[] = [];
        for (const ownerId of ownerIds) {
          const emitted =
            outputFiles.get(normalizeEmitterLookupId(ownerId)) ??
            fileEmitter(ownerId);
          if (
            ctx.shouldEnableLiveReload() &&
            emitted?.hmrEligible &&
            emitted.hmrUpdateCodes?.size
          ) {
            componentUpdateIds.push(
              ...ctx.hmr.toComponentUpdateIds(
                ownerId,
                emitted.hmrUpdateCodes.keys(),
              ),
            );
          } else {
            const ownerMod = ownerModulesById.get(ownerId);
            if (ownerMod) {
              mods.push(ownerMod);
            }
          }
        }
        debugHmrV('resource owner analysis', {
          file: hmrCtx.file,
          fileModuleCount: fileModules.length,
          ownerIds,
          componentUpdateIds,
          mods: mods.map((mod) => mod.id),
        });

        if (componentUpdateIds.length > 0) {
          debugHmr('resource component updates', {
            file: hmrCtx.file,
            updateCount: componentUpdateIds.length,
          });
          for (const relativeFileId of componentUpdateIds) {
            ctx.hmr.sendComponentUpdate(hmrCtx.server, relativeFileId);
          }

          if (mods.length === 0) {
            if (fileModules.length > 0) {
              return fileModules.map((mod) => {
                if (mod.id === hmrCtx.file) {
                  return markModuleSelfAccepting(mod);
                }

                return mod;
              });
            }

            return ownerModules.map((mod) => markModuleSelfAccepting(mod));
          }
        }

        return mods;
      }

      // clear pending HMR updates on unrecognized file changes
      debugHmr('full reload — unrecognized file type', { file: hmrCtx.file });
      ctx.hmr.clearPendingUpdates();
      return hmrCtx.modules;
    },
    resolveId: {
      filter: {
        id: [RESOLVE_ANGULAR_VIRTUAL_ID_RE, COMPONENT_STYLE_SHEET_RE],
      },
      handler(id, importer) {
        const virtualId = resolveAngularVirtualId(id, importer, {
          jit,
          resolvedConfig: ctx.resolvedConfig,
          allowedVirtualRawPaths: ctx.virtualRawPaths,
        });
        if (virtualId !== undefined) {
          return virtualId;
        }

        return ctx.styles.resolveComponentStyleId(id);
      },
    },
    load: {
      filter: {
        id: [LOAD_ANGULAR_VIRTUAL_ID_RE, COMPONENT_STYLE_SHEET_RE],
      },
      async handler(id) {
        const virtualModule = await loadAngularVirtualModule(
          this,
          id,
          ctx.resolvedConfig,
          ctx.virtualRawPaths,
        );
        if (virtualModule !== undefined) {
          return virtualModule;
        }

        return ctx.styles.loadComponentStyle(id);
      },
    },
    transform: {
      filter: {
        id: {
          include: [TS_EXT_REGEX],
          exclude: [
            /node_modules/,
            'type=script',
            '@ng/component',
            /[?&]raw\b/,
            COMPONENT_STYLE_SHEET_RE,
          ],
        },
      },
      async handler(code, id) {
        if (isComponentStyleSheet(id)) {
          return;
        }
        if (ctx.transformFilter && !ctx.transformFilter(code, id)) {
          return;
        }

        // Encapsulation of component stylesheets is handled by the
        // separate '@analogjs/vite-plugin-angular:encapsulation' plugin
        // with enforce: 'post'. This ensures @tailwindcss/vite (enforce:
        // 'pre') fully resolves @apply directives — including those inside
        // :host {} — before Angular's ShadowCss rewrites selectors. (#2293)

        if (id.includes('.ts?')) {
          // Strip the query string off the ID
          // in case of a dynamically loaded file
          id = id.replace(/\?(.*)/, '');
        }

        const programId = normalizeEmitterLookupId(id);
        fileTransformMap.set(programId, code);

        /**
         * Re-analyze on each transform
         * for test(Vitest)
         */
        if (isTest) {
          if (ctx.deferInitialCompilation && !initialCompilation) {
            // Do full initial compilation
            pendingCompilation = performCompilation(
              (this.environment?.config as unknown as
                | ResolvedConfig
                | undefined) ?? ctx.resolvedConfig!,
            );
            initialCompilation = true;
          }

          const tsMod = viteServer?.moduleGraph.getModuleById(id);
          if (tsMod) {
            const invalidated = tsMod.lastInvalidationTimestamp;

            if (ctx.testWatchMode && invalidated) {
              pendingCompilation = performCompilation(
                (this.environment?.config as unknown as
                  | ResolvedConfig
                  | undefined) ?? ctx.resolvedConfig!,
                [id],
              );
            }
          }
        }

        const hasComponent = code.includes('@Component');
        debugCompilerV('transform', {
          id,
          codeLength: code.length,
          hasComponent,
        });
        // Resource URLs are only consumed for watch-file registration and
        // JIT rewrites, so skip resolution entirely in prod AOT builds.
        const resolveResourceUrls = hasComponent && (ctx.watchMode || jit);
        const templateUrls = resolveResourceUrls
          ? templateUrlsResolver.resolve(code, id)
          : [];
        const styleUrls = resolveResourceUrls
          ? styleUrlsResolver.resolve(code, id)
          : [];

        if (resolveResourceUrls && ctx.watchMode) {
          for (const urlSet of [...templateUrls, ...styleUrls]) {
            // `urlSet` is a string where a relative path is joined with an
            // absolute path using the `|` symbol.
            // For example: `./app.component.html|/home/projects/analog/src/app/app.component.html`.
            const [, absoluteFileUrl] = urlSet.split('|');
            this.addWatchFile(absoluteFileUrl);
          }
        }

        if (pendingCompilation) {
          await pendingCompilation;
          pendingCompilation = null;
        }
        await hotUpdates.wait();

        if (ctx.watchMode) {
          const styleDeps = componentStyleDeps.get(
            normalizeEmitterLookupId(id),
          );
          if (styleDeps) {
            for (const dep of styleDeps) {
              this.addWatchFile(dep);
            }
          }
        }

        const typescriptResult = fileEmitter(id);
        if (!typescriptResult) {
          debugCompilerV('transform skip (file not emitted by Angular)', {
            id,
          });
          // File not in the Angular program — skip and let other plugins
          // or Vite's built-in transform handle it. Warn if it looks like
          // an Angular file that should have been compiled.
          const isAngular =
            !id.includes('@ng/component') &&
            ANGULAR_DECORATOR_CALL_RE.test(code);
          debugEmit('transform emit miss', {
            id,
            normalizedId: normalizeEmitterLookupId(id),
            knownOutputCount: outputFiles.size,
            hasOutputFileHook: !!outputFile,
            isAngular,
          });

          if (isAngular) {
            this.warn(
              `[@analogjs/vite-plugin-angular]: "${id}" contains Angular decorators but is not in the TypeScript program. ` +
                `Ensure it is included in your tsconfig.`,
            );
            return;
          }

          if (this.environment?.name === 'nitro') {
            return stripNonProgramTypeScript(code, id);
          }

          return;
        }

        if (typescriptResult.warnings && typescriptResult.warnings.length > 0) {
          this.warn(`${typescriptResult.warnings.join('\n')}`);
        }

        if (typescriptResult.errors && typescriptResult.errors.length > 0) {
          // Watch builds fail here too: Rollup only attaches the watch files
          // to errors thrown while building the graph, so an error from
          // `buildEnd` would leave the watcher without files to rebuild on.
          const buildWatch = (this.environment?.config ?? ctx.resolvedConfig)
            ?.build?.watch;
          if (ctx.watchMode || buildWatch) {
            this.error(`${typescriptResult.errors.join('\n')}`);
          } else {
            const environment = this.environment?.name ?? '';
            const errors = buildErrors.get(environment) ?? new Set<string>();
            // A Set: query variants of one file report its errors once
            for (const error of typescriptResult.errors) {
              errors.add(ts.flattenDiagnosticMessageText(error, '\n'));
            }
            buildErrors.set(environment, errors);
          }
        }

        let data = typescriptResult.content ?? '';
        debugEmitV('transform emit hit', {
          id,
          normalizedId: normalizeEmitterLookupId(id),
          ...describeEmitMarkers(data),
          errorCount: typescriptResult.errors?.length ?? 0,
          warningCount: typescriptResult.warnings?.length ?? 0,
        });

        if (jit && data.includes('angular:jit:')) {
          // The emitted id carries the base64 of the entire stylesheet,
          // and the bundler derives chunk names from it — hash it so a
          // large inline style can't produce an over-long filename (#2459).
          data = data.replace(
            /angular:jit:style:inline;([A-Za-z0-9+/=]*)/g,
            (_match, encodedStyles) =>
              toJitInlineStyleId(encodedStyles, isTest),
          );

          // Templates use virtual ids (no extension) so Vite's asset/CSS
          // plugins don't interfere. (#2263)
          templateUrls.forEach((templateUrlSet) => {
            const [templateFile, resolvedTemplateUrl] =
              templateUrlSet.split('|');
            const virtualRawId = registerVirtualRawPath(
              ctx.virtualRawPaths,
              resolvedTemplateUrl,
              ctx.resolvedConfig,
            );
            if (virtualRawId) {
              data = data.replace(
                `angular:jit:template:file;${templateFile}`,
                virtualRawId,
              );
            }
          });

          // External styles use native ?inline imports. We mark each
          // path as safe in Vite's safeModulePaths so the Denied ID
          // security check passes, and Vite's CSS pipeline handles
          // preprocessing, test.css, and browser/node differences
          // natively. (#2263, #2310)
          styleUrls.forEach((styleUrlSet) => {
            const [styleFile, resolvedStyleUrl] = styleUrlSet.split('|');
            markStylePathSafe(ctx.resolvedConfig, resolvedStyleUrl);
            data = data.replace(
              `angular:jit:style:file;${styleFile}`,
              resolvedStyleUrl + '?inline',
            );
          });
        }

        // Angular's HMR initializer emits dynamic import() calls that Vite's
        // import-analysis plugin cannot statically analyze, producing SSR
        // warnings.  The Angular compiler's IR includes a @vite-ignore comment
        // but it can be lost during TypeScript emit.  Re-inject it here so the
        // warning is suppressed regardless of the compilation path used.
        if (data.includes('HmrLoad')) {
          const hasMetaUrl = data.includes('getReplaceMetadataURL');
          debugHmrV('vite-ignore injection', {
            id,
            dataLength: data.length,
            hasMetaUrl,
          });
          if (hasMetaUrl) {
            const patched = injectViteIgnoreForHmrMetadata(data);
            if (patched !== data && !patched.includes('@vite-ignore')) {
              debugHmrV('vite-ignore regex fallback', { id });
            }
            data = patched;
          }
        }
        if (typescriptResult.map) {
          // TS emits `//# sourceMappingURL=foo.js.map` at the end of the
          // .js content, but the .map file isn't served by Vite — we
          // return the map object directly. Strip the stale reference so
          // downstream tools don't see two sourceMappingURL comments.
          data = data.replace(/\s*\/\/# sourceMappingURL=[^\r\n]*\s*$/, '');
        }

        return {
          code: data,
          map: typescriptResult.map
            ? normalizeSourceMapSources(typescriptResult.map, programId)
            : null,
        };
      },
    },
    closeWatcher() {
      releaseCompilation();
    },
    async closeBundle(): Promise<void> {
      closeRequested = true;
      if (activeBuilds === 0) {
        await closeCompilation();
      }
    },
  };
}

/** What other files can see of a file: its declarations, and the errors in them. */
function getDeclarations(program: ts.Program, sourceFile: ts.SourceFile) {
  let declarations = '';
  // The last parameter is internal. It emits without the `declaration` option,
  // which is how TypeScript's own builder finds out what a change affects.
  const emit = program.emit as (
    ...args: [...Parameters<ts.Program['emit']>, forceDtsEmit: boolean]
  ) => ts.EmitResult;
  const { diagnostics } = emit(
    sourceFile,
    (_, text) => (declarations += text),
    undefined /* cancellationToken */,
    true /* emitOnlyDtsFiles */,
    undefined /* customTransformers */,
    true /* forceDtsEmit */,
  );
  return JSON.stringify([
    declarations,
    diagnostics.map(({ messageText }) => messageText),
  ]);
}

/**
 * @internal
 */
export function getFileMetadata(
  program: ts.BuilderProgram,
  angularCompiler?: NgtscProgram['compiler'],
  hmrEnabled?: boolean,
  disableTypeChecking?: boolean,
  classNamesMap: Map<string, Set<string>> = new Map(),
  hmrCandidateUpdates?: ReadonlyMap<string, Map<string, string>>,
): (file: string) => FileMetadataResult {
  const ts = require('typescript') as typeof import('typescript');
  return (file: string): FileMetadataResult => {
    const sourceFile = program.getSourceFile(file);
    if (!sourceFile) {
      return {};
    }

    const diagnostics = getDiagnosticsForSourceFile(
      sourceFile,
      !!disableTypeChecking,
      program,
      angularCompiler,
    );

    const errors = diagnostics
      .filter((d) => d.category === ts.DiagnosticCategory?.Error)
      .map((d) => formatDiagnostic(ts, d));

    const warnings = diagnostics
      .filter((d) => d.category === ts.DiagnosticCategory?.Warning)
      .map((d) => formatDiagnostic(ts, d));

    const hmrUpdateCodes = new Map<string, string>();
    let hmrEligible = false;
    if (hmrEnabled) {
      if (hmrCandidateUpdates) {
        const componentNames = new Set<string>();
        for (const node of sourceFile.statements) {
          if (ts.isClassDeclaration(node) && node.name != null) {
            const meta = angularCompiler?.getMeta(node) as
              | { isComponent?: boolean }
              | undefined;
            if (meta?.isComponent === true) {
              componentNames.add(node.name.getText());
            }
          }
        }
        const candidateUpdates = hmrCandidateUpdates.get(file);
        if (candidateUpdates?.size) {
          for (const [className, updateCode] of candidateUpdates) {
            componentNames.add(className);
            hmrUpdateCodes.set(className, updateCode);
          }
          hmrEligible = true;
        }
        if (componentNames.size > 0) {
          classNamesMap.set(file, componentNames);
        } else {
          classNamesMap.delete(file);
        }
      } else {
        for (const node of sourceFile.statements) {
          if (ts.isClassDeclaration(node) && node.name != null) {
            const updateCode = angularCompiler?.emitHmrUpdateModule(node);
            if (updateCode) {
              const className = node.name.getText();
              hmrUpdateCodes.set(className, updateCode);
              hmrEligible = true;
              debugHmr('NgtscProgram emitHmrUpdateModule', { file, className });
            }
          }
        }

        if (hmrUpdateCodes.size > 0) {
          classNamesMap.set(file, new Set(hmrUpdateCodes.keys()));
        } else {
          classNamesMap.delete(file);
        }
      }
    }

    return {
      errors,
      warnings,
      hmrUpdateCodes: hmrUpdateCodes.size > 0 ? hmrUpdateCodes : undefined,
      hmrEligible,
    };
  };
}

/**
 * Formats a diagnostic as `ng build` does: `file:line:col - TS2322: message`,
 * with Angular's negative codes as `NG8002` and every message in the chain.
 */
function formatDiagnostic(
  ts: typeof import('typescript'),
  diagnostic: ts.Diagnostic,
): string {
  const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
  // Angular diagnostic codes are `-99` followed by the NG code
  const code =
    diagnostic.code < 0
      ? `NG${String(-diagnostic.code).slice(2)}`
      : `TS${diagnostic.code}`;
  if (!diagnostic.file || diagnostic.start === undefined) {
    return `${code}: ${message}`;
  }
  const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(
    diagnostic.start,
  );
  return `${diagnostic.file.fileName}:${line + 1}:${character + 1} - ${code}: ${message}`;
}

function getDiagnosticsForSourceFile(
  sourceFile: ts.SourceFile,
  disableTypeChecking: boolean,
  program: ts.BuilderProgram,
  angularCompiler?: NgtscProgram['compiler'],
): readonly ts.Diagnostic[] {
  const syntacticDiagnostics = program.getSyntacticDiagnostics(sourceFile);

  if (disableTypeChecking) {
    // Syntax errors are cheap to compute and the app will not run if there are any
    // So always show these types of errors regardless if type checking is disabled
    return syntacticDiagnostics;
  }

  const semanticDiagnostics = program.getSemanticDiagnostics(sourceFile);
  const angularDiagnostics = angularCompiler
    ? angularCompiler.getDiagnosticsForFile(sourceFile, 1)
    : [];
  return [
    ...syntacticDiagnostics,
    ...semanticDiagnostics,
    ...angularDiagnostics,
  ];
}
