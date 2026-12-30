import { promises as fsPromises } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { parseSync } from 'oxc-parser';
import { parseOxc } from './compiler/utils.js';
import * as vite from 'vite';

import * as compilerCli from '@angular/compiler-cli';
import { normalizePath, Plugin, preprocessCSS, ResolvedConfig } from 'vite';

import {
  createAngularBuildContext,
  isAngularBuildContext,
  type AngularBuildContext,
  type AngularBuildContextOptions,
} from './angular-build-context.js';
import {
  compile,
  scanFile,
  declaresNonStandaloneComponent,
  collectRelativeReExports,
  collectAllImports,
  jitTransform,
  inlineResourceUrls,
  extractInlineStyles,
  generateHmrCode,
  debugRegistry,
  ANGULAR_DECORATOR_CALL_RE,
  type ComponentRegistry,
} from './compiler/index.js';
import { reportStylesheetError } from './utils/stylesheet-warning.js';

import {
  TS_EXT_REGEX,
  EXCLUDED_TS_EXT_REGEX,
  getTsConfigPath,
  createDepOptimizerConfig,
  isProdMode,
  type TsConfigResolutionContext,
} from './utils/plugin-config.js';
import { isIgnoredHmrFile } from './utils/compilation-shared.js';
import { releaseCssPreprocessorWorkers } from './utils/css-preprocessor-workers.js';
import { findHmrComponentUpdates } from './utils/hmr-component-updates.js';
import { isRolldown } from './utils/rolldown.js';
import { TsconfigResolver } from './utils/tsconfig-resolver.js';
import type { FastCompileApi } from './fast-compile-api.js';
import { ComponentScanner, type ResolveImport } from './component-scanner.js';
import type { StylePreprocessor } from './style-preprocessor.js';
import { preprocessStylesheet } from './stylesheet-registry.js';
import type { FileReplacement } from './plugins/file-replacements.plugin.js';
import type { TypeCheckerOption } from './utils/type-checker.js';
import {
  discoverAnalogIntegrations,
  type ComponentRegistryEntries,
  type TransformFilter,
} from './analog-plugin-interop.js';
import {
  LOAD_ANGULAR_VIRTUAL_ID_RE,
  loadAngularVirtualModule,
  RESOLVE_ANGULAR_VIRTUAL_ID_RE,
  resolveAngularVirtualId,
} from './virtual-modules-plugin.js';

export interface FastCompilePluginOptions {
  tsconfigGetter: () => string;
  workspaceRoot: string;
  inlineStylesExtension: string;
  jit: boolean;
  liveReload: boolean;
  isTest: boolean;
  isAstroIntegration: boolean;
  fastCompileMode?: 'full' | 'partial';
  disableTypeChecking?: boolean;
  typeChecker?: TypeCheckerOption;
  backgroundTypeChecking?: boolean;
  include?: string[];
  fileReplacements?: FileReplacement[];
}

