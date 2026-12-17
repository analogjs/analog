import { type createAngularCompilation as createAngularCompilationType } from '@angular/build/private';
import { union } from 'es-toolkit';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { basename, isAbsolute, join, resolve } from 'node:path';
import {
  normalizePath,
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
} from '../angular-build-context.js';
import { composeWithCompanions } from '../companion-plugins.js';
import { ANGULAR_DECORATOR_CALL_RE } from '../compiler/constants.js';
import {
  StyleUrlsResolver,
  TemplateUrlsResolver,
} from '../component-resolvers.js';
import {
  getModulesForChangedFile,
  handleDirectComponentStyleHmr,
  isModuleForChangedResource,
  markModuleSelfAccepting,
} from '../component-styles-plugin.js';
import {
  COMPONENT_STYLE_SHEET_RE,
  isComponentStyleSheet,
} from '../encapsulation-plugin.js';
import { createHotUpdateBatcher } from '../hot-update-batch.js';
import type { EmitFileResult } from '../models.js';
import { type FileReplacement } from '../plugins/file-replacements.plugin.js';
import { normalizeStylesheetDependencies } from '../style-preprocessor.js';
import {
  preprocessStylesheetResult,
  rewriteRelativeCssImports,
} from '../stylesheet-registry.js';
import {
  DiagnosticModes,
  injectViteIgnoreForHmrMetadata,
  mapTemplateUpdatesToFiles,
  stripNonProgramTypeScript,
  toAngularCompilationFileReplacements,
} from '../utils/compilation-shared.js';
import {
  activateDeferredDebug,
  debugCompilationApi,
  debugCompiler,
  debugEmit,
  debugHmr,
  debugStyles,
  type DebugOption,
} from '../utils/debug.js';
import {
  angularFullVersion,
  createAngularCompilation,
  SourceFileCache,
} from '../utils/devkit.js';
import {
  createDepOptimizerConfig,
  TS_EXT_REGEX,
} from '../utils/plugin-config.js';
import type { SourceFileCache as SourceFileCacheType } from '../utils/source-file-cache.js';
import {
  LOAD_ANGULAR_VIRTUAL_ID_RE,
  loadAngularVirtualModule,
  RESOLVE_ANGULAR_VIRTUAL_ID_RE,
  resolveAngularVirtualId,
} from '../virtual-modules-plugin.js';

const require = createRequire(import.meta.url);

/**
 * @experimental The Angular Compilation API plugin may change in future releases.
 */
export interface AngularCompilationPluginOptions {
  tsconfig?: string | (() => string);
  workspaceRoot?: string;
  inlineStylesExtension?: string;
  jit?: boolean;
  liveReload?: boolean;
  externalizeStyles?: boolean;
  disableTypeChecking?: boolean;
  supportedBrowsers?: string[];
  fileReplacements?: FileReplacement[];
  include?: string[];
  debug?: DebugOption;
}

function assertSupportedCompilationApi(): void {
  if (
    angularFullVersion < 200100 ||
    typeof createAngularCompilation !== 'function'
  ) {
    throw new Error(
      '[@analogjs/vite-plugin-angular]: angularCompilationPlugin requires Angular v20.1 or later and a matching @angular/build package with the Compilation API.',
    );
  }
}

/**
 * Single-responsibility compiler plugin backed by Angular's `@angular/build`
 * Compilation API. Can be composed with custom pipelines via `AngularBuildContext`
 * or mounted with default companions via `angularCompilationPlugin()`.
 *
 * @experimental This plugin may change in future releases.
 */
