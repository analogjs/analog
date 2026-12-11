/**
 * AST-based in-scope runtime value resolution for constructor DI parameters.
 *
 * Determines whether a constructor parameter's TypeScript type annotation
 * resolves to an in-scope runtime binding (value import, class, function,
 * variable, non-const enum, or instantiated namespace) and is not shadowed by
 * an enclosing generic type parameter.
 */

export interface ClassRuntimeScope {
  /** Runtime value bindings in scope (value imports, classes, functions, vars, non-const enums, instantiated namespaces). */
  valueBindings: Set<string>;
  /** Runtime namespace bindings in scope (`import * as ns` and instantiated namespaces). */
  namespaceBindings: Set<string>;
  /** Generic type parameter names in scope (from the class and enclosing generic classes/functions). */
  typeParamNames: Set<string>;
}

export const EMPTY_RUNTIME_SCOPE: ClassRuntimeScope = {
  valueBindings: new Set(),
  namespaceBindings: new Set(),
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

/**
 * Return true when a non-`declare` `TSModuleDeclaration` emits a runtime
 * namespace object (i.e. contains at least one runtime statement or declaration).
 */
function isInstantiatedNamespace(decl: any): boolean {
  if (!decl || decl.type !== 'TSModuleDeclaration' || decl.declare) {
    return false;
  }
  const body = decl.body;
  if (!body) return false;
  if (body.type === 'TSModuleDeclaration') {
    return isInstantiatedNamespace(body);
  }
  if (body.type !== 'TSModuleBlock') return false;
  for (const stmt of body.body || []) {
    const inner =
      stmt.type === 'ExportNamedDeclaration'
        ? stmt.exportKind === 'type'
          ? null
          : stmt.declaration
        : stmt;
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
      if (isInstantiatedNamespace(inner)) return true;
      continue;
    }
    return true;
  }
  return false;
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

function collectStatementDeclarations(
  stmts: any[],
  valueBindings: Set<string>,
  namespaceBindings: Set<string>,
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
          namespaceBindings.add(localName);
        } else {
          valueBindings.add(localName);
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
      case 'FunctionDeclaration':
        if (decl.id?.name) valueBindings.add(decl.id.name);
        break;
      case 'VariableDeclaration':
        for (const d of decl.declarations || []) {
          collectBindingNames(d.id, valueBindings);
        }
        break;
      case 'TSEnumDeclaration':
        if (!decl.const && decl.id?.name) valueBindings.add(decl.id.name);
        break;
      case 'TSModuleDeclaration':
        if (isInstantiatedNamespace(decl)) {
          const root = getTypeNameRoot(decl.id);
          if (root) {
            valueBindings.add(root);
            namespaceBindings.add(root);
          }
        }
        break;
      case 'TSImportEqualsDeclaration':
        if (decl.importKind !== 'type' && decl.id?.name) {
          valueBindings.add(decl.id.name);
        }
        break;
    }
  }
}

function extendScope(
  parent: ClassRuntimeScope,
  addedValues?: Set<string>,
  addedNamespaces?: Set<string>,
  addedTypeParams?: Set<string>,
): ClassRuntimeScope {
  const hasValues = addedValues && addedValues.size > 0;
  const hasNamespaces = addedNamespaces && addedNamespaces.size > 0;
  const hasTypeParams = addedTypeParams && addedTypeParams.size > 0;
  if (!hasValues && !hasNamespaces && !hasTypeParams) return parent;
  return {
    valueBindings: hasValues
      ? new Set([...parent.valueBindings, ...addedValues])
      : parent.valueBindings,
    namespaceBindings: hasNamespaces
      ? new Set([...parent.namespaceBindings, ...addedNamespaces])
      : parent.namespaceBindings,
    typeParamNames: hasTypeParams
      ? new Set([...parent.typeParamNames, ...addedTypeParams])
      : parent.typeParamNames,
  };
}

