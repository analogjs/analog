/**
 * AST-based in-scope runtime value resolution for constructor DI parameters.
 *
 * Determines whether a constructor parameter's TypeScript type annotation
 * resolves to an in-scope runtime binding (value import, class, function,
 * variable, non-const enum, or instantiated namespace) and is not shadowed by
 * an enclosing generic type parameter.
 */

interface LocalNamespaceInfo {
  /** Exported runtime value members (classes, functions, vars, non-const enums, import-equals). */
  values: Set<string>;
  /** Exported instantiated nested namespaces by member name. */
  namespaces: Map<string, LocalNamespaceInfo>;
  /** Exported non-type `import X = ...` aliases whose nested members cannot be resolved statically. */
  opaqueNamespaces: Set<string>;
}

export interface ClassRuntimeScope {
  /** Runtime value bindings in scope (value imports, classes, functions, vars, non-const enums, instantiated namespaces). */
  valueBindings: Set<string>;
  /** Runtime namespace bindings in scope (`import * as ns` and instantiated namespaces). */
  namespaceBindings: Set<string>;
  /** Exported runtime member tables for locally declared instantiated namespaces in scope. */
  localNamespaces: Map<string, LocalNamespaceInfo>;
  /** Generic type parameter names in scope (from the class and enclosing generic classes/functions). */
  typeParamNames: Set<string>;
}

export const EMPTY_RUNTIME_SCOPE: ClassRuntimeScope = {
  valueBindings: new Set(),
  namespaceBindings: new Set(),
  localNamespaces: new Map(),
  typeParamNames: new Set(),
};

const SKIP_KEYS = new Set([
  'type',
  'start',
  'end',
  'range',
  'loc',
  'typeAnnotation',
  'typeParameters',
  'typeArguments',
  'returnType',
  'implements',
  'superTypeParameters',
]);

const VAR_HOIST_STOP_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ClassDeclaration',
  'ClassExpression',
  'TSModuleDeclaration',
  'StaticBlock',
  'ImportDeclaration',
  'TSInterfaceDeclaration',
  'TSTypeAliasDeclaration',
]);

/** Recursively collect all bound identifiers from a binding pattern. */
export function collectBindingNames(
  pattern: any,
  out: string[] | Set<string>,
): void {
  if (!pattern) return;
  switch (pattern.type) {
    case 'Identifier':
      if (out instanceof Set) {
        out.add(pattern.name);
      } else {
        out.push(pattern.name);
      }
      break;
    case 'ObjectPattern':
      for (const prop of pattern.properties || []) {
        collectBindingNames(
          prop.type === 'RestElement' ? prop.argument : prop.value,
          out,
        );
      }
      break;
    case 'ArrayPattern':
      for (const el of pattern.elements || []) collectBindingNames(el, out);
      break;
    case 'RestElement':
      collectBindingNames(pattern.argument, out);
      break;
    case 'AssignmentPattern':
      collectBindingNames(pattern.left, out);
      break;
  }
}

/**
 * Extract the dotted identifier chain from an `Identifier` or
 * `TSQualifiedName` (e.g. `Ns.Sub.Svc` -> `['Ns', 'Sub', 'Svc']`).
 */
function getQualifiedNameParts(node: any): string[] {
  const parts: string[] = [];
  let curr = node;
  while (curr?.type === 'TSQualifiedName') {
    if (curr.right?.type !== 'Identifier') return [];
    parts.push(curr.right.name);
    curr = curr.left;
  }
  if (curr?.type !== 'Identifier') return [];
  parts.push(curr.name);
  parts.reverse();
  return parts;
}

/**
 * Walk `TSQualifiedName.left` to extract the leftmost root `Identifier` name
 * (e.g. `Ns.Sub.Svc` -> `'Ns'`, `Svc` -> `'Svc'`).
 */