function isFastCompilePluginOptions(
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

/**
 * Directory that `compilerOptions.paths` targets resolve against. Mirrors
 * TypeScript: `baseUrl` when set, otherwise the directory of the config
 * that declares `paths` (`pathsBasePath`, since `baseUrl` is optional
 * from TS 4.1).
 */
export function getPathsBasePath(
  options: { baseUrl?: string; pathsBasePath?: string } | undefined,
  fallback: string,
): string {
  return options?.baseUrl ?? options?.pathsBasePath ?? fallback;
}

export function fastCompilePlugin(
  optionsOrCtx?:
    | AngularBuildContext
    | FastCompilePluginOptions
    | AngularBuildContextOptions,
): Plugin {
  const sharedCtx = isAngularBuildContext(optionsOrCtx)
    ? optionsOrCtx
    : isFastCompilePluginOptions(optionsOrCtx)
      ? undefined
      : createAngularBuildContext({
          ...optionsOrCtx,
          compilationBackend: 'fast',
        });

  const pluginOptions: FastCompilePluginOptions = sharedCtx
    ? sharedCtx.options
    : (optionsOrCtx as FastCompilePluginOptions);

  // Component registry shared with source formats through `api.fastCompile`
  const scanner = new ComponentScanner();
  const registry = scanner.registry;

  const tsconfigResolver =
    sharedCtx?.tsconfigResolver ??
    new TsconfigResolver({
      workspaceRoot: pluginOptions.workspaceRoot,
      include: pluginOptions.include ?? [],
      liveReload: pluginOptions.liveReload,
      isTest: pluginOptions.isTest,
    });

  let resolvedConfig: ResolvedConfig;
  let transformFilter: TransformFilter | undefined;
  let componentRegistries: ComponentRegistryEntries[] = [];
  let stylePreprocessor: StylePreprocessor | undefined;
  let tsConfigResolutionContext: TsConfigResolutionContext | null = null;
  let watchMode = false;

  // fast-compile plugin state
  const allowedVirtualRawPaths =
    sharedCtx?.virtualRawPaths ?? new Set<string>();
  const resourceToSources = new Map<string, Set<string>>();
  const sourceToResources = new Map<string, Set<string>>();
  const sourceGenerations = new Map<string, number>();
  const lastSources = new Map<string, string>();
  const emittedMaps = new Map<string, string>();
  let useDefineForClassFields = true;
  let experimentalDecorators = false;
  let tsConfig: ReturnType<typeof compilerCli.readConfiguration>;

  function replaceSourceResources(
    sourceId: string,
    deps: Iterable<string>,
  ): void {
    const normalizedSource = normalizePath(sourceId);
    const previous = sourceToResources.get(normalizedSource);
    if (previous) {
      for (const dep of previous) {
        const owners = resourceToSources.get(dep);
        if (owners) {
          owners.delete(normalizedSource);
          if (owners.size === 0) resourceToSources.delete(dep);
        }
      }
    }
    const next = new Set<string>();
    for (const dep of deps) {
      const normalizedDep = normalizePath(dep);
      next.add(normalizedDep);
      let owners = resourceToSources.get(normalizedDep);
      if (!owners) {
        owners = new Set<string>();
        resourceToSources.set(normalizedDep, owners);
      }
      owners.add(normalizedSource);
    }
    if (next.size > 0) {
      sourceToResources.set(normalizedSource, next);
    } else {
      sourceToResources.delete(normalizedSource);
    }
  }

  // The one-time whole-project scan non-standalone components fall back to.
  let projectScan: Promise<void> | undefined;

  /**
   * Scan a file into the registry, then recursively walk its relative
   * `export *` / `export { … } from './x'` chain so any underlying
   * directive classes also land in the registry. Used both at
   * `buildStart` (for tsconfig path entries) and at dev time (file
   * `add` and `handleHotUpdate`) so newly added barrels stay in sync
   * without requiring a server restart.
   *
   * The `visited` set prevents infinite recursion within a single
   * top-level call. Each fresh scan should pass an empty set (so HMR
   * re-scans aren't blocked by buildStart's earlier visits).
   *
   * `fileContents`/`scanResults` are cold-start dedup caches scoped to a
   * single `initFastCompile` call. HMR/watcher callers must omit them so
   * an edited file is always re-read from disk.
   */
  async function scanBarrelExports(
    file: string,
    visited: Set<string> = new Set(),
    overwrite = false,
    fileContents?: Map<string, string>,
    scanResults?: Map<string, ReturnType<typeof scanFile>>,
  ): Promise<void> {
    if (visited.has(file)) return;
    visited.add(file);
    let code: string;
    try {
      code = fileContents?.get(file) ?? (await scanner.readScanSource(file));
      fileContents?.set(file, code);
    } catch (e) {
      if (debugRegistry.enabled) {
        debugRegistry(
          'scanBarrelExports: failed to read %s: %s',
          file,
          (e as Error)?.message,
        );
      }
      return;
    }
    // Single parse shared by scanFile and collectRelativeReExports. On a
    // parse error each consumer re-parses on its own, preserving their
    // individual failure semantics (scanFile throws past its pre-filter;
    // collectRelativeReExports swallows and returns []).
    let program: ReturnType<typeof parseSync>['program'] | undefined;
    try {
      program = parseOxc(file, code).program;
    } catch {
      program = undefined;
    }
    let entries = scanResults?.get(file);
    if (!entries) {
      entries = scanFile(code, file, program);
      scanResults?.set(file, entries);
    }
    // At buildStart we want stable registry entries (don't overwrite
    // an earlier scan with a barrel re-scan); HMR explicitly asks
    // for overwrite so updated metadata replaces stale entries.
    scanner.recordFileEntries(file, entries, overwrite);
    // Collect every relative re-export specifier via OXC AST so
    // recursive scans can't trip over each other (a shared `/g` regex
    // would have its `lastIndex` reset by each recursive call and
    // silently skip half of an outer barrel's re-exports, which
    // previously left directives like `HlmRadioGroup` unregistered).
    const dir = dirname(file);
    for (const rel of collectRelativeReExports(code, file, program)) {
      // NodeNext-style libraries write `export * from './foo.js'`
      // even though the source is `./foo.ts`. Strip the ESM
      // extension before probing or the candidates would be
      // `foo.js.ts` / `foo.js/index.ts`, which never exist.
      const normalizedRel = rel.replace(/\.(?:js|mjs)$/u, '');
      const reExportCandidates = [
        resolve(dir, normalizedRel + '.ts'),
        resolve(dir, normalizedRel, 'index.ts'),
      ];
      let resolved = false;
      for (const candidate of reExportCandidates) {
        try {
          await fsPromises.access(candidate);
          await scanBarrelExports(
            candidate,
            visited,
            overwrite,
            fileContents,
            scanResults,
          );
          resolved = true;
          break;
        } catch {
          // try next candidate
        }
      }
      if (!resolved && debugRegistry.enabled) {
        debugRegistry(
          'scanBarrelExports: %s re-export %s did not resolve to %o',
          file,
          rel,
          reExportCandidates,
        );
      }
    }
  }

  async function initFastCompile(): Promise<void> {
    emittedMaps.clear();
    const resolvedTsConfigPath = resolveTsConfigPath();
    tsConfig = compilerCli.readConfiguration(resolvedTsConfigPath);
    experimentalDecorators = tsConfig.options?.experimentalDecorators ?? false;
    if (pluginOptions.jit) return; // JIT: no registry scan needed

    projectScan = undefined;
    const projectRoot = dirname(resolvedTsConfigPath);
    scanner.reset(projectRoot);
    useDefineForClassFields = tsConfig.options?.useDefineForClassFields ?? true;
  }

  /** Scan all source files reachable from the tsconfig into the registry. */
  async function scanProject(): Promise<void> {
    const config = tsConfig;
    const extraIncludes = tsconfigResolver.ensureIncludeCache();
    // Collect candidate files: tsconfig rootNames PLUS explicit/integration
    // include globs PLUS the entry points named in `compilerOptions.paths`.
    // App tsconfigs typically only include the app's own sources, so workspace
    // library entry barrels (e.g. `HlmSelectImports = [HlmSelect,
    // HlmSelectContent, ...] as const`) live outside `rootNames` and would
    // otherwise miss the initial scan. The compiler then can't see that
    // `HlmSelectImports` is a tuple barrel and emits the bare identifier into
    // the parent component's `dependencies()` list, where Angular's runtime
    // silently drops it because arrays don't have a directive def.
    const candidates = new Set<string>([...config.rootNames, ...extraIncludes]);
    const tsPaths = config.options?.paths;
    const projectRoot = scanner.projectRoot;
    const baseUrl = getPathsBasePath(config.options, projectRoot);
    // Cold-start dedup caches shared by the three scan phases below
    // (candidates scan, walkImports, scanBarrelExports). Scoped to this
    // init call only — HMR/watcher re-scans must hit disk fresh.
    const fileContents = new Map<string, string>();
    const scanResults = new Map<string, ReturnType<typeof scanFile>>();
    if (tsPaths) {
      for (const targets of Object.values(tsPaths)) {
        for (const target of targets as string[]) {
          // Skip wildcard patterns — entry barrels are normally exact
          // file paths like "libs/helm/select/src/index.ts".
          if (target.includes('*')) continue;
          candidates.add(resolve(baseUrl, target));
        }
      }
    }
    const results = await Promise.all(
      Array.from(candidates).map(async (file) => {
        try {
          const code = await scanner.readScanSource(file);
          fileContents.set(file, code);
          const entries = scanFile(code, file);
          scanResults.set(file, entries);
          return { file, entries };
        } catch (e) {
          if (debugRegistry.enabled) {
            debugRegistry(
              'initFastCompile: skipping unreadable %s: %s',
              file,
              (e as Error)?.message,
            );
          }
          return { file, entries: [] }; // Skip unreadable files
        }
      }),
    );

    for (const { file, entries } of results) {
      scanner.recordFileEntries(file, entries, true);
    }

    // Walk the transitive import graph from the root files so the registry also
    // contains declarations that live in files not directly in tsconfig
    // `files`/`include` (transitively-imported app sources) and in workspace
    // libraries reached through wildcard `paths` (e.g. `@bitwarden/*`). Without
    // this, a non-standalone component's owning module can't classify its
    // declarations and `ɵɵsetComponentScope` is never emitted for it. Only
    // relative imports and `paths`-mapped (project/workspace) bare specifiers are
    // followed; true `node_modules` packages are left to the lazy `.d.ts` scanner.
    // Return *all* candidate base paths a bare specifier maps to. A `paths`
    // entry can list several fallback targets (e.g. a built `dist` path first
    // and the workspace `src` second); the caller probes them in order.
    const resolvePathSpecifier = (spec: string): string[] => {
      if (!tsPaths) return [];
      for (const [key, targets] of Object.entries(tsPaths)) {
        const list = targets as string[];
        if (key.endsWith('/*')) {
          const prefix = key.slice(0, -1);
          if (spec.startsWith(prefix)) {
            // `split('*').join(...)` substitutes the single tsconfig `*`
            // wildcard without `String.replace`'s first-match-only behavior or
            // `$`-pattern interpretation of the replacement.
            return list.map((t) =>
              resolve(baseUrl, t.split('*').join(spec.slice(prefix.length))),
            );
          }
        } else if (key === spec) {
          return list.map((t) => resolve(baseUrl, t));
        }
      }
      return [];
    };
    const probeToSource = async (base: string): Promise<string | null> => {
      const candidates = base.endsWith('.ts')
        ? [base]
        : [base + '.ts', resolve(base, 'index.ts')];
      for (const candidate of candidates) {
        try {
          await fsPromises.access(candidate);
          return candidate;
        } catch {
          // try next candidate
        }
      }
      return null;
    };
    // Memoize fs probes per absolute base path. The cache stores the
    // Promise (not the settled value) so concurrent walks racing on the
    // same base collapse into a single probe.
    const baseResolveCache = new Map<string, Promise<string | null>>();
    const resolveToSource = (base: string): Promise<string | null> => {
      let probe = baseResolveCache.get(base);
      if (!probe) {
        probe = probeToSource(base);
        baseResolveCache.set(base, probe);
      }
      return probe;
    };
    // Probe each `paths` target in order; first one that resolves to source wins.
    const resolveFirstSource = async (
      bases: string[],
    ): Promise<string | null> => {
      for (const base of bases) {
        const resolved = await resolveToSource(base);
        if (resolved) return resolved;
      }
      return null;
    };
    const importWalkVisited = new Set<string>();
    // Paths-mapped resolution doesn't depend on the importer, so bare
    // specifiers can be memoized by their raw text. Relative specifiers
    // must NOT be — the same './foo' resolves differently per directory.
    const bareSpecResolveCache = new Map<string, Promise<string | null>>();
    const walkImports = async (file: string): Promise<void> => {
      if (importWalkVisited.has(file)) return;
      importWalkVisited.add(file);
      let code: string;
      try {
        code = fileContents.get(file) ?? (await scanner.readScanSource(file));
        fileContents.set(file, code);
      } catch {
        return;
      }
      // Single parse shared by scanFile, the package `.d.ts` scan, and
      // collectAllImports. On a parse error each consumer re-parses on
      // its own, preserving their individual failure semantics.
      let program: ReturnType<typeof parseSync>['program'] | undefined;
      try {
        program = parseOxc(file, code).program;
      } catch {
        program = undefined;
      }
      let entries = scanResults.get(file);
      if (!entries) {
        entries = scanFile(code, file, program);
        scanResults.set(file, entries);
      }
      scanner.recordFileEntries(file, entries);
      // Pre-scan the `.d.ts` of every external package this file imports (and,
      // transitively, packages those packages' NgModules re-export — e.g.
      // BrowserModule → CommonModule → NgIf). Doing this at buildStart means the
      // registry is complete before any component transforms, so non-standalone
      // component scope resolves regardless of file transform order.
      scanner.ensureDtsRegistryForSource(code, file, program);
      const dir = dirname(file);
      const targets = await Promise.all(
        collectAllImports(code, file, program).map((spec) => {
          if (spec.startsWith('.')) {
            return resolveToSource(
              resolve(dir, spec.replace(/\.(?:js|mjs)$/u, '')),
            );
          }
          let resolved = bareSpecResolveCache.get(spec);
          if (!resolved) {
            resolved = resolveFirstSource(resolvePathSpecifier(spec));
            bareSpecResolveCache.set(spec, resolved);
          }
          return resolved;
        }),
      );
      await Promise.all(
        targets.filter((t): t is string => !!t).map((t) => walkImports(t)),
      );
    };
    const walkRoots = [...new Set([...config.rootNames, ...extraIncludes])];
    await Promise.all(walkRoots.map((file) => walkImports(file)));

    // Library barrels typically `export * from './lib/...'` rather than
    // declaring directives directly, so the entry file alone gives us
    // the tuple consts but not the directive classes they reference.
    // Walk the relative `export *` chain so the underlying classes also
    // land in the registry. Use a SHARED visited set across all
    // barrels so recursive walks don't double-scan a file that's
    // re-exported from multiple entry points.
    const buildStartVisited = new Set<string>();
    if (tsPaths) {
      const barrelCandidates: string[] = [];
      for (const targets of Object.values(tsPaths)) {
        for (const target of targets as string[]) {
          if (target.includes('*')) continue;
          barrelCandidates.push(resolve(baseUrl, target));
        }
      }
      await Promise.all(
        barrelCandidates.map((c) =>
          scanBarrelExports(
            c,
            buildStartVisited,
            false,
            fileContents,
            scanResults,
          ),
        ),
      );
    }
    debugRegistry(
      'initFastCompile done: %d entries from %d candidate files',
      registry.size,
      candidates.size,
    );
  }

  async function handleFastCompileTransform(
    code: string,
    id: string,
    resolveImport: ResolveImport,
  ): Promise<{ code: string; map: any } | undefined> {
    if (
      !ANGULAR_DECORATOR_CALL_RE.test(code) &&
      !(pluginOptions.jit && /\bextends\b/.test(code))
    ) {
      // Non-Angular file — strip TS-only syntax ourselves so barrels
      // like `export { Foo, type Bar } from './x'` and other TS-only
      // forms don't leak unstripped to Rolldown. In rolldown-vite the
      // built-in `vite:oxc` strip is registered as a Rust-side native
      // plugin (`viteTransformPlugin` from `rolldown/experimental`); if
      // its hook-filter treats files our `transform.filter.id.include`
      // claimed as already-handled, no JS-side fallback runs and raw
      // TS reaches the parser → `SyntaxError: Unexpected identifier`.
      const stripped = vite.transformWithOxc
        ? await vite.transformWithOxc(code, id, {
            lang: 'ts',
            sourcemap: true,
            decorator: {
              legacy: experimentalDecorators,
              emitDecoratorMetadata: false,
            },
          })
        : await vite.transformWithEsbuild(code, id, {
            loader: 'ts',
            sourcemap: true,
          });
      return { code: stripped.code, map: stripped.map };
    }

    // JIT mode
    if (pluginOptions.jit) {
      const result = jitTransform(code, id);
      // Strip TypeScript-only syntax (e.g. `readonly`, parameter property
      // modifiers, type annotations on fields) so the output is valid JS
      // for Rolldown. `angularVitestSourcemapPlugin` normally runs this
      // strip downstream in tests, but it is intentionally skipped on
      // StackBlitz / WebContainer — and the production build pipeline
      // does not register it either — so the JIT path must self-strip
      // to stay safe across environments.
      //
      // Pass the jitTransform map as `inMap` so OXC/esbuild emit a map
      // composed with the original `.ts` source — without this, debug
      // stack traces and breakpoints land on the wrong lines once the
      // strip removes any TS-only token. `jitTransform` returns
      // `map: null` for files it leaves unedited;
      // passing that to OXC/esbuild as `inMap` throws, so coerce to
      // `undefined` in that case.
      const inMap = result.map ?? undefined;
      const stripped = vite.transformWithOxc
        ? await vite.transformWithOxc(
            result.code,
            id,
            {
              lang: 'ts',
              sourcemap: true,
              decorator: {
                legacy: experimentalDecorators,
                emitDecoratorMetadata: false,
              },
            },
            inMap,
          )
        : await vite.transformWithEsbuild(
            result.code,
            id,
            { loader: 'ts', sourcemap: true },
            inMap,
          );
      return { code: stripped.code, map: stripped.map };
    }

    const normalizedId = normalizePath(id);
    const generation = sourceGenerations.get(normalizedId) ?? 0;

    // Save pre-inline TS source so handleHotUpdate can distinguish template/style-only
    // edits (safe for in-place ɵɵreplaceMetadata) from class/logic edits (full reload).
    // Custom source formats (e.g. .tsrx) lower to TS before reaching compile(),
    // so raw file reads in handleHotUpdate cannot be parsed as TS.
    const activeWatchMode = sharedCtx ? sharedCtx.watchMode : watchMode;
    const activeConfig = sharedCtx?.resolvedConfig ?? resolvedConfig;
    const hmrEnabled =
      activeWatchMode &&
      pluginOptions.liveReload &&
      !pluginOptions.isTest &&
      activeConfig?.server?.hmr !== false;
    if (hmrEnabled && !scanner.sourceFormatOf(id)) {
      lastSources.set(normalizedId, code);
    }

    // Inline external templateUrl/styleUrl(s) into the source before compilation.
    // `stylePaths` carries the source path of each inlined external style so
    // it is preprocessed as its own file (e.g. an external `.scss` styleUrl or
    // a relative `@import`) regardless of the `inlineStylesExtension` option.
    const inlined = await inlineResourceUrls(code, id);
    code = inlined.code;
    const { stylePaths } = inlined;

    // Single OXC parse of the post-inline source, shared by every AST
    // consumer below. `inlineResourceUrls` parsed the PRE-inline string,
    // so its program can never be reused here.
    const { program: oxcProgram } = parseOxc(id, code);

    // Pre-resolve component styles through the registered style preprocessor
    // and Vite's CSS pipeline (Sass/Less, PostCSS, Tailwind), like ngtsc does.
    // External styleUrls are processed as their own file; truly inline
    // `styles: [...]` use `inlineStylesExtension`.
    let resolvedInlineStyles: Map<number, string> | undefined;
    const styleDeps: string[] = [];
    const styleStrings = extractInlineStyles(code, id, oxcProgram);

    if (styleStrings.length > 0) {
      resolvedInlineStyles = new Map();
      const activeStylePreprocessor =
        sharedCtx?.stylePreprocessor ?? stylePreprocessor;
      for (let i = 0; i < styleStrings.length; i++) {
        const stylePath =
          stylePaths.get(i) ??
          (scanner.sourceFormatOf(id) ? id + '.ts' : id).replace(
            /\.ts$/,
            `.inline-${i}.${pluginOptions.inlineStylesExtension || 'css'}`,
          );
        try {
          const preprocessed = preprocessStylesheet(
            styleStrings[i],
            stylePath,
            activeStylePreprocessor,
            {
              filename: stylePath,
              containingFile: id,
              order: i,
              inline: !stylePaths.has(i),
            },
          );
          const processed = await preprocessCSS(
            preprocessed,
            stylePath,
            activeConfig,
          );
          if (processed.deps) {
            styleDeps.push(...processed.deps);
          }
          resolvedInlineStyles.set(i, processed.code);
        } catch (e) {
          reportStylesheetError(
            activeConfig?.logger,
            stylePath,
            e,
            activeConfig?.command === 'build',
          );
        }
      }
      if (resolvedInlineStyles.size === 0) resolvedInlineStyles = undefined;
    }

    scanner.ensureDtsRegistryForSource(code, id, oxcProgram);

    scanner.recordFileEntries(id, scanFile(code, id, oxcProgram), true);
    // Scan what `id` imports, and recompile it when their metadata changes.
    await scanner.resolveImportSpecifiers(
      collectAllImports(code, id, oxcProgram),
      id,
      resolveImport,
    );
    if (declaresNonStandaloneComponent(oxcProgram)) {
      projectScan ??= scanProject();
      await projectScan;
    }

    // Merge registries contributed through `analog.setup()` into this
    // compile's lookup view. Out-of-tree compilers register directive
    // metadata for classes fastCompile can't reach through its
    // tsconfig-driven scan (e.g. `.tsrx` files compiled by `@tsrx/analog`).
    // Without this merge, a TS `@Component({ imports: [X] })` that
    // references such a class hits `_unresolved-${className}` as its
    // selector and the tag never matches at runtime.
    const activeComponentRegistries = sharedCtx
      ? sharedCtx.componentRegistries
      : componentRegistries;
    const compileRegistry = buildCompileRegistry(
      scanner,
      oxcProgram,
      id,
      activeComponentRegistries,
    );

    const result = compile(code, id, {
      registry: compileRegistry,
      resolvedInlineStyles,
      useDefineForClassFields,
      compilationMode: pluginOptions.fastCompileMode,
      oxcProgram,
    });

    // Track inlined and fallback resource dependencies for HMR so shared
    // templates/styles invalidate every owning component module, unless this
    // source was unlinked while awaiting resource/import resolution.
    if ((sourceGenerations.get(normalizedId) ?? 0) === generation) {
      replaceSourceResources(id, [
        ...inlined.resourceDependencies,
        ...result.resourceDependencies,
        ...styleDeps,
      ]);
    }

    // Strip TypeScript-only syntax and compose the compiler map with the
    // final generated code so downstream breakpoints map back to the source.
    const stripped = vite.transformWithOxc
      ? await vite.transformWithOxc(
          result.code,
          id,
          {
            lang: 'ts',
            sourcemap: true,
            decorator: {
              legacy: experimentalDecorators,
              emitDecoratorMetadata: false,
            },
          },
          result.map,
        )
      : await vite.transformWithEsbuild(
          result.code,
          id,
          { loader: 'ts', sourcemap: true },
          result.map,
        );
    let outputCode = stripped.code;

    // Append HMR code in dev mode
    if (hmrEnabled) {
      const fileDeclarations = scanner.entriesOf(id);
      if (fileDeclarations.length > 0) {
        const localDepClassNames = fileDeclarations.map((e) => e.className);
        outputCode += generateHmrCode(fileDeclarations, localDepClassNames);
      }
    }

    return { code: outputCode, map: stripped.map };
  }

  function resolveTsConfigPath(): string {
    if (sharedCtx) {
      return sharedCtx.resolveTsConfigPath();
    }
    const resolution = tsConfigResolutionContext ?? {
      root: resolvedConfig?.root || '.',
      isProd: isProdMode(resolvedConfig?.mode),
      isLib: !!resolvedConfig?.build?.lib,
    };
    return getTsConfigPath(
      resolution.root,
      pluginOptions.tsconfigGetter(),
      resolution.isProd,
      pluginOptions.isTest,
      resolution.isLib,
      pluginOptions.workspaceRoot,
    );
  }

  const fastCompile: FastCompileApi = {
    registerSourceFormat: (format) => scanner.registerSourceFormat(format),
    scanImports: (specifiers, importer, resolve) =>
      scanner.scanImports(specifiers, importer, resolve),
    resolveSelector: (className, moduleSpecifier, containingFile) =>
      scanner.lookupSelector(
        className,
        sharedCtx ? sharedCtx.componentRegistries : componentRegistries,
        moduleSpecifier !== undefined && containingFile !== undefined
          ? { moduleSpecifier, containingFile }
          : undefined,
      ),
    async compile(code, id, { resolve, mapToSource }) {
      const transformed = await handleFastCompileTransform(
        code,
        id,
        scanner.toResolveImport(resolve),
      );
      if (!transformed) {
        return undefined;
      }
      const map =
        transformed.map && mapToSource
          ? mapToSource(transformed.map)
          : (transformed.map ?? null);
      if (map) {
        emittedMaps.set(
          normalizePath(id),
          typeof map === 'string' ? map : JSON.stringify(map),
        );
      }
      return { code: transformed.code, map };
    },
  };

  const compilerApi = {
    angularCompiler: true as const,
    getTsConfigPath: resolveTsConfigPath,
    getSourceMap: (id: string): string | undefined =>
      emittedMaps.get(normalizePath(id)),
    hasEmitted: (id: string): boolean => emittedMaps.has(normalizePath(id)),
    fastCompile,
  };

  sharedCtx?.registerCompiler({
    name: '@analogjs/vite-plugin-angular-fast-compile',
    getTsConfigPath: compilerApi.getTsConfigPath,
    getSourceMap: compilerApi.getSourceMap,
    hasEmitted: compilerApi.hasEmitted,
  });

  return {
    name: '@analogjs/vite-plugin-angular-fast-compile',
    api: compilerApi,
    enforce: 'pre' as const,
    async config(config, { command, mode }) {
      watchMode = command === 'serve';
      const isProd = isProdMode(config.mode ?? mode);

      if (sharedCtx) {
        sharedCtx.initConfig(config, { command, mode });
      } else {
        tsConfigResolutionContext = {
          root: config.root || '.',
          isProd,
          isLib: !!config?.build?.lib,
        };
      }

      const preliminaryTsConfigPath = resolveTsConfigPath();

      const depOptimizer = createDepOptimizerConfig({
        tsconfig: preliminaryTsConfigPath,
        isProd,
        jit: pluginOptions.jit,
        watchMode,
        isTest: pluginOptions.isTest,
        isAstroIntegration: pluginOptions.isAstroIntegration,
        meta: this?.meta,
      });

      // No `resolve.conditions` extension here: the `style` condition is
      // scoped to `.css`-extension requests by
      // `cssExtensionStyleResolverPlugin`.
      return {
        ...(isRolldown(this?.meta) ? { oxc: {} as any } : { esbuild: false }),
        ...depOptimizer,
      };
    },
    async configResolved(config) {
      resolvedConfig = config;
      if (sharedCtx) {
        const integrations = await sharedCtx.resolveConfig(config);
        transformFilter = integrations.transformFilter;
        componentRegistries = integrations.componentRegistries;
        stylePreprocessor = integrations.stylePreprocessor;
      } else {
        const integrations = await discoverAnalogIntegrations(config);
        transformFilter = integrations.transformFilter;
        componentRegistries = integrations.componentRegistries;
        stylePreprocessor = integrations.stylePreprocessor;
        tsconfigResolver.setIntegrationIncludes(integrations.include);
      }
    },
    configureServer(server) {
      server.watcher.on('unlink', (file) => {
        const id = normalizePath(file);
        sourceGenerations.set(id, (sourceGenerations.get(id) ?? 0) + 1);
        lastSources.delete(id);
        replaceSourceResources(id, []);
      });
    },
    async buildStart() {
      await initFastCompile();
    },
    closeBundle() {
      const activeWatchMode = sharedCtx ? sharedCtx.watchMode : watchMode;
      if (!activeWatchMode) {
        emittedMaps.clear();
        lastSources.clear();
        sourceGenerations.clear();
        resourceToSources.clear();
        sourceToResources.clear();
        releaseCssPreprocessorWorkers();
      }
    },
    async handleHotUpdate(ctx) {
      if (
        sharedCtx
          ? sharedCtx.hmr.isIgnoredFile(ctx.file)
          : isIgnoredHmrFile(ctx.file)
      ) {
        return [];
      }

      const normalizedFile = normalizePath(ctx.file.split('?')[0]);

      // Resource file changes → invalidate all owning .ts modules
      const parentSources = resourceToSources.get(normalizedFile);
      if (parentSources?.size) {
        const parentModules = new Map<string, vite.ModuleNode>();
        for (const parentSource of parentSources) {
          const byId = ctx.server.moduleGraph.getModuleById(parentSource);
          if (byId?.id) {
            parentModules.set(byId.id, byId);
          }
          ctx.server.moduleGraph
            .getModulesByFile?.(parentSource)
            ?.forEach((mod) => {
              if (mod.id) {
                parentModules.set(mod.id, mod);
              }
            });
        }
        if (parentModules.size > 0) {
          return [...parentModules.values()];
        }
      }

      if (scanner.isCompiledSource(ctx.file)) {
        const [fileId] = ctx.file.split('?');
        const normalizedFileId = normalizePath(fileId);

        // Remove old entries from this file. Cached scans that pulled in
        // this file may now be incomplete.
        const oldEntries = scanner.entriesOf(fileId);
        scanner.invalidate(fileId);

        // Rescan the changed file via the barrel-aware scanner so an
        // edited barrel re-export picks up newly-referenced files.
        // Pass overwrite=true so updated metadata replaces stale
        // entries from the previous scan.
        await scanBarrelExports(fileId, new Set(), true);

        const newEntries = scanner.entriesOf(fileId);
        // Importers compiled the old selector/inputs/outputs into their
        // templates, so recompile them when this file's metadata changed.
        const metadataChanged =
          JSON.stringify(oldEntries) !== JSON.stringify(newEntries);
        const importerModules = metadataChanged
          ? [...(scanner.importersByFile.get(fileId) ?? [])].flatMap(
              (importer) => [
                ...(ctx.server.moduleGraph.getModulesByFile(importer) ?? []),
              ],
            )
          : [];

        const activeWatchMode = sharedCtx ? sharedCtx.watchMode : watchMode;
        const staleSource = lastSources.get(normalizedFileId);
        const componentNames = new Set(
          [...oldEntries, ...newEntries]
            .filter((entry) => entry.kind === 'component')
            .map((entry) => entry.className),
        );

        // Self-accepting component modules only patch ɵ* metadata via
        // ɵɵreplaceMetadata. Gate TS edits with the Angular CLI rule so class
        // logic, signal, method, or metadata edits trigger a full reload.
        if (
          activeWatchMode &&
          pluginOptions.liveReload &&
          !scanner.sourceFormatOf(fileId) &&
          staleSource !== undefined &&
          componentNames.size > 0
        ) {
          const updatedText = ctx.read
            ? await ctx.read()
            : await fsPromises.readFile(fileId, 'utf-8');
          const hmrComponents = findHmrComponentUpdates(
            normalizedFileId,
            staleSource,
            updatedText,
            componentNames,
          );
          lastSources.set(normalizedFileId, updatedText);

          if (!hmrComponents || metadataChanged) {
            for (const mod of [...ctx.modules, ...importerModules]) {
              ctx.server.moduleGraph.invalidateModule?.(mod);
            }
            if (ctx.server.ws?.send) {
              ctx.server.ws.send({
                type: 'full-reload',
                triggeredBy: fileId,
              });
              return [];
            }
          }
        }

        if (metadataChanged) {
          return [...ctx.modules, ...importerModules];
        }
      }

      // Let Vite handle the rest — the transform hook will recompile
      return ctx.modules;
    },
    resolveId: {
      filter: {
        id: RESOLVE_ANGULAR_VIRTUAL_ID_RE,
      },
      handler(id, importer) {
        return resolveAngularVirtualId(id, importer, {
          jit: pluginOptions.jit,
          resolvedConfig: sharedCtx?.resolvedConfig ?? resolvedConfig,
          allowedVirtualRawPaths,
        });
      },
    },
    load: {
      filter: {
        id: LOAD_ANGULAR_VIRTUAL_ID_RE,
      },
      async handler(id) {
        return loadAngularVirtualModule(
          this,
          id,
          sharedCtx?.resolvedConfig ?? resolvedConfig,
          allowedVirtualRawPaths,
        );
      },
    },
    transform: {
      filter: {
        id: {
          include: [TS_EXT_REGEX],
          // `?raw` ids already carry Vite's native raw-loader output
          // (`export default "<source>"`). Recompiling them as Angular/TS
          // would strip that default export, so leave them to Vite (#2356).
          exclude: [
            /node_modules/,
            'type=script',
            '@ng/component',
            /[?&]raw\b/,
          ],
        },
      },
      async handler(code, id) {
        const activeTransformFilter =
          sharedCtx?.transformFilter ?? transformFilter;
        if (activeTransformFilter && !activeTransformFilter(code, id)) {
          return;
        }

        if (id.includes('.ts?')) {
          id = id.replace(/\?(.*)/, '');
        }
        const resolveImport = scanner.toResolveImport((spec, importer) =>
          this.resolve(spec, importer, { skipSelf: true }),
        );

        const transformed = await handleFastCompileTransform(
          code,
          id,
          resolveImport,
        );
        const activeWatchMode = sharedCtx ? sharedCtx.watchMode : watchMode;
        if (activeWatchMode && typeof this?.addWatchFile === 'function') {
          const resourceDeps = sourceToResources.get(normalizePath(id));
          if (resourceDeps) {
            for (const dep of resourceDeps) {
              this.addWatchFile(dep);
            }
          }
        }
        if (transformed?.map) {
          emittedMaps.set(
            normalizePath(id),
            typeof transformed.map === 'string'
              ? transformed.map
              : JSON.stringify(transformed.map),
          );
        }
        return transformed;
      },
    },
  };
}

/**
 * Builds the registry view for compiling `id`, overlaying external registries,
 * this file's value import bindings (including aliases, default imports, and
 * same-named components from distinct modules), and declarations from `id`
 * itself. Reuses `scanner.registry` directly when no overrides apply.
 */
function buildCompileRegistry(
  scanner: ComponentScanner,
  program: ReturnType<typeof parseSync>['program'],
  id: string,
  externalRegistries: readonly ComponentRegistryEntries[],
): ComponentRegistry {
  let compileRegistry: ComponentRegistry = scanner.registry;
  const ensureOverlay = (): ComponentRegistry => {
    if (compileRegistry === scanner.registry) {
      compileRegistry = new Map(scanner.registry);
    }
    return compileRegistry;
  };

  if (externalRegistries.some((external) => external.size > 0)) {
    const overlay = ensureOverlay();
    for (const external of externalRegistries) {
      for (const [k, v] of external) overlay.set(k, v);
    }
  }

  for (const stmt of program.body || []) {
    if (
      stmt.type !== 'ImportDeclaration' ||
      (stmt as any).importKind === 'type' ||
      !stmt.source?.value
    ) {
      continue;
    }
    const moduleSpecifier: string = stmt.source.value;
    for (const spec of (stmt as any).specifiers || []) {
      if (spec.importKind === 'type') continue;
      let importedName: string | undefined;
      let localName: string | undefined;
      if (spec.type === 'ImportDefaultSpecifier') {
        importedName = 'default';
        localName = spec.local?.name;
      } else if (spec.type === 'ImportSpecifier') {
        importedName =
          spec.imported?.type === 'Identifier'
            ? spec.imported.name
            : typeof spec.imported?.value === 'string'
              ? spec.imported.value
              : undefined;
        localName = spec.local?.name;
      }
      if (!importedName || !localName) continue;
      const entry = scanner.lookupEntry(importedName, externalRegistries, {
        moduleSpecifier,
        containingFile: id,
      });
      if (entry && compileRegistry.get(localName) !== entry) {
        ensureOverlay().set(localName, entry);
      }
    }
  }

  for (const localEntry of scanner.entriesOf(id)) {
    if (compileRegistry.get(localEntry.className) !== localEntry) {
      ensureOverlay().set(localEntry.className, localEntry);
    }
  }

  return compileRegistry;
}
