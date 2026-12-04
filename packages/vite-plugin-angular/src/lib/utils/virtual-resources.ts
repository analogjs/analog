// Shared Vite plugin helpers for routing component resources (templates)
// through virtual module ids. Both angular-vite-plugin and fast-compile-plugin
// use these so the rewriting + loading behavior stays in sync between them.
//
// Style ?inline imports now flow through Vite's native CSS pipeline via
// safeModulePaths (see safe-module-paths.ts). Only template ?raw imports
// still use virtual ids.

import { promises as fsPromises } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import * as vite from 'vite';
import { normalizePath, type ResolvedConfig } from 'vite';

import {
  normalizeVirtualRawPath,
  parseVirtualRawId,
  toVirtualRawId,
} from './virtual-ids.js';

interface PluginContextLike {
  addWatchFile(path: string): void;
}

const RAW_QUERY_RE = /[?&]raw(?:=|&|$)/;

function isFileLoadingAllowedInDev(
  filePath: string,
  resolvedConfig: ResolvedConfig | undefined,
): boolean {
  if (
    resolvedConfig?.command !== 'serve' ||
    !resolvedConfig.server?.fs ||
    typeof vite.isFileLoadingAllowed !== 'function'
  ) {
    return true;
  }
  return vite.isFileLoadingAllowed(resolvedConfig, filePath);
}

function hasVitestFsModuleCache(
  resolvedConfig: ResolvedConfig | undefined,
): boolean {
  const testConfig = (
    resolvedConfig as
      | {
          test?: {
            fsModuleCache?: boolean;
            experimental?: { fsModuleCache?: boolean };
          };
        }
      | undefined
  )?.test;
  return (
    testConfig?.fsModuleCache === true ||
    testConfig?.experimental?.fsModuleCache === true
  );
}

/**
 * Record an absolute resource path emitted by the plugin and return its
 * virtual raw id. Refuses invalid paths and, in dev, paths denied by Vite's
 * `server.fs` rules.
 */
export function registerVirtualRawPath(
  allowedPaths: Set<string>,
  absPath: string,
  resolvedConfig?: ResolvedConfig,
): string | undefined {
  const normalized = normalizeVirtualRawPath(absPath);
  if (!normalized || !isFileLoadingAllowedInDev(normalized, resolvedConfig)) {
    return undefined;
  }
  allowedPaths.add(normalized);
  return toVirtualRawId(normalized);
}

/**
 * Resolve a virtual raw id to its backing file path only if it was emitted by
 * this plugin (or restored from Vitest's `fsModuleCache`) and is allowed by
 * Vite's `server.fs` rules in dev.
 */
export function resolveAllowedVirtualRawPath(
  id: string,
  allowedPaths: ReadonlySet<string> | undefined,
  resolvedConfig?: ResolvedConfig,
): string | undefined {
  const normalized = parseVirtualRawId(id);
  if (!normalized) {
    return undefined;
  }
  const isRegistered =
    allowedPaths?.has(normalized) === true ||
    hasVitestFsModuleCache(resolvedConfig);
  if (!isRegistered) {
    return undefined;
  }
  if (!isFileLoadingAllowedInDev(normalized, resolvedConfig)) {
    return undefined;
  }
  return normalized;
}

function resolveImportPath(filePath: string, importer: string): string {
  return isAbsolute(filePath)
    ? normalizePath(resolve(filePath))
    : normalizePath(resolve(dirname(importer), filePath));
}

/**
 * Rewrite a user `.html?raw` import to a virtual raw id. Requires an importer
 * so direct dev-server HTTP requests cannot mint virtual raw ids, and checks
 * the pathname extension (not the query string).
 *
 * Routed through a virtual id (rather than `?analog-raw`) so the path Vite
 * sees has no file extension — keeps vite:asset / vite:css from re-tagging
 * the id before our load hook runs.
 */
export function rewriteHtmlRawImport(
  id: string,
  importer: string | undefined,
  allowedPaths: Set<string>,
  resolvedConfig?: ResolvedConfig,
): string | undefined {
  if (!importer) return undefined;
  const queryIndex = id.indexOf('?');
  if (queryIndex === -1) return undefined;
  const filePath = id.slice(0, queryIndex);
  const query = id.slice(queryIndex);
  if (!filePath.endsWith('.html') || !RAW_QUERY_RE.test(query)) {
    return undefined;
  }
  return registerVirtualRawPath(
    allowedPaths,
    resolveImportPath(filePath, importer),
    resolvedConfig,
  );
}

/**
 * Load a virtual raw module: validates that the id was emitted by this plugin
 * and passes Vite's `server.fs` check in dev, then reads the backing file,
 * registers it for HMR watching, and returns its content as a default-exported
 * string. Returns undefined when the id is not an allowed virtual raw id.
 */
export async function loadVirtualRawModule(
  ctx: PluginContextLike,
  id: string,
  allowedPaths: ReadonlySet<string> | undefined,
  resolvedConfig?: ResolvedConfig,
): Promise<string | undefined> {
  const filePath = resolveAllowedVirtualRawPath(
    id,
    allowedPaths,
    resolvedConfig,
  );
  if (!filePath) return undefined;
  ctx.addWatchFile(filePath);
  const content = await fsPromises.readFile(filePath, 'utf-8');
  return `export default ${JSON.stringify(content)}`;
}
