import type MagicString from 'magic-string';
import * as vite from 'vite';
import type { StylePreprocessor } from '../style-preprocessor.js';
import { preprocessStylesheet } from '../stylesheet-registry.js';
import type { NgpHostFs } from './ngp-host-fs.js';
import { normalizeSelectorWhitespace } from './normalize-selector-whitespace.js';

export interface NgpDiagnostic {
  category: number;
  messageText: string;
}

export interface NgpFile {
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

export interface NgpChunk {
  files: NgpFile[];
  removedFiles?: string[];
}

export interface NgpResult {
  magicString: MagicString;
  diagnostics?: NgpDiagnostic[];
  tcb?: { code: string } | null;
  hmrUpdateModule?: string | null;
}

export interface NgpAnalyzer {
  getFileContent(path: string): Promise<string>;
  updateFileContent(
    updates: { filePath: string; content: string }[],
  ): Promise<string[]>;
  invalidateFiles(
    updates: { filePath: string; updateType: number }[],
  ): Promise<string[]>;
  close(): void;
}

export interface NgpCompiler {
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

export interface NgpStyleTransformRequest {
  containingFile: string;
  className: string;
  index: number;
  origin: 'component' | 'template' | 'external';
  resourcePath?: string;
  data: string;
}

export type NgpStyleTransformResult =
  | { code: string }
  | { error: string }
  | null;

export interface NgpWasmCompiledFile {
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

export interface NgpWasmEmitFilter {
  emitAll: boolean;
  emitted: string[];
  needsEmit: string[];
}

export interface NgpWasmCompileResponse {
  optionDiagnostics?: NgpDiagnostic[];
  diagnosticsMap?: Record<string, NgpDiagnostic[]>;
  files?: NgpWasmCompiledFile[];
  processErrors?: { filePath: string; message: string }[];
  emitFilter?: NgpWasmEmitFilter;
}

export interface NgpWasmCompiler {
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
  recordSuccessfulEmit?(emittedFiles: readonly string[]): void;
  getTsFileForTemplate?(
    templateRef: string,
  ): { tsFilePath: string; className: string }[] | null;
  close(): void;
}

export interface CreateWasmCompilerBackendOptions {
  createCompiler: (
    options: Record<string, unknown>,
  ) => Promise<NgpWasmCompiler>;
  tsconfig: string;
  angularOptions: Record<string, unknown>;
  compilationMode?: string;
  enableHmr: boolean;
  inlineStylesExtension: string;
  hostFs?: NgpHostFs;
  toAnalyzerPath: (path: string) => string;
  fromAnalyzerPath: (path: string) => string;
  getViteConfig: () => vite.ResolvedConfig;
  getStylePreprocessor: () => StylePreprocessor | undefined;
  dependents: Map<string, Set<string>>;
  toDepKey: (filePath: string) => string;
  onWatchFile: (filePath: string) => void;
  fileChangedType: number;
}

export interface WasmCompilerBackend {
  analyzer: NgpAnalyzer;
  compiler: NgpCompiler;
  getStyleDeps: (ownerFile: string) => ReadonlySet<string> | undefined;
}

const SOURCE_OR_CONFIG_EXT_RE = /\.(?:[cm]?tsx?|[cm]?jsx?|json)$/i;
const EDGE_SEPARATOR = '\0';

function jsonSafe(value: unknown): Record<string, unknown> {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'function' || typeof v === 'bigint' ? undefined : v,
    ),
  ) as Record<string, unknown>;
}

function toMagicString(
  file: NgpWasmCompiledFile,
  sourceContent: string,
  fromAnalyzerPath: (path: string) => string,
): MagicString {
  return {
    toString: () => file.code,
    generateMap: (options?: { source?: string; includeContent?: boolean }) => {
      if (!file.sourceMapJson) return undefined;
      const map = JSON.parse(file.sourceMapJson) as {
        sources?: string[];
        sourcesContent?: (string | null)[];
      };
      if (Array.isArray(map.sources)) {
        map.sources = map.sources.map((src) =>
          options?.source && map.sources!.length === 1
            ? options.source
            : fromAnalyzerPath(src),
        );
      }
      if (options?.includeContent && !map.sourcesContent) {
        map.sourcesContent = [sourceContent];
      }
      return map;
    },
  } as unknown as MagicString;
}

const EMPTY_MAGIC_STRING = {
  toString: () => '',
  generateMap: () => undefined,
} as unknown as MagicString;

function getOrCreateSet(
  map: Map<string, Set<string>>,
  key: string,
): Set<string> {
  let set = map.get(key);
  if (!set) {
    set = new Set();
    map.set(key, set);
  }
  return set;
}

/**
 * Adapts the async WebAssembly Rust compiler (`createCompiler` / `WasmCompiler`)
 * to `ngpCompilePlugin`'s `NgpAnalyzer` + `NgpCompiler` interface, using
 * `HybridFsHost` (`tsconfigPath` + `hostFs` + `host.transformStyle`).
 */
export async function createWasmCompilerBackend(
  opts: CreateWasmCompilerBackendOptions,
): Promise<WasmCompilerBackend> {
  const {
    createCompiler,
    tsconfig,
    angularOptions,
    compilationMode,
    enableHmr,
    inlineStylesExtension,
    hostFs,
    toAnalyzerPath,
    fromAnalyzerPath,
    getViteConfig,
    getStylePreprocessor,
    dependents,
    toDepKey,
    onWatchFile,
    fileChangedType,
  } = opts;

  const optimize = compilationMode !== 'local';
  const decoder = new TextDecoder();
  const wasmOverrides = new Map<string, string>();
  const wasmCompiled = new Map<string, NgpWasmCompiledFile>();
  const wasmDiagnostics = new Map<string, string>();
  // Analyzer paths of direct Angular resources (`templateUrl`, `styleUrls`,
  // template `<link>`) so transitive CSS partials can be distinguished from
  // direct resources during `invalidateFiles`.
  const knownDirectResources = new Set<string>();
  // Host normalized template path → host normalized owning TS file(s).
  const templateToTsOwners = new Map<string, Set<string>>();
  interface StyleSlotState {
    deps: Set<string>;
    externalResource?: string;
  }
  // Per containingFile (TS component or external HTML template), map of style
  // slot (`className#origin#index`) → dependency keys & optional direct resource.
  const styleSlotsByContainingFile = new Map<
    string,
    Map<string, StyleSlotState>
  >();
  // Style slots collected during the currently executing `compile()` or
  // `emitHmrUpdateModule()` call, reconciled once the call resolves.
  const passStyleSlots = new Map<string, Map<string, StyleSlotState>>();
  // Containing files invalidated/updated since the last compile, whose old
  // style slots should be cleared even if they no longer emit any styles.
  const pendingClearedContainingFiles = new Set<string>();
  // Derived: host normalized TS owner file → all style dependency keys.
  const styleDepsByOwner = new Map<string, Set<string>>();
  // Exact `(depKey, tsOwner)` edges this adapter added to `dependents`,
  // enabling clean pruning when `@use` partials or styles are removed.
  let managedDepEdges = new Set<string>();
  let hasCompiled = false;

  const recordSlot = (
    containingFile: string,
    slotKey: string,
    slot: StyleSlotState,
  ) => {
    let slots = passStyleSlots.get(containingFile);
    if (!slots) {
      slots = new Map();
      passStyleSlots.set(containingFile, slots);
    }
    slots.set(slotKey, slot);
  };

  const reconcileStyleDependencies = (replaceCleared: boolean) => {
    if (replaceCleared) {
      for (const containingFile of pendingClearedContainingFiles) {
        styleSlotsByContainingFile.delete(containingFile);
      }
      pendingClearedContainingFiles.clear();
      // Drop slots for external templates no longer owned by any component.
      for (const containingFile of [...styleSlotsByContainingFile.keys()]) {
        if (
          !wasmCompiled.has(toAnalyzerPath(containingFile)) &&
          !templateToTsOwners.has(containingFile)
        ) {
          styleSlotsByContainingFile.delete(containingFile);
        }
      }
    }

    for (const [containingFile, slots] of passStyleSlots) {
      let existing = styleSlotsByContainingFile.get(containingFile);
      if (!existing) {
        existing = new Map();
        styleSlotsByContainingFile.set(containingFile, existing);
      }
      for (const [slotKey, slot] of slots) {
        existing.set(slotKey, slot);
      }
    }
    passStyleSlots.clear();

    styleDepsByOwner.clear();
    const nextEdges = new Set<string>();
    for (const [containingFile, slots] of styleSlotsByContainingFile) {
      const owners = templateToTsOwners.get(containingFile);
      const tsOwners =
        owners && owners.size > 0 ? [...owners] : [containingFile];
      for (const slot of slots.values()) {
        if (slot.externalResource) {
          knownDirectResources.add(slot.externalResource);
        }
        for (const depKey of slot.deps) {
          for (const owner of tsOwners) {
            getOrCreateSet(styleDepsByOwner, owner).add(depKey);
            nextEdges.add(`${depKey}${EDGE_SEPARATOR}${owner}`);
          }
        }
      }
    }

    for (const edge of managedDepEdges) {
      if (nextEdges.has(edge)) continue;
      const sep = edge.indexOf(EDGE_SEPARATOR);
      const depKey = edge.slice(0, sep);
      const owner = edge.slice(sep + 1);
      const depOwners = dependents.get(depKey);
      if (depOwners) {
        depOwners.delete(owner);
        if (depOwners.size === 0) {
          dependents.delete(depKey);
        }
      }
    }

    for (const edge of nextEdges) {
      if (managedDepEdges.has(edge)) continue;
      const sep = edge.indexOf(EDGE_SEPARATOR);
      const depKey = edge.slice(0, sep);
      const owner = edge.slice(sep + 1);
      getOrCreateSet(dependents, depKey).add(owner);
      onWatchFile(depKey);
    }

    managedDepEdges = nextEdges;
  };

  const wasmCompiler = await createCompiler({
    tsconfigPath: toAnalyzerPath(tsconfig),
    hostFs,
    optimize,
    ...(compilationMode ? { compilationMode } : {}),
    rootDir:
      typeof angularOptions['rootDir'] === 'string'
        ? toAnalyzerPath(angularOptions['rootDir'])
        : undefined,
    rootDirs: Array.isArray(angularOptions['rootDirs'])
      ? angularOptions['rootDirs'].map((dir) => toAnalyzerPath(String(dir)))
      : undefined,
    sourceMaps: true,
    includeClassMetadata: true,
    enableHmr,
    externalRuntimeStyles: Boolean(angularOptions['externalRuntimeStyles']),
    enableTemplateSourceLocations:
      angularOptions['enableTemplateSourceLocations'],
    preserveWhitespaces: angularOptions['preserveWhitespaces'],
    supportJitMode: angularOptions['supportJitMode'],
    supportTestBed: angularOptions['supportTestBed'],
    onlyExplicitDeferDependencyImports:
      angularOptions['onlyExplicitDeferDependencyImports'],
    legacyOptionalChaining: Boolean(angularOptions['legacyOptionalChaining']),
    enableI18nLegacyMessageIdFormat:
      angularOptions['enableI18nLegacyMessageIdFormat'],
    i18nUseExternalIds: angularOptions['i18nUseExternalIds'],
    i18nNormalizeLineEndingsInICUs:
      angularOptions['i18nNormalizeLineEndingsInICUs'],
    rawOptions: jsonSafe(angularOptions),
    host: {
      async transformStyle(
        requests: readonly NgpStyleTransformRequest[],
      ): Promise<NgpStyleTransformResult[]> {
        const activeConfig = getViteConfig();
        const activeStylePreprocessor = getStylePreprocessor();
        return Promise.all(
          requests.map(async (req) => {
            const hostContainingFile = fromAnalyzerPath(req.containingFile);
            const inline = req.origin !== 'external';
            const stylePath = req.resourcePath
              ? fromAnalyzerPath(req.resourcePath)
              : `${hostContainingFile}.inline-${req.className}-${req.origin}-${req.index}.${inlineStylesExtension}`;
            const slotKey = `${req.className}#${req.origin}#${req.index}`;
            const deps = new Set<string>();
            const externalResource = !inline ? req.resourcePath : undefined;
            if (!inline) {
              deps.add(toDepKey(stylePath));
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
              for (const dep of result.deps ?? []) {
                deps.add(toDepKey(dep));
              }
              recordSlot(hostContainingFile, slotKey, {
                deps,
                externalResource,
              });
              return { code: normalizeSelectorWhitespace(result.code) };
            } catch (err) {
              recordSlot(hostContainingFile, slotKey, {
                deps,
                externalResource,
              });
              return {
                error: err instanceof Error ? err.message : String(err),
              };
            }
          }),
        );
      },
    },
  });

  const compileWasmChunk = async (isDelta: boolean): Promise<NgpChunk> => {
    passStyleSlots.clear();
    let response: NgpWasmCompileResponse;
    try {
      response = await wasmCompiler.compile();
    } catch (err) {
      passStyleSlots.clear();
      throw err;
    }
    const optionErrors = (response.optionDiagnostics ?? []).filter(
      (diagnostic) => diagnostic.category === 1,
    );
    if (optionErrors.length) {
      passStyleSlots.clear();
      throw new Error(optionErrors.map((d) => d.messageText).join('\n'));
    }

    const processErrors = new Map(
      (response.processErrors ?? []).map(({ filePath, message }) => [
        filePath,
        { category: 1, code: 0, messageText: message },
      ]),
    );

    const nextPaths = new Set<string>();
    const successfulPaths: string[] = [];
    templateToTsOwners.clear();
    knownDirectResources.clear();

    const emitFilter = response.emitFilter;
    const canFilterDelta =
      isDelta && hasCompiled && emitFilter !== undefined && !emitFilter.emitAll;
    const needsEmit = canFilterDelta ? new Set(emitFilter.needsEmit) : null;
    const emitted = canFilterDelta ? new Set(emitFilter.emitted) : null;

    const files: NgpFile[] = [];
    for (const file of response.files ?? []) {
      nextPaths.add(file.filePath);
      const normFile = fromAnalyzerPath(file.filePath);
      const diagnostics: NgpDiagnostic[] = [
        ...(response.diagnosticsMap?.[file.filePath] ?? []),
        ...(processErrors.has(file.filePath)
          ? [processErrors.get(file.filePath)!]
          : []),
      ];
      if (!diagnostics.some((d) => d.category === 1)) {
        successfulPaths.push(file.filePath);
      }

      const templateTargets = new Set(
        (file.templateTargets ?? []).map((t) => t.className),
      );
      const classes = (file.classes ?? []).map((cls) => {
        if (cls.templateUrlResolvedPath) {
          knownDirectResources.add(cls.templateUrlResolvedPath);
          getOrCreateSet(
            templateToTsOwners,
            fromAnalyzerPath(cls.templateUrlResolvedPath),
          ).add(normFile);
        }
        for (const style of cls.styleUrls ?? []) {
          knownDirectResources.add(style.resolvedPath);
        }
        return {
          className: cls.className,
          component:
            templateTargets.has(cls.className) ||
            cls.templateUrlResolvedPath ||
            (cls.styleUrls?.length ?? 0) > 0
              ? {
                  templateUrl: cls.templateUrlResolvedPath
                    ? { resolvedPath: cls.templateUrlResolvedPath }
                    : undefined,
                  styleUrls: (cls.styleUrls ?? []).map(({ resolvedPath }) => ({
                    resolvedPath,
                  })),
                }
              : undefined,
        };
      });

      const prev = wasmCompiled.get(file.filePath);
      const diagKey = JSON.stringify(diagnostics);
      const changed =
        !prev ||
        prev.code !== file.code ||
        prev.sourceMapJson !== file.sourceMapJson ||
        prev.tcbCode !== file.tcbCode ||
        wasmDiagnostics.get(file.filePath) !== diagKey;

      wasmCompiled.set(file.filePath, file);
      wasmDiagnostics.set(file.filePath, diagKey);

      if (
        !canFilterDelta ||
        changed ||
        needsEmit!.has(file.filePath) ||
        !emitted!.has(file.filePath)
      ) {
        files.push({
          filePath: file.filePath,
          diagnostics,
          classes,
        });
      }
    }

    const removedFiles: string[] = [];
    for (const prevPath of [...wasmCompiled.keys()]) {
      if (!nextPaths.has(prevPath)) {
        wasmCompiled.delete(prevPath);
        wasmDiagnostics.delete(prevPath);
        wasmOverrides.delete(prevPath);
        pendingClearedContainingFiles.add(fromAnalyzerPath(prevPath));
        removedFiles.push(prevPath);
      }
    }

    reconcileStyleDependencies(true);
    wasmCompiler.recordSuccessfulEmit?.(successfulPaths);
    hasCompiled = true;
    return { files, removedFiles };
  };

  const analyzer: NgpAnalyzer = {
    async getFileContent(path) {
      const override = wasmOverrides.get(path);
      if (override !== undefined) return override;
      const bytes = hostFs?.read(path);
      return bytes ? decoder.decode(bytes) : '';
    },
    async updateFileContent(updates) {
      for (const { filePath, content } of updates) {
        wasmOverrides.set(filePath, content);
        pendingClearedContainingFiles.add(fromAnalyzerPath(filePath));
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
        const hostPath = fromAnalyzerPath(u.filePath);
        const depKey = toDepKey(hostPath);
        const owners = dependents.get(depKey);
        const isKnownDirect =
          wasmCompiled.has(u.filePath) ||
          knownDirectResources.has(u.filePath) ||
          SOURCE_OR_CONFIG_EXT_RE.test(hostPath) ||
          Boolean(wasmCompiler.getTsFileForTemplate?.(u.filePath)?.length);

        // Forwarding an unrecognized non-TS file (such as a Sass `@use` partial)
        // causes Rust's `IncrementalSession` to dirty every file in the program.
        // When we know its owning component(s), invalidate only those owners.
        if (isKnownDirect || !owners || owners.size === 0) {
          push(u.filePath, u.updateType);
          pendingClearedContainingFiles.add(hostPath);
        }
        for (const owner of owners ?? []) {
          push(toAnalyzerPath(owner), fileChangedType);
          pendingClearedContainingFiles.add(owner);
          if (templateToTsOwners.has(hostPath)) {
            pendingClearedContainingFiles.add(hostPath);
          }
        }
      }
      return wasmCompiler.invalidateFiles(expanded);
    },
    close() {
      try {
        wasmCompiler.close();
      } finally {
        wasmOverrides.clear();
        wasmCompiled.clear();
        wasmDiagnostics.clear();
        knownDirectResources.clear();
        templateToTsOwners.clear();
        styleSlotsByContainingFile.clear();
        passStyleSlots.clear();
        pendingClearedContainingFiles.clear();
        styleDepsByOwner.clear();
        managedDepEdges.clear();
      }
    },
  };

  const compiler: NgpCompiler & { hmrUpdateTarget?: string } = {
    fileCache: new Map(),
    optimize,
    async *analyzeOptimized() {
      yield await compileWasmChunk(false);
    },
    async *analyzeOptimizedDelta() {
      yield await compileWasmChunk(true);
    },
    async *analyze() {
      yield await compileWasmChunk(false);
    },
    async *analyzeDelta() {
      yield await compileWasmChunk(true);
    },
    async prepareChunk() {
      return undefined;
    },
    async processFile(path, content) {
      const file = wasmCompiled.get(path);
      if (this.hmrUpdateTarget) {
        passStyleSlots.clear();
        let hmrUpdateModule: string | null;
        try {
          hmrUpdateModule = await wasmCompiler.emitHmrUpdateModule(
            path,
            this.hmrUpdateTarget,
          );
        } catch (err) {
          passStyleSlots.clear();
          throw err;
        }
        reconcileStyleDependencies(false);
        return {
          magicString: file
            ? toMagicString(file, content, fromAnalyzerPath)
            : EMPTY_MAGIC_STRING,
          hmrUpdateModule,
        };
      }
      if (!file) {
        throw new Error(`WasmCompiler did not compile ${path}`);
      }
      return {
        magicString: toMagicString(file, content, fromAnalyzerPath),
        diagnostics: [],
        tcb: file.tcbCode ? { code: file.tcbCode } : null,
      };
    },
  };

  return {
    analyzer,
    compiler,
    getStyleDeps: (ownerFile) => styleDepsByOwner.get(ownerFile),
  };
}