export function getTypeNameRoot(node: any): string | null {
  let curr = node;
  while (curr?.type === 'TSQualifiedName') {
    curr = curr.left;
  }
  return curr?.type === 'Identifier' ? curr.name : null;
}

function createNamespaceInfo(): LocalNamespaceInfo {
  return {
    values: new Set(),
    namespaces: new Map(),
    opaqueNamespaces: new Set(),
  };
}

function mergeNamespaceInfo(
  target: LocalNamespaceInfo,
  source: LocalNamespaceInfo,
): void {
  for (const v of source.values) target.values.add(v);
  for (const o of source.opaqueNamespaces) target.opaqueNamespaces.add(o);
  for (const [name, child] of source.namespaces) {
    const existing = target.namespaces.get(name);
    if (existing) {
      mergeNamespaceInfo(existing, child);
    } else {
      const copy = createNamespaceInfo();
      mergeNamespaceInfo(copy, child);
      target.namespaces.set(name, copy);
    }
  }
}

function cloneNamespaceInfo(info: LocalNamespaceInfo): LocalNamespaceInfo {
  const copy = createNamespaceInfo();
  mergeNamespaceInfo(copy, info);
  return copy;
}

/**
 * Extract exported runtime value/namespace members from a `TSModuleDeclaration`
 * body, returning `null` when the namespace has no runtime statements and is
 * therefore erased by TypeScript.
 */
function extractNamespaceBlockInfo(body: any): LocalNamespaceInfo | null {
  if (!body) return null;
  if (body.type === 'TSModuleDeclaration') {
    const nested = new Map<string, LocalNamespaceInfo>();
    if (!collectNamespaceDeclaration(body, nested)) return null;
    return {
      values: new Set(),
      namespaces: nested,
      opaqueNamespaces: new Set(),
    };
  }
  if (body.type !== 'TSModuleBlock') return null;

  let hasRuntimeStmt = false;
  const info = createNamespaceInfo();

  for (const stmt of body.body || []) {
    const isExported = stmt.type === 'ExportNamedDeclaration';
    if (isExported && stmt.exportKind === 'type') continue;
    const inner = isExported ? stmt.declaration : stmt;
    if (!inner) continue;
    if (
      inner.type === 'TSInterfaceDeclaration' ||
      inner.type === 'TSTypeAliasDeclaration' ||
      inner.type === 'EmptyStatement' ||
      inner.declare
    ) {
      continue;
    }
    if (inner.type === 'TSEnumDeclaration' && inner.const) {
      continue;
    }
    if (
      inner.type === 'TSImportEqualsDeclaration' &&
      inner.importKind === 'type'
    ) {
      continue;
    }
    if (inner.type === 'TSModuleDeclaration') {
      if (isExported) {
        if (collectNamespaceDeclaration(inner, info.namespaces)) {
          hasRuntimeStmt = true;
        }
      } else if (!inner.declare && extractNamespaceBlockInfo(inner.body)) {
        hasRuntimeStmt = true;
      }
      continue;
    }

    hasRuntimeStmt = true;
    if (!isExported) continue;

    switch (inner.type) {
      case 'ClassDeclaration':
      case 'FunctionDeclaration':
      case 'TSEnumDeclaration':
        if (inner.id?.name) info.values.add(inner.id.name);
        break;
      case 'VariableDeclaration':
        for (const d of inner.declarations || []) {
          collectBindingNames(d.id, info.values);
        }
        break;
      case 'TSImportEqualsDeclaration':
        if (inner.id?.name) {
          info.values.add(inner.id.name);
          info.opaqueNamespaces.add(inner.id.name);
        }
        break;
    }
  }

  return hasRuntimeStmt ? info : null;
}

/**
 * Record an instantiated non-`declare` `TSModuleDeclaration` (including dotted
 * forms like `namespace A.B { ... }`) into `targetMap`, returning `true` when
 * instantiated.
 */
