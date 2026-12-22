/**
 * Shared utilities used by both angular-vite-plugin.ts and
 * compilation-api/compilation-api-plugin.ts.
 */

import { existsSync, readFileSync } from 'node:fs';
import { basename, isAbsolute, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import * as vite from 'vite';

import {
  AnalogStylesheetRegistry,
  preprocessStylesheetResult,
  rewriteRelativeCssImports,
} from '../stylesheet-registry.js';
import { normalizeStylesheetDependencies } from '../style-preprocessor.js';
import type { StylePreprocessor } from '../style-preprocessor.js';
import type { FileReplacement } from '../plugins/file-replacements.plugin.js';
import { debugStylesV } from './debug.js';

export enum DiagnosticModes {
  None = 0,
  Option = 1 << 0,
  Syntactic = 1 << 1,
  Semantic = 1 << 2,
  All = Option | Syntactic | Semantic,
}

export function injectViteIgnoreForHmrMetadata(code: string): string {
  let patched = code.replace(
    /\bimport\(([a-zA-Z_$][\w$]*\.\u0275\u0275getReplaceMetadataURL)/g,
    'import(/* @vite-ignore */ $1',
  );

  if (patched === code) {
    patched = patched.replace(
      /import\((\S+getReplaceMetadataURL)/g,
      'import(/* @vite-ignore */ $1',
    );
  }

  return patched;
}

export function isIgnoredHmrFile(file: string): boolean {
  return file.endsWith('.tsbuildinfo');
}

/**
 * Convert Analog/Angular CLI-style file replacements into the flat record
 * expected by `AngularHostOptions.fileReplacements`.
 *
 * Only browser replacements (`{ replace, with }`) are converted. SSR-only
 * replacements (`{ replace, ssr }`) are left for the Vite runtime plugin to
 * handle — they should not be baked into the Angular compilation host because
 * that would apply them to both browser and server builds.
 *
 * Relative paths are resolved against `workspaceRoot` so that the host
 * receives the same absolute paths it would get from the Angular CLI.
 */
export function toAngularCompilationFileReplacements(
  replacements: FileReplacement[],
  workspaceRoot: string,
): Record<string, string> | undefined {
  const mappedReplacements = replacements.flatMap((replacement) => {
    if (!('with' in replacement)) {
      return [];
    }

    return [
      [
        isAbsolute(replacement.replace)
          ? replacement.replace
          : resolve(workspaceRoot, replacement.replace),
        isAbsolute(replacement.with)
          ? replacement.with
          : resolve(workspaceRoot, replacement.with),
      ] as const,
    ];
  });

  return mappedReplacements.length
    ? Object.fromEntries(mappedReplacements)
    : undefined;
}

export function parseComponentUpdateId(encodedId: string): [string, string] {
  const decoded = decodeURIComponent(encodedId);
  const separatorIndex = decoded.lastIndexOf('@');
  if (separatorIndex === -1) {
    return [decoded, ''];
  }
  return [decoded.slice(0, separatorIndex), decoded.slice(separatorIndex + 1)];
}

/**
 * Map Angular's `templateUpdates` (keyed by `encodedFilePath@ClassName`)
 * back to absolute file paths with their associated HMR code and component
 * class name.
 *
 * Angular's private Compilation API emits template update keys in the form
 * `encodeURIComponent(relativePath + '@' + className)`. We decode and resolve
 * them so the caller can look up updates by the same normalized absolute path
 * used elsewhere in the plugin (`outputFiles`, `classNames`, etc.).
 */
export function mapTemplateUpdatesToFiles(
  templateUpdates: ReadonlyMap<string, string> | undefined,
  rootDirsOrResolver?:
    | readonly string[]
    | ((fileId: string, className: string) => string),
): Map<string, Map<string, string>> {
  const updatesByFile = new Map<string, Map<string, string>>();

  templateUpdates?.forEach((code, encodedUpdateId) => {
    const [file, className] = parseComponentUpdateId(encodedUpdateId);
    const normalizedFile = vite.normalizePath(file);
    let resolvedFile: string;
    if (typeof rootDirsOrResolver === 'function') {
      resolvedFile = rootDirsOrResolver(normalizedFile, className);
    } else if (isAbsolute(normalizedFile)) {
      resolvedFile = normalizedFile;
    } else if (rootDirsOrResolver?.length) {
      const matchedDir =
        rootDirsOrResolver.length > 1
          ? (rootDirsOrResolver.find((dir) =>
              existsSync(resolve(dir, normalizedFile)),
            ) ?? rootDirsOrResolver[0])
          : rootDirsOrResolver[0];
      resolvedFile = vite.normalizePath(resolve(matchedDir, normalizedFile));
    } else {
      resolvedFile = vite.normalizePath(resolve(process.cwd(), normalizedFile));
    }

    let fileUpdates = updatesByFile.get(resolvedFile);
    if (!fileUpdates) {
      fileUpdates = new Map<string, string>();
      updatesByFile.set(resolvedFile, fileUpdates);
    }
    fileUpdates.set(className, code);
  });

  return updatesByFile;
}

export function describeStylesheetContent(code: string): {
  length: number;
  digest: string;
  preview: string;
} {
  return {
    length: code.length,
    digest: createHash('sha256').update(code).digest('hex').slice(0, 12),
    preview: code.replace(/\s+/g, ' ').trim().slice(0, 160),
  };
}

/**
 * Refreshes any already-served stylesheet records that map back to a changed
 * source file.
 *
 * This is the critical bridge for externalized Angular component styles during
 * HMR. Angular's resource watcher can notice that `/src/...component.css`
 * changed before Angular recompilation has had a chance to repopulate the
 * stylesheet registry. If we emit a CSS update against the existing virtual
 * stylesheet id without first refreshing the registry content, the browser gets
 * a hot update containing stale CSS. By rewriting the existing served records
 * from disk up front, HMR always pushes the latest source content.
 */
export function refreshStylesheetRegistryForFile(
  file: string,
  stylesheetRegistry?: AnalogStylesheetRegistry,
  stylePreprocessor?: StylePreprocessor,
): void {
  const normalizedFile = vite.normalizePath(file.split('?')[0]);
  if (!stylesheetRegistry || !existsSync(normalizedFile)) {
    return;
  }

  const publicIds = stylesheetRegistry.getPublicIdsForSource(normalizedFile);
  if (publicIds.length === 0) {
    return;
  }

  const rawCss = readFileSync(normalizedFile, 'utf-8');
  const preprocessed = preprocessStylesheetResult(
    rawCss,
    normalizedFile,
    stylePreprocessor,
  );
  const servedCss = rewriteRelativeCssImports(
    preprocessed.code,
    normalizedFile,
  );

  for (const publicId of publicIds) {
    stylesheetRegistry.registerServedStylesheet(
      {
        publicId,
        sourcePath: normalizedFile,
        originalCode: rawCss,
        normalizedCode: servedCss,
        dependencies: normalizeStylesheetDependencies(
          preprocessed.dependencies,
        ),
        diagnostics: preprocessed.diagnostics,
        tags: preprocessed.tags,
      },
      [
        normalizedFile,
        vite.normalizePath(normalizedFile),
        basename(normalizedFile),
        normalizedFile.replace(/^\//, ''),
      ],
    );
  }

  debugStylesV('stylesheet registry refreshed from source file', {
    file: normalizedFile,
    publicIds,
    dependencies: preprocessed.dependencies,
    diagnostics: preprocessed.diagnostics,
    tags: preprocessed.tags,
    source: describeStylesheetContent(rawCss),
    served: describeStylesheetContent(servedCss),
  });
}

/**
 * Checks for vitest run from the command line
 * @returns boolean
 */
export function isTestWatchMode(
  args: readonly string[] = process.argv,
): boolean {
  // vitest --run
  const hasRun = args.find((arg) => arg.includes('--run'));
  if (hasRun) {
    return false;
  }

  // vitest run
  if (args.includes('run')) {
    return false;
  }

  // vitest --no-run
  const hasNoRun = args.find((arg) => arg.includes('--no-run'));
  if (hasNoRun) {
    return true;
  }

  // check for --watch=false or --no-watch
  const hasWatch = args.find((arg) => arg.includes('watch'));
  if (hasWatch && ['false', 'no'].some((neg) => hasWatch.includes(neg))) {
    return false;
  }

  // check for --watch false
  const watchIndex = args.findIndex((arg) => arg.includes('watch'));
  const watchArg = args[watchIndex + 1];
  if (watchArg && watchArg === 'false') {
    return false;
  }

  return true;
}

export function getBrowserModeCliOverride(
  args: readonly string[] = process.argv.slice(2),
): boolean | undefined {
  let enabled: boolean | undefined;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--') {
      break;
    }

    const [flag, inlineValue] = args[i].split('=', 2);
    if (flag === '--no-browser' || flag === '--no-browser.enabled') {
      enabled = false;
    } else if (flag === '--browser' || flag === '--browser.enabled') {
      const value = inlineValue ?? args[i + 1];
      if (value === 'false' || (flag === '--browser' && value === 'no')) {
        enabled = false;
      } else if (
        flag === '--browser.enabled' ||
        value === undefined ||
        value.startsWith('-') ||
        value === 'true' ||
        value === 'yes'
      ) {
        enabled = true;
      }
    }
  }

  return enabled;
}

/**
 * Strips TypeScript syntax from a non-program file using Vite's built-in
 * transformer (`transformWithOxc` on Vite 8, `transformWithEsbuild` on Vite 6-7).
 */
export async function stripNonProgramTypeScript(
  code: string,
  id: string,
): Promise<{ code: string; map: vite.Rollup.SourceMapInput }> {
  const filename = id.split('?')[0];
  const stripped = vite.transformWithOxc
    ? await vite.transformWithOxc(code, filename, {
        lang: 'ts',
        sourcemap: true,
      })
    : await vite.transformWithEsbuild(code, filename, {
        loader: 'ts',
        sourcemap: true,
      });

  return {
    code: stripped.code,
    map: stripped.map ?? null,
  };
}
