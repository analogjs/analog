import { realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { parseSync } from 'oxc-parser';
import { normalizePath } from 'vite';
import type { FileReplacement } from '../plugins/file-replacements.plugin.js';
import { canonicalPath } from './ngp-host-fs.js';

export interface NgpFileReplacement {
  replacePath: string;
  withPath: string;
  /** Canonical realpath for NGP's analyzer, which always resolves symlinks. */
  analyzerReplacePath: string;
  analyzerWithPath: string;
}

type DefaultExportKind = 'none' | 'value' | 'type';

const TS_REPLACEMENT_EXT_REGEX = /\.[cm]?ts$/i;
const DTS_REPLACEMENT_EXT_REGEX = /\.d\.[cm]?ts$/i;

/**
 * Resolves a replacement path using the same symlink policy as Vite and
 * `replaceFiles`: realpath by default, or normalized configured path when
 * `resolve.preserveSymlinks` is set. Falls back to `canonicalPath` when the
 * file does not exist yet (or was just deleted) so directory symlinks still
 * align with NGP's `hostFs`.
 */
export function resolveReplacementPath(
  filePath: string,
  preserveSymlinks: boolean,
): string {
  if (!preserveSymlinks) {
    try {
      return normalizePath(realpathSync.native(filePath));
    } catch {
      return canonicalPath(filePath);
    }
  }
  return normalizePath(filePath);
}

function isTypeScriptReplacementTarget(filePath: string): boolean {
  return (
    TS_REPLACEMENT_EXT_REGEX.test(filePath) &&
    !DTS_REPLACEMENT_EXT_REGEX.test(filePath)
  );
}

/**
 * Normalizes `{ replace, with }` entries for NGP's shared compilation program.
 *
 * Matches `replaceFiles`'s first-match precedence per `replace` path, skips
 * SSR-only `{ replace, ssr }` entries (since NGP shares one analyzer and type
 * checker across client and SSR environments), and skips non-TypeScript files
 * or self-replacements.
 */
export function normalizeNgpFileReplacements(
  replacements: readonly FileReplacement[] | undefined,
  workspaceRoot: string,
  preserveSymlinks: boolean,
): NgpFileReplacement[] {
  if (!replacements?.length) return [];

  const normalized: NgpFileReplacement[] = [];
  const seenReplace = new Set<string>();

  for (const replacement of replacements) {
    const replaceAbs = isAbsolute(replacement.replace)
      ? replacement.replace
      : resolve(workspaceRoot, replacement.replace);
    const replacePath = resolveReplacementPath(replaceAbs, preserveSymlinks);
    if (seenReplace.has(replacePath)) continue;
    seenReplace.add(replacePath);

    if (
      ('ssr' in replacement && replacement.ssr) ||
      !('with' in replacement) ||
      !replacement.with
    ) {
      continue;
    }

    if (!isTypeScriptReplacementTarget(replacePath)) continue;

    const withAbs = isAbsolute(replacement.with)
      ? replacement.with
      : resolve(workspaceRoot, replacement.with);
    const withPath = resolveReplacementPath(withAbs, preserveSymlinks);
    if (!isTypeScriptReplacementTarget(withPath)) continue;
    const analyzerReplacePath = preserveSymlinks
      ? resolveReplacementPath(replaceAbs, false)
      : replacePath;
    const analyzerWithPath = preserveSymlinks
      ? resolveReplacementPath(withAbs, false)
      : withPath;
    if (
      withPath === replacePath ||
      analyzerWithPath === analyzerReplacePath ||
      (preserveSymlinks &&
        (!isTypeScriptReplacementTarget(analyzerReplacePath) ||
          !isTypeScriptReplacementTarget(analyzerWithPath)))
    ) {
      continue;
    }

    normalized.push({
      replacePath,
      withPath,
      analyzerReplacePath,
      analyzerWithPath,
    });
  }

  return normalized;
}

/**
 * Builds a relative import specifier from `fromFile` to `toFile` using
 * JS-mapped extensions (`.ts`/`.tsx` -> `.js`, `.mts` -> `.mjs`, `.cts` -> `.cjs`)
 * so both `bundler` and `node16`/`nodenext` TypeScript resolution and NGP
 * resolve the replacement target at its real path.
 */
export function toRelativeImportSpecifier(
  fromFile: string,
  toFile: string,
): string {
  const rel = normalizePath(relative(dirname(fromFile), toFile));
  const target = rel.replace(
    /\.([cm]?)tsx?$/i,
    (_, prefix: string) => `.${prefix.toLowerCase()}js`,
  );
  if (
    target.startsWith('./') ||
    target.startsWith('../') ||
    isAbsolute(target)
  ) {
    return target;
  }
  return `./${target}`;
}

function getExportedName(node: any): string | undefined {
  if (!node) return undefined;
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'Literal' && typeof node.value === 'string') {
    return node.value;
  }
  return undefined;
}

