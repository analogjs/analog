import MagicString, { type SourceMap } from 'magic-string';
import { parseOxc, walkOxc } from '../compiler/utils.js';

const ANGULAR_CORE_MODULE = '@angular/core';
const INJECTION_TOKEN_NAME = 'InjectionToken';

export interface PureAnnotationResult {
  code: string;
  map: SourceMap | null;
}

/**
 * Annotates top-level and static-field `new InjectionToken(...)` expressions
 * imported from `@angular/core` with `/*@__PURE__*\/` so bundlers can
 * tree-shake unused tokens and their factory dependencies.
 */
export function annotatePureInjectionTokens(
  code: string,
  id: string,
  sourcemap: boolean,
): PureAnnotationResult | null {
  if (!code.includes(INJECTION_TOKEN_NAME)) {
    return null;
  }

  const parsed = parseOxc(id, code);
  if (parsed.errors.length > 0) {
    return null;
  }

  const tokenNames = new Set<string>();
  const namespaceNames = new Set<string>();

  for (const stmt of parsed.program.body) {
    if (
      stmt.type !== 'ImportDeclaration' ||
      stmt.importKind === 'type' ||
      stmt.source?.value !== ANGULAR_CORE_MODULE
    ) {
      continue;
    }

    for (const spec of stmt.specifiers ?? []) {
      if (spec.type === 'ImportSpecifier' && spec.importKind !== 'type') {
        const imported = spec.imported as
          | { name?: string; value?: string }
          | undefined;
        const importedName = imported?.name ?? imported?.value;
        if (importedName === INJECTION_TOKEN_NAME && spec.local?.name) {
          tokenNames.add(spec.local.name);
        }
      } else if (spec.type === 'ImportNamespaceSpecifier' && spec.local?.name) {
        namespaceNames.add(spec.local.name);
      }
    }
  }

  if (tokenNames.size === 0 && namespaceNames.size === 0) {
    return null;
  }

  const insertPositions: number[] = [];

  for (const stmt of parsed.program.body) {
    if (
      stmt.type === 'ImportDeclaration' ||
      stmt.type === 'ExportAllDeclaration'
    ) {
      continue;
    }

    collectPurePositions(
      stmt,
      code,
      tokenNames,
      namespaceNames,
      insertPositions,
    );
  }

  if (insertPositions.length === 0) {
    return null;
  }

  const ms = new MagicString(code);
  for (const pos of insertPositions) {
    ms.appendLeft(pos, '/*@__PURE__*/ ');
  }

  return {
    code: ms.toString(),
    map: sourcemap
      ? ms.generateMap({
          source: id,
          includeContent: true,
          hires: 'boundary',
        })
      : null,
  };
}

function collectPurePositions(
  root: any,
  code: string,
  tokenNames: Set<string>,
  namespaceNames: Set<string>,
  insertPositions: number[],
): void {
  walkOxc(root, (node) => {
    switch (node.type) {
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
      case 'BlockStatement':
      case 'StaticBlock':
      case 'MethodDefinition':
      case 'SwitchStatement':
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement':
        return false;

      case 'ClassDeclaration':
      case 'ClassExpression': {
        const className = node.id?.name;
        if (
          className &&
          (tokenNames.has(className) || namespaceNames.has(className))
        ) {
          return false;
        }
        for (const member of node.body?.body ?? []) {
          if (
            member.type === 'PropertyDefinition' &&
            member.static &&
            member.value
          ) {
            collectPurePositions(
              member.value,
              code,
              tokenNames,
              namespaceNames,
              insertPositions,
            );
          }
        }
        return false;
      }

      case 'NewExpression':
        if (
          isInjectionTokenCallee(node.callee, tokenNames, namespaceNames) &&
          !hasPureComment(code, node.start)
        ) {
          insertPositions.push(node.start);
        }
        return true;

      default:
        return true;
    }
  });
}

function unwrapExpression(node: any): any {
  let current = node;
  while (
    current &&
    (current.type === 'ParenthesizedExpression' ||
      current.type === 'TSAsExpression' ||
      current.type === 'TSSatisfiesExpression' ||
      current.type === 'TSNonNullExpression')
  ) {
    current = current.expression;
  }
  return current;
}

function isInjectionTokenCallee(
  calleeNode: any,
  tokenNames: Set<string>,
  namespaceNames: Set<string>,
): boolean {
  const callee = unwrapExpression(calleeNode);
  if (!callee) {
    return false;
  }

  if (callee.type === 'Identifier') {
    return tokenNames.has(callee.name);
  }

  if (callee.type === 'MemberExpression') {
    const obj = unwrapExpression(callee.object);
    if (obj?.type !== 'Identifier' || !namespaceNames.has(obj.name)) {
      return false;
    }
    if (!callee.computed) {
      return (
        callee.property?.type === 'Identifier' &&
        callee.property.name === INJECTION_TOKEN_NAME
      );
    }
    return (
      callee.property?.type === 'Literal' &&
      callee.property.value === INJECTION_TOKEN_NAME
    );
  }

  return false;
}

function hasPureComment(code: string, start: number): boolean {
  let i = start - 1;
  while (i >= 0) {
    while (i >= 0 && /\s/.test(code[i])) {
      i--;
    }
    if (i < 1 || code[i] !== '/' || code[i - 1] !== '*') {
      return false;
    }
    const commentStart = code.lastIndexOf('/*', i - 1);
    if (commentStart === -1 || commentStart + 2 > i - 1) {
      return false;
    }
    const content = code.slice(commentStart + 2, i - 1);
    if (content.includes('@__PURE__') || content.includes('#__PURE__')) {
      return true;
    }
    i = commentStart - 1;
  }
  return false;
}