function collectNamespaceDeclaration(
  decl: any,
  targetMap: Map<string, LocalNamespaceInfo>,
): boolean {
  if (!decl || decl.type !== 'TSModuleDeclaration' || decl.declare) {
    return false;
  }
  const idParts = getQualifiedNameParts(decl.id);
  if (idParts.length === 0) return false;

  const leafInfo = extractNamespaceBlockInfo(decl.body);
  if (!leafInfo) return false;

  let currentMap = targetMap;
  for (let i = 0; i < idParts.length - 1; i++) {
    const seg = idParts[i];
    let next = currentMap.get(seg);
    if (!next) {
      next = createNamespaceInfo();
      currentMap.set(seg, next);
    }
    currentMap = next.namespaces;
  }

  const finalName = idParts[idParts.length - 1];
  const existing = currentMap.get(finalName);
  if (existing) {
    mergeNamespaceInfo(existing, leafInfo);
  } else {
    currentMap.set(finalName, leafInfo);
  }
  return true;
}

function collectTypeParamNames(node: any, out: Set<string>): void {
  const params = node?.typeParameters?.params;
  if (!Array.isArray(params)) return;
  for (const param of params) {
    const name =
      typeof param?.name === 'string' ? param.name : param?.name?.name;
    if (name) out.add(name);
  }
}

/**
 * Collect `var`-declared bindings hoisted to the enclosing function, module,
 * namespace, or static-block boundary without descending into nested scopes.
 */
function collectHoistedVars(node: any, out: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectHoistedVars(item, out);
    return;
  }
  if (typeof node.type !== 'string' || VAR_HOIST_STOP_TYPES.has(node.type)) {
    return;
  }
  if (node.type === 'VariableDeclaration' && node.kind === 'var') {
    for (const d of node.declarations || []) {
      collectBindingNames(d.id, out);
    }
    return;
  }
  for (const key of Object.keys(node)) {
    if (SKIP_KEYS.has(key)) continue;
    const value = node[key];
    if (value && typeof value === 'object') {
      collectHoistedVars(value, out);
    }
  }
}

interface ScopeDelta {
  values?: Set<string>;
  namespaces?: Set<string>;
  localNamespaces?: Map<string, LocalNamespaceInfo>;
  typeParams?: Set<string>;
  shadowedTypeParams?: Set<string>;
}

function collectStatementDeclarations(
  stmts: any[],
  values: Set<string>,
  namespaces: Set<string>,
  localNamespaces: Map<string, LocalNamespaceInfo>,
  shadowedTypeParams: Set<string>,
): void {
  for (const stmt of stmts) {
    if (!stmt) continue;
    if (stmt.type === 'ImportDeclaration') {
      if (stmt.importKind === 'type') continue;
      for (const spec of stmt.specifiers || []) {
        if (spec.importKind === 'type') continue;
        const localName: string | undefined = spec.local?.name;
        if (!localName) continue;
        if (spec.type === 'ImportNamespaceSpecifier') {
          namespaces.add(localName);
        } else {
          values.add(localName);
        }
      }
      continue;
    }

    if (stmt.type === 'ExportNamedDeclaration' && stmt.exportKind === 'type') {
      continue;
    }

    const decl =
      stmt.type === 'ExportNamedDeclaration' ||
      stmt.type === 'ExportDefaultDeclaration'
        ? stmt.declaration
        : stmt;
    if (!decl) continue;

    switch (decl.type) {
      case 'ClassDeclaration':
        if (decl.id?.name) {
          values.add(decl.id.name);
          shadowedTypeParams.add(decl.id.name);
        }
        break;
      case 'FunctionDeclaration':
        if (decl.id?.name) values.add(decl.id.name);
        break;
      case 'VariableDeclaration':
        for (const d of decl.declarations || []) {
          collectBindingNames(d.id, values);
        }
        break;
      case 'TSEnumDeclaration':
        if (!decl.const && decl.id?.name) {
          values.add(decl.id.name);
          shadowedTypeParams.add(decl.id.name);
        }
        break;
      case 'TSModuleDeclaration':
        if (collectNamespaceDeclaration(decl, localNamespaces)) {
          const root = getTypeNameRoot(decl.id);
          if (root) {
            values.add(root);
            namespaces.add(root);
            shadowedTypeParams.add(root);
          }
        }
        break;
      case 'TSImportEqualsDeclaration':
        if (decl.importKind !== 'type' && decl.id?.name) {
          values.add(decl.id.name);
        }
        break;
    }
  }
}

