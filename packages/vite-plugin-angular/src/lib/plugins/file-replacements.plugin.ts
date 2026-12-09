// source: https://github.com/Myrmod/vitejs-theming/blob/master/build-plugins/rollup/replace-files.js
import { realpathSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';
import {
  isAngularBuildContext,
  type AngularBuildContext,
} from '../angular-build-context.js';
import { debugCompiler } from '../utils/debug.js';

export interface FileReplacementsPluginOptions {
  replacements?: FileReplacement[];
  workspaceRoot?: string;
}

export function fileReplacementsPlugin(
  ctxOrOptions?: AngularBuildContext | FileReplacementsPluginOptions,
): Plugin | undefined {
  const replacements = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions.options.fileReplacements
    : (ctxOrOptions?.replacements ?? []);
  const workspaceRoot = isAngularBuildContext(ctxOrOptions)
    ? ctxOrOptions.options.workspaceRoot
    : (ctxOrOptions?.workspaceRoot ?? process.cwd());
  return replaceFiles(replacements, workspaceRoot) || undefined;
}

export function replaceFiles(
  replacements: FileReplacement[],
  workspaceRoot: string,
): Plugin | false {
  if (!replacements?.length) {
    return false;
  }

  let preserveSymlinks = false;
  let mappedReplacements: MappedReplacement[] | undefined;

  const mapReplacements = (): MappedReplacement[] =>
    replacements.map((fr: FileReplacement) => {
      const frSSR = fr as FileReplacementSSR;
      const frWith = fr as FileReplacementWith;

      return {
        ...fr,
        replace: toResolvedId(
          resolve(workspaceRoot, fr.replace),
          preserveSymlinks,
        ),
        ssr: frSSR.ssr
          ? isAbsolute(frSSR.ssr)
            ? frSSR.ssr
            : resolve(workspaceRoot, frSSR.ssr)
          : '',
        with: frWith.with
          ? isAbsolute(frWith.with)
            ? frWith.with
            : resolve(workspaceRoot, frWith.with)
          : '',
      };
    });

  return {
    name: 'rollup-plugin-replace-files',
    enforce: 'pre',
    configResolved(config) {
      preserveSymlinks = !!config.resolve?.preserveSymlinks;
      mappedReplacements = undefined;
    },
    async resolveId(source, importer, options) {
      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      });
      const resolvedId = resolved?.id && normalizePath(resolved.id);
      mappedReplacements ??= mapReplacements();
      const foundReplace = mappedReplacements.find(
        (replacement) => resolvedId === replacement.replace,
      );
      if (foundReplace) {
        try {
          if (this.environment.name === 'ssr' && foundReplace.ssr) {
            // return new file id for ssr
            return {
              id: foundReplace.ssr,
            };
          } else if (foundReplace.ssr) {
            return null;
          }

          // return new file id
          return {
            id: foundReplace.with,
          };
        } catch (err) {
          debugCompiler('file replacement error', {
            error: String(err),
            source,
            importer,
          });
          return null;
        }
      }
      return null;
    },
  };
}

// Vite resolves module ids to their real path unless
// `resolve.preserveSymlinks` is set, so apply the same policy to the key.
function toResolvedId(path: string, preserveSymlinks: boolean): string {
  if (!preserveSymlinks) {
    try {
      return normalizePath(realpathSync.native(path));
    } catch {
      // The file does not exist; keep the path as configured.
    }
  }
  return normalizePath(path);
}

interface MappedReplacement {
  replace: string;
  ssr: string;
  with: string;
}

export type FileReplacement = FileReplacementWith | FileReplacementSSR;

export interface FileReplacementBase {
  replace: string;
}
export interface FileReplacementWith extends FileReplacementBase {
  with: string;
}

export interface FileReplacementSSR extends FileReplacementBase {
  ssr: string;
}
