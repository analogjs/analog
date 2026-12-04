// Virtual module id helpers for external component resources (template files).
// Routing through virtual ids keeps Vite's extension-based plugins
// (vite:asset, vite:css) out of the picture because the id has no file
// extension. Access is restricted to paths registered by the plugin and
// validated against Vite's server.fs allow/deny rules in dev.
//
// Style ?inline imports now flow through Vite's native CSS pipeline via
// safeModulePaths (see safe-module-paths.ts). Only template ?raw imports
// still use virtual ids. See #2263 / #2283 / #2310.

import { isAbsolute, resolve } from 'node:path';
import { normalizePath } from 'vite';

export const VIRTUAL_RAW_PREFIX = 'virtual:@analogjs/vite-plugin-angular:raw:';

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

function encode(absPath: string): string {
  return Buffer.from(absPath, 'utf-8').toString('base64url');
}

function decode(encoded: string): string {
  return Buffer.from(encoded, 'base64url').toString('utf-8');
}

export function normalizeVirtualRawPath(filePath: string): string | undefined {
  if (!filePath || filePath.includes('\0') || !isAbsolute(filePath)) {
    return undefined;
  }
  return normalizePath(resolve(filePath));
}

export function toVirtualRawId(absPath: string): string {
  return `${VIRTUAL_RAW_PREFIX}${encode(absPath)}`;
}

/**
 * Strictly parse and validate a virtual raw module id, returning the
 * normalized absolute path only if the id carries a canonical base64url
 * encoding of a normalized absolute path without null bytes.
 */
export function parseVirtualRawId(id: string): string | undefined {
  const bareId = id.startsWith('\0') ? id.slice(1) : id;
  if (!bareId.startsWith(VIRTUAL_RAW_PREFIX)) {
    return undefined;
  }
  const payload = bareId.slice(VIRTUAL_RAW_PREFIX.length);
  if (!BASE64URL_RE.test(payload)) {
    return undefined;
  }
  const normalized = normalizeVirtualRawPath(decode(payload));
  if (!normalized || toVirtualRawId(normalized) !== bareId) {
    return undefined;
  }
  return normalized;
}