function extendScope(
  parent: ClassRuntimeScope,
  delta: ScopeDelta,
): ClassRuntimeScope {
  const hasValues = !!delta.values && delta.values.size > 0;
  const hasNamespaces = !!delta.namespaces && delta.namespaces.size > 0;
  const hasLocalNamespaces =
    !!delta.localNamespaces && delta.localNamespaces.size > 0;
  const hasTypeParams = !!delta.typeParams && delta.typeParams.size > 0;
  const shadowsParentTypeParam =
    !!delta.shadowedTypeParams &&
    delta.shadowedTypeParams.size > 0 &&
    parent.typeParamNames.size > 0 &&
    [...delta.shadowedTypeParams].some((n) => parent.typeParamNames.has(n));
  const shadowsParentLocalNs =
    hasValues &&
    parent.localNamespaces.size > 0 &&
    [...delta.values!].some(
      (n) => parent.localNamespaces.has(n) && !delta.localNamespaces?.has(n),
    );

  if (
    !hasValues &&
    !hasNamespaces &&
    !hasLocalNamespaces &&
    !hasTypeParams &&
    !shadowsParentTypeParam &&
    !shadowsParentLocalNs
  ) {
    return parent;
  }

  let localNamespaces = parent.localNamespaces;
  if (hasLocalNamespaces || shadowsParentLocalNs) {
    localNamespaces = new Map(parent.localNamespaces);
    if (shadowsParentLocalNs) {
      for (const name of delta.values!) {
        if (!delta.localNamespaces?.has(name)) {
          localNamespaces.delete(name);
        }
      }
    }
    if (hasLocalNamespaces) {
      for (const [name, info] of delta.localNamespaces!) {
        localNamespaces.set(name, cloneNamespaceInfo(info));
      }
    }
  }

  let typeParamNames = parent.typeParamNames;
  if (hasTypeParams || shadowsParentTypeParam) {
    typeParamNames = new Set(parent.typeParamNames);
    if (shadowsParentTypeParam) {
      for (const name of delta.shadowedTypeParams!) {
        typeParamNames.delete(name);
      }
    }
    if (hasTypeParams) {
      for (const name of delta.typeParams!) {
        typeParamNames.add(name);
      }
    }
  }

  return {
    valueBindings: hasValues
      ? new Set([...parent.valueBindings, ...delta.values!])
      : parent.valueBindings,
    namespaceBindings: hasNamespaces
      ? new Set([...parent.namespaceBindings, ...delta.namespaces!])
      : parent.namespaceBindings,
    localNamespaces,
    typeParamNames,
  };
}

/**
 * Walk a parsed OXC `Program` once and collect the lexical runtime scope
 * (`valueBindings`, `namespaceBindings`, `localNamespaces`, `typeParamNames`)
 * for every `ClassDeclaration` and `ClassExpression` node.
 */
