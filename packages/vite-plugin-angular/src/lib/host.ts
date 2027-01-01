import type { CompilerHost } from '@angular/compiler-cli';
import { normalizePath, type Logger } from 'vite';

import * as ts from 'typescript';

import { createHash } from 'node:crypto';
import { realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import {
  normalizeStylesheetDependencies,
  type StylePreprocessor,
} from './style-preprocessor.js';
import {
  AnalogStylesheetRegistry,
  getInlineStylesheetPath,
  preprocessStylesheetResult,
  registerStylesheetContent,
} from './stylesheet-registry.js';
import { debugStyles } from './utils/debug.js';
import { reportStylesheetError } from './utils/stylesheet-warning.js';
import type { SourceFileCache } from './utils/source-file-cache.js';
import { EXCLUDED_TS_EXT_REGEX, TS_EXT_REGEX } from './utils/plugin-config.js';
import { normalizeSelectorWhitespace } from './utils/normalize-selector-whitespace.js';

export function augmentHostWithModuleResolution(
  host: ts.CompilerHost,
  options: ts.CompilerOptions,
): void {
  const resolutionCache = ts.createModuleResolutionCache(
    host.getCurrentDirectory(),
    host.getCanonicalFileName.bind(host),
    options,
  );
  const realpathOutsideNodeModules = new Map<string, boolean>();
  const isOutsideNodeModules = (
    fileName: string,
    preserveSymlinks: boolean,
  ): boolean => {
    const normalized = normalizePath(fileName);
    if (!normalized.includes('/node_modules/')) {
      return true;
    }
    if (!preserveSymlinks) {
      return false;
    }
    const cached = realpathOutsideNodeModules.get(normalized);
    if (cached !== undefined) {
      return cached;
    }
    try {
      const outside = !normalizePath(realpathSync.native(fileName)).includes(
        '/node_modules/',
      );
      realpathOutsideNodeModules.set(normalized, outside);
      return outside;
    } catch {
      return false;
    }
  };

  host.getModuleResolutionCache = () => resolutionCache;
  host.resolveModuleNameLiterals = (
    literals,
    containingFile,
    redirectedReference,
    compilerOptions,
    containingSourceFile,
  ) =>
    literals.map((literal) => {
      const resolution: ts.ResolvedModuleWithFailedLookupLocations =
        ts.resolveModuleName(
          literal.text,
          containingFile,
          compilerOptions,
          host,
          resolutionCache,
          redirectedReference,
          ts.getModeForUsageLocation(
            containingSourceFile,
            literal,
            compilerOptions,
          ),
        );
      const resolvedModule = resolution.resolvedModule;
      const preserveSymlinks = Boolean(
        compilerOptions.preserveSymlinks ?? options.preserveSymlinks,
      );
      if (
        resolvedModule?.isExternalLibraryImport &&
        TS_EXT_REGEX.test(resolvedModule.resolvedFileName) &&
        !EXCLUDED_TS_EXT_REGEX.test(resolvedModule.resolvedFileName) &&
        isOutsideNodeModules(resolvedModule.resolvedFileName, preserveSymlinks)
      ) {
        // A workspace symlink resolves to source outside node_modules.
        // Classify it before program creation so TypeScript emits it.
        return {
          ...resolution,
          resolvedModule: {
            ...resolvedModule,
            isExternalLibraryImport: false,
          },
        };
      }
      return resolution;
    });
}

export function augmentHostWithResources(
  host: ts.CompilerHost,
  transform: (
    code: string,
    id: string,
    options?: { ssr?: boolean },
  ) => ReturnType<any> | null,
  options: {
    inlineStylesExtension: string;
    isProd?: boolean;
    stylesheetRegistry?: AnalogStylesheetRegistry;
    sourceFileCache?: SourceFileCache;
    stylePreprocessor?: StylePreprocessor;
    logger?: Logger;
    isBuild?: boolean;
    onStyleDependencies?: (
      containingFile: string,
      deps: Iterable<string>,
    ) => void;
  },
): void {
  const resourceHost = host as CompilerHost;

  resourceHost.readResource = async function (fileName: string) {
    const filePath = normalizePath(fileName);

    const content = (this as any).readFile(filePath);

    if (content === undefined) {
      throw new Error('Unable to locate component resource: ' + fileName);
    }

    return content;
  };

  resourceHost.getModifiedResourceFiles = function () {
    return options?.sourceFileCache?.modifiedFiles;
  };

  resourceHost.transformResource = async function (data, context) {
    // Only style resources are supported currently
    if (context.type !== 'style') {
      return null;
    }

    const filename =
      context.resourceFile ??
      getInlineStylesheetPath({
        containingFile: context.containingFile,
        className: context.className,
        order: context.order,
        inlineStylesExtension: options.inlineStylesExtension,
      });
    const preprocessed = preprocessStylesheetResult(
      data,
      filename,
      options.stylePreprocessor,
      {
        filename,
        containingFile: context.containingFile,
        resourceFile: context.resourceFile ?? undefined,
        className: context.className,
        order: context.order,
        inline: !context.resourceFile,
      },
    );

    // Externalized path: store preprocessed CSS for Vite's serve-time pipeline.
    // CSS must NOT be transformed here — the load hook returns it into
    // Vite's transform pipeline where PostCSS / Tailwind process it once.
    if (options.stylesheetRegistry) {
      const stylesheetId = registerStylesheetContent(
        options.stylesheetRegistry,
        {
          code: preprocessed.code,
          dependencies: normalizeStylesheetDependencies(
            preprocessed.dependencies,
          ),
          diagnostics: preprocessed.diagnostics,
          tags: preprocessed.tags,
          containingFile: context.containingFile,
          className: context.className,
          order: context.order,
          inlineStylesExtension: options.inlineStylesExtension,
          resourceFile: context.resourceFile ?? undefined,
        },
      );
      debugStyles('NgtscProgram: stylesheet deferred to Vite pipeline', {
        stylesheetId,
        resourceFile: context.resourceFile ?? '(inline)',
        dependencies: preprocessed.dependencies,
        diagnostics: preprocessed.diagnostics,
        tags: preprocessed.tags,
      });
      return { content: stylesheetId };
    }

    // Non-externalized: CSS is returned directly to the Angular compiler
    // and never re-enters Vite's pipeline, so transform eagerly.
    debugStyles('NgtscProgram: stylesheet processed inline via transform', {
      filename,
      resourceFile: context.resourceFile ?? '(inline)',
      dataLength: preprocessed.code.length,
    });
    let stylesheetResult;

    try {
      stylesheetResult = await transform(
        preprocessed.code,
        `${filename}?direct`,
      );
    } catch (e) {
      debugStyles('NgtscProgram: stylesheet transform error', {
        filename,
        resourceFile: context.resourceFile ?? '(inline)',
        error: String(e),
      });
      reportStylesheetError(options.logger, filename, e, !!options.isBuild);
    }

    if (stylesheetResult?.deps?.size) {
      options.onStyleDependencies?.(
        context.containingFile,
        stylesheetResult.deps,
      );
    }

    if (!stylesheetResult?.code) {
      return null;
    }

    return {
      content: normalizeSelectorWhitespace(stylesheetResult.code),
    };
  };

  resourceHost.resourceNameToFileName = function (
    resourceName,
    containingFile,
    fallbackResolve,
  ) {
    // Angular's fallbackResolve callback expects (resourceUrl, containingFile),
    // NOT (directory, resourceName). Use it correctly or fall back to
    // path.join for simple relative paths.
    let resolved: string | null = null;
    if (fallbackResolve) {
      resolved = fallbackResolve(path.dirname(containingFile), resourceName);
    }
    const resolvedPath = normalizePath(
      resolved ?? path.join(path.dirname(containingFile), resourceName),
    );

    // All resource names that have template file extensions are assumed to be templates
    if (!options.stylesheetRegistry || !hasStyleExtension(resolvedPath)) {
      return resolvedPath;
    }

    // Register the hash-based external mapping so the resolveId hook can
    // resolve Angular's compiled stylesheet references back to the source.
    const externalId = createHash('sha256').update(resolvedPath).digest('hex');
    const filename = externalId + path.extname(resolvedPath);

    options.stylesheetRegistry.registerExternalRequest(filename, resolvedPath);
    debugStyles('NgtscProgram: external stylesheet ID mapped for resolveId', {
      resourceName,
      resolvedPath,
      filename,
    });

    // Return the real path so Angular can read the file during analysis.
    // Previously, returning the hash-based filename caused "Could not find
    // stylesheet file" errors because the hash doesn't exist on disk,
    // preventing AOT compilation for any component with styleUrls. (#2293)
    return resolvedPath;
  };
}

export function augmentProgramWithVersioning(program: ts.Program): void {
  const baseGetSourceFiles = program.getSourceFiles;
  program.getSourceFiles = function (...parameters) {
    const files: readonly (ts.SourceFile & { version?: string })[] =
      baseGetSourceFiles(...parameters);

    for (const file of files) {
      file.version ??= createHash('sha256').update(file.text).digest('hex');
    }

    return files;
  };
}

/**
 * Identifies the current content of a file. `undefined` if it doesn't exist or
 * can't be accessed, which TypeScript treats the same. The modification time
 * alone misses a symlink whose new target was written at the same time as the
 * old one.
 */
export function getFileVersion(file: string): string | undefined {
  try {
    const stats = statSync(file, { throwIfNoEntry: false });
    return stats && `${stats.mtimeMs}:${stats.ino}`;
  } catch {
    return undefined;
  }
}

/**
 * Pass `readAfter` for a file that was read before this call. If it was
 * modified since then, it counts as changed in the next rebuild, because the
 * compiler may have read the old content.
 */
export function trackInput(
  inputs: Map<string, string | undefined>,
  path: string,
  readAfter = Infinity,
): void {
  const file = normalizePath(path);
  if (!inputs.has(file)) {
    const version = getFileVersion(file);
    const isStale = version !== undefined && parseFloat(version) >= readAfter;
    inputs.set(file, isStale ? 'stale' : version);
  }
}

/**
 * Tracks every path the compiler reads or lists, and the ones it looks for and
 * doesn't find: creating one can change how an import resolves. `links` gets
 * the target of every symlink it resolves.
 */
export function trackSystemInputs(
  system: ts.System,
  inputs: Map<string, string | undefined>,
  links: Map<string, string>,
): ts.System {
  const trackMissing = (exists: boolean, path: string) => {
    if (!exists) {
      trackInput(inputs, path);
    }
    return exists;
  };

  return {
    ...system,
    readFile(path, encoding) {
      trackInput(inputs, path);
      return system.readFile(path, encoding);
    },
    fileExists: (path) => trackMissing(system.fileExists(path), path),
    directoryExists: (path) => trackMissing(system.directoryExists(path), path),
    getDirectories(path) {
      trackInput(inputs, path);
      return system.getDirectories(path);
    },
    realpath(path) {
      const target = system.realpath?.(path) ?? path;
      if (target !== path) {
        links.set(path, target);
      }
      return target;
    },
  };
}

export function augmentHostWithCaching(
  host: ts.CompilerHost,
  cache: Map<string, ts.SourceFile>,
): void {
  const baseGetSourceFile = host.getSourceFile;
  host.getSourceFile = function (
    fileName,
    languageVersion,
    onError,
    shouldCreateNewSourceFile,
    ...parameters
  ) {
    if (!shouldCreateNewSourceFile && cache.has(fileName)) {
      return cache.get(fileName);
    }

    const file = baseGetSourceFile.call(
      host,
      fileName,
      languageVersion,
      onError,
      true,
      ...parameters,
    );

    if (file) {
      cache.set(fileName, file);
    }

    return file;
  };
}

export function mergeTransformers(
  first: ts.CustomTransformers,
  second: ts.CustomTransformers,
): ts.CustomTransformers {
  const result: ts.CustomTransformers = {};

  if (first.before || second.before) {
    result.before = [...(first.before || []), ...(second.before || [])];
  }

  if (first.after || second.after) {
    result.after = [...(first.after || []), ...(second.after || [])];
  }

  if (first.afterDeclarations || second.afterDeclarations) {
    result.afterDeclarations = [
      ...(first.afterDeclarations || []),
      ...(second.afterDeclarations || []),
    ];
  }

  return result;
}

function hasStyleExtension(file: string): boolean {
  const extension = path.extname(file).toLowerCase();

  switch (extension) {
    case '.css':
    case '.scss':
    case '.sass':
    case '.less':
      return true;
    default:
      return false;
  }
}