export function compilationApiPlugin(
  ctxOrOptions?:
    | AngularBuildContext
    | AngularCompilationPluginOptions
    | AngularBuildContextOptions,
): Plugin {
  assertSupportedCompilationApi();

  const ctx = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions
    : createAngularBuildContext({
        ...ctxOrOptions,
        compilationBackend: 'compilation-api',
      });

  const ts = require('typescript') as typeof import('typescript');
  const { isTest } = ctx.options;

  // Persistent compilation instance — kept alive across rebuilds so Angular
  // can diff prior state and emit `templateUpdates` for HMR.
  let angularCompilation:
    | Awaited<ReturnType<typeof createAngularCompilationType>>
    | undefined;
  const sourceFileCache: SourceFileCacheType = new SourceFileCache();
  const outputFiles = new Map<string, EmitFileResult>();
  const pendingWatcherChangedFiles = new Set<string>();
  const styleUrlsResolver = new StyleUrlsResolver();
  const templateUrlsResolver = new TemplateUrlsResolver();
  let compilationLock = Promise.resolve();
  let pendingCompilation: Promise<void> | null = null;
  let initialCompilation = false;
  let viteServer: ViteDevServer | undefined;
  const hotUpdates = createHotUpdateBatcher((ids) =>
    performCompilation(ctx.resolvedConfig!, ids),
  );

  function resolveCompilationApiTsConfigPath(
    resolvedTsConfigPath: string,
    config: ResolvedConfig,
  ): string {
    const includedFiles = ctx.tsconfigResolver.ensureIncludeCache();
    const cached = ctx.tsconfigResolver.getCachedTsconfigOptions(
      resolvedTsConfigPath,
      config,
    );
    const expandedGraphRoots =
      ctx.tsconfigResolver.collectExpandedTsconfigRoots(
        resolvedTsConfigPath,
        config,
      );
    const mergedRootNames = union(
      union(cached.rootNames, expandedGraphRoots),
      includedFiles,
    ).map((file) => normalizePath(file));

    if (mergedRootNames.length === cached.rootNames.length) {
      return resolvedTsConfigPath;
    }

    const resolvedCacheDir = isAbsolute(config.cacheDir)
      ? config.cacheDir
      : resolve(config.root, config.cacheDir);
    const wrapperDir = join(
      resolvedCacheDir,
      'analog-angular',
      'compilation-api',
    );
    const rawTsconfig = (ts.readConfigFile(
      resolvedTsConfigPath,
      ts.sys.readFile,
    ).config ?? {}) as { references?: unknown[] };
    const wrapperPayload = {
      extends: normalizePath(resolvedTsConfigPath),
      files: [...mergedRootNames].sort(),
      ...(rawTsconfig.references ? { references: rawTsconfig.references } : {}),
    };
    const wrapperHash = createHash('sha1')
      .update(JSON.stringify(wrapperPayload))
      .digest('hex')
      .slice(0, 12);
    const wrapperPath = join(
      wrapperDir,
      `tsconfig.includes.${wrapperHash}.json`,
    );

    mkdirSync(wrapperDir, { recursive: true });
    if (!existsSync(wrapperPath)) {
      writeFileSync(
        wrapperPath,
        `${JSON.stringify(wrapperPayload, null, 2)}\n`,
        'utf-8',
      );
    }

    debugCompilationApi('generated include wrapper tsconfig', {
      originalTsconfig: resolvedTsConfigPath,
      wrapperTsconfig: wrapperPath,
      includeCount: includedFiles.length,
      rootNameCount: mergedRootNames.length,
    });

    return wrapperPath;
  }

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
      return normalizedFile;
    }
    realPaths.set(normalizedFile, realPath);
    return realPath;
  };

  const normalizeEmitterLookupId = (file: string): string => {
    const normalizedFile = normalizePath(file);
    if (!normalizedFile.startsWith('/@fs/')) return normalizedFile;
    const fsPath = normalizedFile
      .slice('/@fs'.length)
      .replace(/^\/([A-Za-z]:\/)/, '$1');
    return normalizePath(fsPath);
  };

  const lastTemplateUpdates = new Map<string, Map<string, string>>();
  const lastAffectedFiles = new Set<string>();
  // Stylesheets compiled inline into a component definition.
  const inlinedStylesheets = new Set<string>();

  let outputFile: ((file: string) => void) | undefined;
  const fileEmitter = (file: string): EmitFileResult | undefined => {
    const normalizedFile = normalizeEmitterLookupId(file);
    outputFile?.(normalizedFile);
    return outputFiles.get(normalizedFile);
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
      outputFiles.get(normalizePath(id))?.map,
    hasEmitted: (id: string): boolean =>
      outputFiles.has(normalizeEmitterLookupId(id)),
  };

  ctx.registerCompiler({
    name: '@analogjs/vite-plugin-angular-compilation-api',
    getTsConfigPath: compilerApi.getTsConfigPath,
    getSourceMap: compilerApi.getSourceMap,
    hasEmitted: compilerApi.hasEmitted,
  });

  async function performAngularCompilation(
    config: ResolvedConfig,
    ids?: string[],
  ): Promise<void> {
    const stylesheetRegistry = ctx.styles.ensureRegistry();
    const compilation = (angularCompilation ??= await (
      createAngularCompilation as typeof createAngularCompilationType
    )(!!ctx.options.jit, false));
    const watcherChangedFiles =
      pendingWatcherChangedFiles.size > 0
        ? [...pendingWatcherChangedFiles]
        : [];
    if (watcherChangedFiles.length > 0) {
      pendingWatcherChangedFiles.clear();
    }
    const allChanged = [...(ids ?? []), ...watcherChangedFiles];
    const modifiedFiles = allChanged.length
      ? new Set(allChanged.map((file) => normalizePath(file)))
      : undefined;
    if (modifiedFiles?.size) {
      sourceFileCache.invalidate(modifiedFiles);
    }
    if (modifiedFiles?.size && compilation.update) {
      debugCompilationApi('incremental update', {
        files: [...modifiedFiles],
      });
      await compilation.update(modifiedFiles);
    }

    const resolvedTsConfigPath = ctx.resolveTsConfigPath();
    const cached = ctx.tsconfigResolver.getCachedTsconfigOptions(
      resolvedTsConfigPath,
      config,
    );
    const hostCwd = ts.sys.getCurrentDirectory();
    const templateUpdateRoot = resolveHmrRootDirs(
      { rootDir: cached.options?.rootDir },
      hostCwd,
    )[0];
    ctx.hmr.setRootDirs(resolveHmrRootDirs(cached.options, hostCwd));
    const compilationApiTsConfigPath = resolveCompilationApiTsConfigPath(
      resolvedTsConfigPath,
      config,
    );
    debugEmit('compilation initialize', {
      resolvedTsConfigPath,
      compilationApiTsConfigPath,
      modifiedFileCount: modifiedFiles?.size ?? 0,
    });
    const transformCompilerOptions = (
      tsCompilerOptions: Record<string, unknown>,
    ) => {
      if (ctx.shouldExternalizeStyles()) {
        tsCompilerOptions['externalRuntimeStyles'] = true;
      }

      if (ctx.shouldEnableLiveReload()) {
        tsCompilerOptions['_enableHmr'] = true;
        tsCompilerOptions['supportTestBed'] = true;
      }

      debugCompiler('tsCompilerOptions (compilation API)', {
        liveReload: ctx.options.liveReload,
        viteHmr: ctx.hasViteHmrTransport(),
        externalizeStylesRequested: ctx.externalizeStylesRequested,
        watchMode: ctx.watchMode,
        shouldExternalize: ctx.shouldExternalizeStyles(),
        externalRuntimeStyles: !!tsCompilerOptions['externalRuntimeStyles'],
        hmrEnabled: !!tsCompilerOptions['_enableHmr'],
      });

      if (tsCompilerOptions['compilationMode'] === 'partial') {
        tsCompilerOptions['supportTestBed'] = true;
        tsCompilerOptions['supportJitMode'] = true;
      }

      if (!isTest && config.build?.lib) {
        tsCompilerOptions['declaration'] = true;
        tsCompilerOptions['declarationMap'] = ctx.watchMode;
        tsCompilerOptions['inlineSources'] = true;
      }

      if (isTest) {
        tsCompilerOptions['supportTestBed'] = true;
      }

      return tsCompilerOptions;
    };
    const compilationResult = await compilation.initialize(
      compilationApiTsConfigPath,
      {
        fileReplacements: toAngularCompilationFileReplacements(
          ctx.options.fileReplacements,
          ctx.options.workspaceRoot,
        ),
        modifiedFiles,
        async transformStylesheet(
          data: string,
          containingFile: string,
          resourceFile?: string | null,
          order?: number,
          className?: string | null,
        ) {
          if (ctx.shouldEnableLiveReload() && className && containingFile) {
            ctx.hmr.addClassName(normalizePath(containingFile), className);
          }
          if (resourceFile && !ctx.shouldExternalizeStyles()) {
            inlinedStylesheets.add(normalizePath(resourceFile));
          }

          const result = await ctx.styles.transformStylesheet({
            data,
            containingFile,
            resourceFile,
            order,
            className,
            readMissingResource: true,
            logger: config.logger,
          });

          return result?.content || '';
        },
        processWebWorker(workerFile: string) {
          return workerFile;
        },
      },
      angularFullVersion >= 220200
        ? {
            enableHmr: ctx.shouldEnableLiveReload(),
            externalRuntimeStyles: ctx.shouldExternalizeStyles(),
            includeTestMetadata: isTest || ctx.shouldEnableLiveReload(),
            instrumentForCoverage: !isTest,
          }
        : (transformCompilerOptions as unknown as Parameters<
            typeof compilation.initialize
          >[2]),
    );

    // transformStylesheet sees a stylesheet several components share for one
    // of them only, so it cannot tell when the last one drops it. The resource
    // dependencies can (@angular/build 21+); without them, a stylesheet stays
    // inlined until it is deleted.
    const resourceDependencies =
      compilationResult?.componentResourcesDependencies;
    if (resourceDependencies && !ctx.shouldExternalizeStyles()) {
      inlinedStylesheets.clear();
      for (const files of resourceDependencies.values()) {
        for (const file of files) {
          if (!/\.html?$/i.test(file)) {
            inlinedStylesheets.add(normalizePath(file));
          }
        }
      }
    }

    // Preprocess external stylesheets for Tailwind CSS @reference
    debugStyles('external stylesheets from compilation API', {
      count: compilationResult.externalStylesheets?.size ?? 0,
      hasPreprocessor: !!ctx.stylePreprocessor,
      hasInlineMap: !!stylesheetRegistry,
    });
    const preprocessStats = { total: 0, injected: 0, skipped: 0, errors: 0 };
    for (const [key, value] of compilationResult.externalStylesheets ?? []) {
      preprocessStats.total++;
      const angularHash = `${value}.css`;
      stylesheetRegistry.registerExternalRequest(angularHash, key);

      if (ctx.stylePreprocessor && existsSync(key)) {
        try {
          const rawCss = readFileSync(key, 'utf-8');
          const preprocessed = preprocessStylesheetResult(
            rawCss,
            key,
            ctx.stylePreprocessor,
          );
          const servedCss = rewriteRelativeCssImports(preprocessed.code, key);
          stylesheetRegistry.registerServedStylesheet(
            {
              publicId: angularHash,
              sourcePath: key,
              originalCode: rawCss,
              normalizedCode: servedCss,
              dependencies: normalizeStylesheetDependencies(
                preprocessed.dependencies,
              ),
              diagnostics: preprocessed.diagnostics,
              tags: preprocessed.tags,
            },
            [key, normalizePath(key), basename(key), key.replace(/^\//, '')],
          );

          if (servedCss && servedCss !== rawCss) {
            preprocessStats.injected++;
          } else {
            preprocessStats.skipped++;
          }
        } catch (e) {
          preprocessStats.errors++;
          console.warn(
            `[@analogjs/vite-plugin-angular] failed to preprocess external stylesheet: ${key}: ${e}`,
          );
        }
      } else {
        preprocessStats.skipped++;
      }
    }
    debugStyles('external stylesheet preprocessing complete', preprocessStats);

    const diagnostics = await compilation.diagnoseFiles(
      ctx.options.disableTypeChecking
        ? DiagnosticModes.All & ~DiagnosticModes.Semantic
        : DiagnosticModes.All,
    );

    const errors = diagnostics.errors?.length ? diagnostics.errors : [];
    const warnings = diagnostics.warnings?.length ? diagnostics.warnings : [];

    const templateUpdates = mapTemplateUpdatesToFiles(
      compilationResult.templateUpdates,
      [templateUpdateRoot],
    );
    lastTemplateUpdates.clear();
    if (templateUpdates.size > 0) {
      debugHmr('compilation API template updates', {
        count: templateUpdates.size,
        files: [...templateUpdates.keys()],
      });
    } else if (modifiedFiles?.size) {
      ctx.hmr.clearPendingUpdates();
    }

    const affectedFiles = Array.from(await compilation.emitAffectedFiles());
    lastAffectedFiles.clear();
    debugEmit('emitAffectedFiles summary', {
      count: affectedFiles.length,
      templateUpdateCount: templateUpdates.size,
      knownOutputCountBefore: outputFiles.size,
    });

    const recordedUpdateFiles = new Set<string>();
    for (const file of affectedFiles) {
      const normalizedFilename = normalizePath(file.filename);
      lastAffectedFiles.add(normalizedFilename);
      const updateFile = ctx.hmr.registerComponentPath(normalizedFilename);
      const matchedUpdateKey = templateUpdates.has(normalizedFilename)
        ? normalizedFilename
        : updateFile;
      const fileUpdates = templateUpdates.get(matchedUpdateKey);
      const existingUpdates =
        outputFiles.get(normalizedFilename)?.hmrUpdateCodes;
      const mergedUpdates = fileUpdates?.size
        ? new Map([...(existingUpdates ?? []), ...fileUpdates])
        : existingUpdates;

      if (fileUpdates?.size) {
        recordedUpdateFiles.add(matchedUpdateKey);
        lastTemplateUpdates.set(normalizedFilename, new Map(fileUpdates));
        for (const [className, code] of fileUpdates) {
          ctx.hmr.addClassName(normalizedFilename, className);
          ctx.hmr.setPendingUpdate(normalizedFilename, className, code);
        }
      }

      outputFiles.set(normalizedFilename, {
        content: file.contents,
        dependencies: [],
        errors: errors.map((error: { text?: string }) => error.text || ''),
        warnings: warnings.map(
          (warning: { text?: string }) => warning.text || '',
        ),
        hmrUpdateCodes: mergedUpdates?.size ? mergedUpdates : undefined,
        hmrEligible: !!fileUpdates?.size,
      });
    }

    // Also record template updates whose owning TS file was not re-emitted
    // (e.g. external .html template edits).
    for (const [updateFile, fileUpdates] of templateUpdates) {
      if (recordedUpdateFiles.has(updateFile) || !fileUpdates.size) {
        continue;
      }
      const normalizedFilename = ctx.hmr.resolveComponentFileId(updateFile);
      lastTemplateUpdates.set(normalizedFilename, new Map(fileUpdates));
      for (const [className, code] of fileUpdates) {
        ctx.hmr.addClassName(normalizedFilename, className);
        ctx.hmr.setPendingUpdate(normalizedFilename, className, code);
      }
    }

    // Free the compilation before chunks render; `transform` still reads `outputFiles`.
    if (!ctx.watchMode && !isTest) {
      await compilation.close?.();
      angularCompilation = undefined;
    }
  }

  async function performCompilation(
    config: ResolvedConfig,
    ids?: string[],
  ): Promise<void> {
    let releaseLock: (() => unknown) | undefined;
    const previousLock = compilationLock;
    compilationLock = new Promise<void>((r) => {
      releaseLock = r;
    });
    try {
      await previousLock;
      await ctx.refreshIntegrations(config);
      await performAngularCompilation(config, ids);
    } finally {
      releaseLock!();
    }
  }

  return {
    name: '@analogjs/vite-plugin-angular-compilation-api',
    api: compilerApi,
    enforce: 'pre' as const,
    async config(config, { command, mode }) {
      activateDeferredDebug(command);
      const resolution = ctx.initConfig(config, { command, mode });

      debugCompilationApi('enabled (Angular %s)', angularFullVersion);

      // Angular Compilation API handles TypeScript transforms — disable
      // esbuild/oxc so they don't compete.
      debugCompilationApi('esbuild/oxc disabled, Angular handles transforms');

      // The compilation API owns user-source transforms, but deps
      // optimization still bundles partial-compiled Angular libs from
      // node_modules (`ɵɵngDeclareInjectable/Factory`). Without the
      // linker plugin, those declarations reach the browser unprocessed
      // and Angular tries to JIT-compile them at runtime. Use the shared
      // `createDepOptimizerConfig` helper so the linker runs with identical
      // test/astro/cache arguments under both rolldown and esbuild.
      const preliminaryTsConfigPath = ctx.resolveTsConfigPath();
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
        esbuild: undefined,
        oxc: undefined,
        ...depOptimizer,
      };
    },
    async configResolved(config) {
      realPaths.clear();
      await ctx.resolveConfig(config);
      ctx.styles.resetRegistry(true);
      debugStyles('stylesheet registry initialized (Angular Compilation API)');
    },
    configureServer(server) {
      viteServer = server;
      server.httpServer?.once('close', () => {
        realPaths.clear();
      });
      if (ctx.shouldEnableLiveReload() && !ts.sys.useCaseSensitiveFileNames) {
        ctx.hmr.getCanonicalFileName = ts.createCompilerHost(
          {},
        ).getCanonicalFileName;
      }
      hotUpdates.configureServer(server);

      const invalidateCompilation = async (): Promise<void> => {
        ctx.tsconfigResolver.invalidateAll();
        await performCompilation(ctx.resolvedConfig!);
      };
      server.watcher.on('add', invalidateCompilation);
      server.watcher.on('unlink', (file) => {
        const id = normalizePath(file);
        const programPath = resolveProgramPath(file);
        realPaths.delete(id);
        const keys = new Set([id]);
        if (programPath !== id && !existsSync(programPath)) {
          keys.add(programPath);
        }
        for (const key of keys) {
          ctx.hmr.classNames.delete(key);
          ctx.hmr.removeComponentPath(key);
          ctx.hmr.deletePendingUpdate(key);
          ctx.styles.registry?.removeSource(key);
          inlinedStylesheets.delete(key);
        }
        return invalidateCompilation();
      });
      server.watcher.on('change', (file) => {
        if (file.includes('tsconfig')) {
          ctx.tsconfigResolver.invalidateTsconfigCaches();
        }
        if (isTest || !ctx.hasViteHmrTransport()) {
          pendingWatcherChangedFiles.add(normalizePath(file));
        }
      });
    },
    async buildStart() {
      if (!ctx.deferInitialCompilation) {
        pendingCompilation = performCompilation(ctx.resolvedConfig!);
        await pendingCompilation;
        pendingCompilation = null;
        initialCompilation = true;
      }
    },
    async handleHotUpdate(hmrCtx) {
      if (ctx.hmr.isIgnoredFile(hmrCtx.file)) {
        debugHmr('ignored file change', { file: hmrCtx.file });
        return [];
      }

      if (TS_EXT_REGEX.test(hmrCtx.file)) {
        const [fileId] = hmrCtx.file.split('?');
        const hadComponentClasses = !!ctx.hmr.classNames.get(fileId)?.size;
        debugHmr('TS file changed', { file: hmrCtx.file, fileId });

        await hotUpdates.schedule(hmrCtx.file, [fileId]);

        // Every request for an inline stylesheet resolves to one stable
        // synthetic module per style (`<file>.<Class>-<n>.css?direct&ngcomp=…`),
        // whatever content hash the component asks for. The recompile above
        // registered the new content, so drop Vite's cached transform of those
        // modules; otherwise the dev server keeps serving the old CSS until it
        // restarts.
        const normalizedFileId = normalizeEmitterLookupId(fileId);
        const ownerKeys = new Set([
          normalizedFileId,
          resolveProgramPath(normalizedFileId),
        ]);
        const inlineStyleSources = new Set<string>();
        for (const ownerKey of ownerKeys) {
          for (const source of ctx.styles.registry?.getSourcesForOwner(
            ownerKey,
          ) ?? []) {
            inlineStyleSources.add(source);
          }
        }
        for (const source of inlineStyleSources) {
          hmrCtx.server.moduleGraph
            .getModulesByFile(source)
            ?.forEach((mod) => hmrCtx.server.moduleGraph.invalidateModule(mod));
        }

        let result: EmitFileResult | undefined;

        if (ctx.shouldEnableLiveReload()) {
          result = fileEmitter(fileId);
          debugHmr('TS file emitted', {
            fileId,
            hmrEligible: !!result?.hmrEligible,
            hasClassName: !!ctx.hmr.classNames.get(fileId)?.size,
          });
        }

        const updatedClasses = lastTemplateUpdates.get(
          normalizeEmitterLookupId(fileId),
        );
        const updateIds =
          ctx.shouldEnableLiveReload() && result?.hmrEligible
            ? ctx.hmr.toComponentUpdateIds(
                fileId,
                updatedClasses?.keys() ?? result.hmrUpdateCodes?.keys(),
              )
            : [];

        if (updateIds.length > 0) {
          for (const relativeFileId of updateIds) {
            debugHmr('sending component update', { relativeFileId });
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
          (hadComponentClasses || !!ctx.hmr.classNames.get(fileId)?.size)
        ) {
          hmrCtx.modules.forEach((mod) =>
            hmrCtx.server.moduleGraph.invalidateModule(mod),
          );
          hmrCtx.server.ws.send({ type: 'full-reload', triggeredBy: fileId });
          return [];
        }

        return hmrCtx.modules;
      }

      // Inlined component stylesheets are compiled into the component
      // definition, so an edit is handled like a template edit (component
      // update with liveReload, full reload otherwise).
      const isInlinedStylesheet =
        !ctx.shouldExternalizeStyles() &&
        inlinedStylesheets.has(normalizePath(hmrCtx.file.split('?')[0]));
      if (/\.(html|htm)$/i.test(hmrCtx.file) || isInlinedStylesheet) {
        const [fileId] = hmrCtx.file.split('?');
        debugHmr('template file changed', { file: hmrCtx.file });
        await hotUpdates.schedule(hmrCtx.file, [fileId]);

        if (ctx.shouldEnableLiveReload() && lastTemplateUpdates.size > 0) {
          const ownerModules = new Map<string, ModuleNode>();
          for (const [ownerFile, classUpdates] of lastTemplateUpdates) {
            hmrCtx.server.moduleGraph
              .getModulesByFile(ownerFile)
              ?.forEach((mod) => {
                hmrCtx.server.moduleGraph.invalidateModule(mod);
                if (mod.id) {
                  ownerModules.set(mod.id, mod);
                }
              });
            const byId = hmrCtx.server.moduleGraph.getModuleById?.(ownerFile);
            if (byId?.id) {
              hmrCtx.server.moduleGraph.invalidateModule(byId);
              ownerModules.set(byId.id, byId);
            }
            for (const relativeFileId of ctx.hmr.toComponentUpdateIds(
              ownerFile,
              classUpdates.keys(),
            )) {
              debugHmr('sending template component update', { relativeFileId });
              ctx.hmr.sendComponentUpdate(hmrCtx.server, relativeFileId);
            }
          }

          if (hmrCtx.modules.length > 0) {
            return hmrCtx.modules.map((mod) => {
              if (mod.id === hmrCtx.file) {
                return markModuleSelfAccepting(mod);
              }
              return mod;
            });
          }

          return [...ownerModules.values()].map((mod) =>
            markModuleSelfAccepting(mod),
          );
        }

        if (lastAffectedFiles.size > 0) {
          for (const affectedFile of lastAffectedFiles) {
            hmrCtx.server.moduleGraph
              .getModulesByFile(affectedFile)
              ?.forEach((mod) =>
                hmrCtx.server.moduleGraph.invalidateModule(mod),
              );
          }
          hmrCtx.server.ws.send({ type: 'full-reload', triggeredBy: fileId });
          return [];
        }

        return hmrCtx.modules;
      }

      if (/\.(css|less|sass|scss)$/.test(hmrCtx.file)) {
        debugHmr('stylesheet file changed', { file: hmrCtx.file });
        ctx.styles.refreshForFile(hmrCtx.file);
        const stylesheetRegistry = ctx.styles.registry;
        const fileModules = await getModulesForChangedFile(
          hmrCtx.server,
          hmrCtx.file,
          hmrCtx.modules,
          stylesheetRegistry,
        );
        const directModules = fileModules.filter(
          (mod) =>
            !!mod.id &&
            mod.id.includes('?direct') &&
            isModuleForChangedResource(mod, hmrCtx.file, stylesheetRegistry),
        );
        if (ctx.shouldExternalizeStyles() && directModules.length > 0) {
          const directComponentStyleModules = directModules.filter(
            (mod) =>
              !!mod.id &&
              !!mod.file &&
              mod.type === 'css' &&
              isComponentStyleSheet(mod.id),
          );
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
        return fileModules.length > 0 ? fileModules : hmrCtx.modules;
      }

      return hmrCtx.modules;
    },
    resolveId: {
      filter: {
        id: [RESOLVE_ANGULAR_VIRTUAL_ID_RE, COMPONENT_STYLE_SHEET_RE],
      },
      handler(id, importer) {
        const virtualId = resolveAngularVirtualId(id, importer, {
          jit: ctx.options.jit,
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
        if (/[?&]raw\b/.test(id) || isComponentStyleSheet(id)) return;
        if (ctx.transformFilter && !ctx.transformFilter(code, id)) {
          return;
        }

        // Angular emits every file in the program, not only files with
        // Angular decorators, and `@analogjs/platform` excludes `.ts` from
        // Vite's own transform. So serve Angular's output for any emitted
        // file; only the "not emitted" warning below is decorator-specific.
        const isAngular = ANGULAR_DECORATOR_CALL_RE.test(code);

        if (id.includes('.ts?')) {
          id = id.replace(/\?(.*)/, '');
        }

        if (isTest) {
          if (ctx.deferInitialCompilation && !initialCompilation) {
            pendingCompilation = performCompilation(ctx.resolvedConfig!);
            initialCompilation = true;
          }

          const tsMod = viteServer?.moduleGraph.getModuleById(id);
          if (tsMod) {
            const invalidated = tsMod.lastInvalidationTimestamp;
            if (ctx.testWatchMode && invalidated) {
              pendingCompilation = performCompilation(ctx.resolvedConfig!, [
                id,
              ]);
            }
          }
        }

        if (
          ctx.watchMode &&
          code.includes('@Component') &&
          typeof this?.addWatchFile === 'function'
        ) {
          const templateUrls = templateUrlsResolver.resolve(code, id);
          const styleUrls = styleUrlsResolver.resolve(code, id);
          for (const urlSet of [...templateUrls, ...styleUrls]) {
            const [, absoluteFileUrl] = urlSet.split('|');
            this.addWatchFile(absoluteFileUrl);
          }
        }

        if (pendingCompilation) {
          await pendingCompilation;
          pendingCompilation = null;
        }
        await hotUpdates.wait();

        const typescriptResult = fileEmitter(id);
        if (!typescriptResult) {
          debugCompilationApi('transform skip (file not emitted)', { id });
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
          this.error(`${typescriptResult.errors.join('\n')}`);
        }

        let data = typescriptResult.content ?? '';

        // Re-inject @vite-ignore for Angular HMR dynamic imports
        if (data.includes('HmrLoad')) {
          const hasMetaUrl = data.includes('getReplaceMetadataURL');
          if (hasMetaUrl) {
            data = injectViteIgnoreForHmrMetadata(data);
          }
        }

        return {
          code: data,
          map: null,
        };
      },
    },
    async closeBundle() {
      hotUpdates.close();
      await compilationLock;
      await angularCompilation?.close?.();
      angularCompilation = undefined;
      outputFiles.clear();
      realPaths.clear();
      pendingWatcherChangedFiles.clear();
      inlinedStylesheets.clear();
      ctx.hmr.clear();
      sourceFileCache.clear();
      ctx.tsconfigResolver.invalidateAll();
      ctx.styles.clear();
      pendingCompilation = null;
      initialCompilation = false;
    },
  };
}

/**
 * Compiles Angular applications using Angular's private Compilation API.
 *
 * @experimental This plugin may change in future releases.
 */
export function angularCompilationPlugin(
  options: AngularCompilationPluginOptions = {},
): Plugin[] {
  assertSupportedCompilationApi();
  const ctx = createAngularBuildContext({
    ...options,
    compilationBackend: 'compilation-api',
  });
  return composeWithCompanions(ctx, compilationApiPlugin(ctx));
}