/**
 * Walk a parsed OXC `Program` once and collect the lexical runtime scope
 * (`valueBindings`, `namespaceBindings`, `typeParamNames`) for every
 * `ClassDeclaration` and `ClassExpression` node.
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
        const addedValues = new Set<string>();
        const addedNamespaces = new Set<string>();
        collectStatementDeclarations(stmts, addedValues, addedNamespaces);
        const nextScope = extendScope(scope, addedValues, addedNamespaces);
        for (const stmt of stmts) visit(stmt, nextScope);
        return;
      }

      case 'SwitchStatement': {
        visit(node.discriminant, scope);
        const caseStmts: any[] = [];
        for (const c of node.cases || []) {
          if (Array.isArray(c.consequent)) caseStmts.push(...c.consequent);
        }
        const addedValues = new Set<string>();
        const addedNamespaces = new Set<string>();
        collectStatementDeclarations(caseStmts, addedValues, addedNamespaces);
        const nextScope = extendScope(scope, addedValues, addedNamespaces);
        for (const c of node.cases || []) {
          visit(c.test, nextScope);
          visit(c.consequent, nextScope);
        }
        return;
      }

      case 'ClassDeclaration':
      case 'ClassExpression': {
        const addedValues = new Set<string>();
        const addedTypeParams = new Set<string>();
        if (node.id?.name && !scope.valueBindings.has(node.id.name)) {
          addedValues.add(node.id.name);
        }
        collectTypeParamNames(node, addedTypeParams);
        const classScope = extendScope(
          scope,
          addedValues,
          undefined,
          addedTypeParams,
        );
        scopes.set(node, classScope);
        visit(node.decorators, scope);
        visit(node.superClass, scope);
        visit(node.body, classScope);
        return;
      }

      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        const addedValues = new Set<string>();
        const addedTypeParams = new Set<string>();
        if (
          node.type === 'FunctionExpression' &&
          node.id?.name &&
          !scope.valueBindings.has(node.id.name)
        ) {
          addedValues.add(node.id.name);
        }
        collectTypeParamNames(node, addedTypeParams);
        const params: any[] = node.params?.items || node.params || [];
        for (const p of params) {
          const inner = p?.type === 'TSParameterProperty' ? p.parameter : p;
          if (inner?.type === 'Identifier' && inner.name === 'this') continue;
          collectBindingNames(inner, addedValues);
        }
        const fnScope = extendScope(
          scope,
          addedValues,
          undefined,
          addedTypeParams,
        );
        visit(params, fnScope);
        visit(node.body, fnScope);
        return;
      }

      case 'CatchClause': {
        const addedValues = new Set<string>();
        if (node.param) collectBindingNames(node.param, addedValues);
        visit(node.body, extendScope(scope, addedValues));
        return;
      }

      case 'ForStatement': {
        const addedValues = new Set<string>();
        if (node.init?.type === 'VariableDeclaration') {
          for (const d of node.init.declarations || []) {
            collectBindingNames(d.id, addedValues);
          }
        }
        const forScope = extendScope(scope, addedValues);
        visit(node.init, forScope);
        visit(node.test, forScope);
        visit(node.update, forScope);
        visit(node.body, forScope);
        return;
      }

      case 'ForInStatement':
      case 'ForOfStatement': {
        const addedValues = new Set<string>();
        if (node.left?.type === 'VariableDeclaration') {
          for (const d of node.left.declarations || []) {
            collectBindingNames(d.id, addedValues);
          }
        }
        const forScope = extendScope(scope, addedValues);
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
  const isQualified = typeNameNode.type === 'TSQualifiedName';
  const rootName = getTypeNameRoot(typeNameNode);
  if (!rootName) return null;

  if (scope.typeParamNames.has(rootName) || typeOnlyImports.has(rootName)) {
    return null;
  }

  const hasRuntimeBinding = isQualified
    ? scope.valueBindings.has(rootName) || scope.namespaceBindings.has(rootName)
    : scope.valueBindings.has(rootName);

  if (!hasRuntimeBinding) {
    return null;
  }

  return (
    typeNameNode.name ?? sourceCode.slice(typeNameNode.start, typeNameNode.end)
  );
}