export function collectClassRuntimeScopes(
  program: any,
): Map<any, ClassRuntimeScope> {
  const scopes = new Map<any, ClassRuntimeScope>();

  function visit(node: any, scope: ClassRuntimeScope): void {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item, scope);
      return;
    }
    if (typeof node.type !== 'string') return;

    switch (node.type) {
      case 'ImportDeclaration':
      case 'TSInterfaceDeclaration':
      case 'TSTypeAliasDeclaration':
        return;

      case 'Program':
      case 'BlockStatement':
      case 'TSModuleBlock':
      case 'StaticBlock': {
        const stmts: any[] = node.body || [];
        const values = new Set<string>();
        const namespaces = new Set<string>();
        const localNamespaces = new Map<string, LocalNamespaceInfo>();
        const shadowedTypeParams = new Set<string>();
        collectStatementDeclarations(
          stmts,
          values,
          namespaces,
          localNamespaces,
          shadowedTypeParams,
        );
        if (node.type !== 'BlockStatement') {
          for (const stmt of stmts) collectHoistedVars(stmt, values);
        }
        const nextScope = extendScope(scope, {
          values,
          namespaces,
          localNamespaces,
          shadowedTypeParams,
        });
        for (const stmt of stmts) visit(stmt, nextScope);
        return;
      }

      case 'SwitchStatement': {
        visit(node.discriminant, scope);
        const caseStmts: any[] = [];
        for (const c of node.cases || []) {
          if (Array.isArray(c.consequent)) caseStmts.push(...c.consequent);
        }
        const values = new Set<string>();
        const namespaces = new Set<string>();
        const localNamespaces = new Map<string, LocalNamespaceInfo>();
        const shadowedTypeParams = new Set<string>();
        collectStatementDeclarations(
          caseStmts,
          values,
          namespaces,
          localNamespaces,
          shadowedTypeParams,
        );
        const nextScope = extendScope(scope, {
          values,
          namespaces,
          localNamespaces,
          shadowedTypeParams,
        });
        for (const c of node.cases || []) {
          visit(c.test, nextScope);
          visit(c.consequent, nextScope);
        }
        return;
      }

      case 'ClassDeclaration':
      case 'ClassExpression': {
        const values = new Set<string>();
        const typeParams = new Set<string>();
        const shadowedTypeParams = new Set<string>();
        if (node.id?.name) {
          if (!scope.valueBindings.has(node.id.name)) {
            values.add(node.id.name);
          }
          if (node.type === 'ClassExpression') {
            shadowedTypeParams.add(node.id.name);
          }
        }
        collectTypeParamNames(node, typeParams);
        const classScope = extendScope(scope, {
          values,
          typeParams,
          shadowedTypeParams,
        });
        scopes.set(node, classScope);
        visit(node.decorators, scope);
        visit(node.superClass, scope);
        visit(node.body, classScope);
        return;
      }

      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        const values = new Set<string>();
        const typeParams = new Set<string>();
        if (
          node.type === 'FunctionExpression' &&
          node.id?.name &&
          !scope.valueBindings.has(node.id.name)
        ) {
          values.add(node.id.name);
        }
        collectTypeParamNames(node, typeParams);
        const params: any[] = node.params?.items || node.params || [];
        for (const p of params) {
          const inner = p?.type === 'TSParameterProperty' ? p.parameter : p;
          if (inner?.type === 'Identifier' && inner.name === 'this') continue;
          collectBindingNames(inner, values);
        }
        if (node.body?.type === 'BlockStatement') {
          for (const stmt of node.body.body || []) {
            collectHoistedVars(stmt, values);
          }
        }
        const fnScope = extendScope(scope, { values, typeParams });
        visit(params, fnScope);
        visit(node.body, fnScope);
        return;
      }

      case 'CatchClause': {
        const values = new Set<string>();
        if (node.param) collectBindingNames(node.param, values);
        visit(node.body, extendScope(scope, { values }));
        return;
      }

      case 'ForStatement': {
        const values = new Set<string>();
        if (node.init?.type === 'VariableDeclaration') {
          for (const d of node.init.declarations || []) {
            collectBindingNames(d.id, values);
          }
        }
        const forScope = extendScope(scope, { values });
        visit(node.init, forScope);
        visit(node.test, forScope);
        visit(node.update, forScope);
        visit(node.body, forScope);
        return;
      }

      case 'ForInStatement':
      case 'ForOfStatement': {
        const values = new Set<string>();
        if (node.left?.type === 'VariableDeclaration') {
          for (const d of node.left.declarations || []) {
            collectBindingNames(d.id, values);
          }
        }
        const forScope = extendScope(scope, { values });
        visit(node.left, forScope);
        visit(node.right, forScope);
        visit(node.body, forScope);
        return;
      }

      default:
        for (const key of Object.keys(node)) {
          if (SKIP_KEYS.has(key)) continue;
          const value = node[key];
          if (value && typeof value === 'object') {
            visit(value, scope);
          }
        }
    }
  }

  visit(program, EMPTY_RUNTIME_SCOPE);
  return scopes;
}