function collectPatternNames(pattern: any, names: Set<string>): void {
  if (!pattern) return;
  switch (pattern.type) {
    case 'Identifier':
      names.add(pattern.name);
      break;
    case 'AssignmentPattern':
      collectPatternNames(pattern.left, names);
      break;
    case 'RestElement':
      collectPatternNames(pattern.argument, names);
      break;
    case 'ArrayPattern':
      for (const element of pattern.elements) {
        collectPatternNames(element, names);
      }
      break;
    case 'ObjectPattern':
      for (const prop of pattern.properties) {
        collectPatternNames(
          prop.type === 'RestElement' ? prop.argument : prop.value,
          names,
        );
      }
      break;
  }
}

function collectTopLevelBindings(
  stmt: any,
  valueBindings: Set<string>,
  typeOnlyBindings: Set<string>,
): void {
  if (!stmt) return;
  switch (stmt.type) {
    case 'VariableDeclaration':
      for (const decl of stmt.declarations) {
        collectPatternNames(decl.id, valueBindings);
      }
      break;
    case 'FunctionDeclaration':
    case 'TSDeclareFunction':
    case 'ClassDeclaration':
    case 'TSEnumDeclaration':
    case 'TSImportEqualsDeclaration':
      if (stmt.id?.name) valueBindings.add(stmt.id.name);
      break;
    case 'TSModuleDeclaration':
      if (stmt.id?.type === 'Identifier' && stmt.id.name) {
        valueBindings.add(stmt.id.name);
      }
      break;
    case 'TSTypeAliasDeclaration':
    case 'TSInterfaceDeclaration':
      if (stmt.id?.name) typeOnlyBindings.add(stmt.id.name);
      break;
    case 'ImportDeclaration':
      for (const spec of stmt.specifiers ?? []) {
        const name = spec.local?.name;
        if (!name) continue;
        if (stmt.importKind === 'type' || spec.importKind === 'type') {
          typeOnlyBindings.add(name);
        } else {
          valueBindings.add(name);
        }
      }
      break;
    case 'ExportNamedDeclaration':
      if (stmt.declaration) {
        collectTopLevelBindings(
          stmt.declaration,
          valueBindings,
          typeOnlyBindings,
        );
      }
      break;
  }
}

/**
 * Generates a minimal virtual re-export shim served at `replacePath` so NGP
 * and the TS7 LSP (`tsgo`/`tsrs`) pull `withPath` into the configured tsconfig
 * program at its real path, preserving relative imports and Angular resource
 * URLs.
 */
export function createReplacementShim(
  replacePath: string,
  withPath: string,
  withCode: string,
): string {
  const spec = JSON.stringify(toRelativeImportSpecifier(replacePath, withPath));
  const parsed = parseSync(withPath, withCode);
  const body = parsed.program.body;

  let defaultExport: DefaultExportKind = 'none';
  const valueBindings = new Set<string>();
  const typeOnlyBindings = new Set<string>();
  let defaultIdentifierName: string | undefined;

  for (const stmt of body) {
    if (stmt.type === 'TSExportAssignment') {
      return `import _r = require(${spec});\nexport = _r;\n`;
    }

    collectTopLevelBindings(stmt, valueBindings, typeOnlyBindings);

    if (stmt.type === 'ExportDefaultDeclaration') {
      const decl = stmt.declaration;
      if (decl.type === 'TSInterfaceDeclaration') {
        if (defaultExport === 'none') defaultExport = 'type';
      } else if (decl.type === 'Identifier') {
        defaultIdentifierName = decl.name;
        defaultExport = 'value';
      } else {
        defaultExport = 'value';
      }
    } else if (stmt.type === 'ExportNamedDeclaration') {
      for (const specifier of stmt.specifiers) {
        if (getExportedName(specifier.exported) !== 'default') continue;
        const isType =
          stmt.exportKind === 'type' || specifier.exportKind === 'type';
        if (!isType) {
          defaultExport = 'value';
        } else if (defaultExport === 'none') {
          defaultExport = 'type';
        }
      }
    } else if (
      stmt.type === 'ExportAllDeclaration' &&
      getExportedName(stmt.exported) === 'default'
    ) {
      if (stmt.exportKind !== 'type') {
        defaultExport = 'value';
      } else if (defaultExport === 'none') {
        defaultExport = 'type';
      }
    }
  }

  if (!parsed.module.hasModuleSyntax) {
    return `import ${spec};\n`;
  }

  if (
    defaultExport === 'value' &&
    defaultIdentifierName !== undefined &&
    typeOnlyBindings.has(defaultIdentifierName) &&
    !valueBindings.has(defaultIdentifierName)
  ) {
    defaultExport = 'type';
  }

  const lines = [`export * from ${spec};`];
  if (defaultExport === 'value') {
    lines.push(`export { default } from ${spec};`);
  } else if (defaultExport === 'type') {
    lines.push(`export type { default } from ${spec};`);
  }
  return `${lines.join('\n')}\n`;
}