function unwrapParenthesizedType(typeAnn: any): any {
  let curr = typeAnn;
  while (curr?.type === 'TSParenthesizedType' && curr.typeAnnotation) {
    curr = curr.typeAnnotation;
  }
  return curr;
}

function isNullishType(t: any): boolean {
  const unwrapped = unwrapParenthesizedType(t);
  if (!unwrapped) return true;
  if (
    unwrapped.type === 'TSNullKeyword' ||
    unwrapped.type === 'TSUndefinedKeyword' ||
    unwrapped.type === 'TSVoidKeyword'
  ) {
    return true;
  }
  if (
    unwrapped.type === 'TSLiteralType' &&
    (unwrapped.literal?.type === 'NullLiteral' ||
      (unwrapped.literal?.type === 'Literal' &&
        unwrapped.literal.value === null))
  ) {
    return true;
  }
  return false;
}

function hasLocalNamespaceMember(
  rootInfo: LocalNamespaceInfo,
  parts: string[],
): boolean {
  let curr = rootInfo;
  for (let i = 1; i < parts.length - 1; i++) {
    const seg = parts[i];
    if (curr.opaqueNamespaces.has(seg)) return true;
    const next = curr.namespaces.get(seg);
    if (!next) return false;
    curr = next;
  }
  const leaf = parts[parts.length - 1];
  return curr.values.has(leaf);
}

/**
 * Resolve a constructor parameter's TypeScript type annotation to an
 * in-scope runtime DI token string, or `null` when the annotation does not
 * resolve to a single runtime value.
 */
export function resolveCtorParamTypeRef(
  typeAnn: any,
  sourceCode: string,
  scope: ClassRuntimeScope,
  typeOnlyImports: Set<string>,
): string | null {
  let resolved = unwrapParenthesizedType(typeAnn);
  if (!resolved) return null;

  while (resolved?.type === 'TSUnionType') {
    const nonNullTypes = (resolved.types || []).filter(
      (t: any) => !isNullishType(t),
    );
    if (nonNullTypes.length !== 1) return null;
    resolved = unwrapParenthesizedType(nonNullTypes[0]);
  }

  if (resolved?.type !== 'TSTypeReference' || !resolved.typeName) {
    return null;
  }

  const typeNameNode = resolved.typeName;
  const parts = getQualifiedNameParts(typeNameNode);
  if (parts.length === 0) return null;
  const rootName = parts[0];
  const isQualified = parts.length > 1;

  if (scope.typeParamNames.has(rootName) || typeOnlyImports.has(rootName)) {
    return null;
  }

  const hasRuntimeBinding = isQualified
    ? scope.valueBindings.has(rootName) || scope.namespaceBindings.has(rootName)
    : scope.valueBindings.has(rootName);

  if (!hasRuntimeBinding) {
    return null;
  }

  if (isQualified) {
    const localNs = scope.localNamespaces.get(rootName);
    if (localNs && !hasLocalNamespaceMember(localNs, parts)) {
      return null;
    }
  }

  return (
    typeNameNode.name ?? sourceCode.slice(typeNameNode.start, typeNameNode.end)
  );
}
