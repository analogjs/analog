import * as o from '@angular/compiler';
import { ComponentRegistry } from './registry.js';

/** Recursively collect all DeferredBlock nodes from a template AST. */
export function collectDeferBlocks(nodes: any[]): any[] {
  const result: any[] = [];
  function walk(node: any) {
    if (!node) return;
    if (node.constructor?.name === 'DeferredBlock') {
      result.push(node);
    }
    // Walk all possible child structures across block types:
    // Element/Template: children
    // IfBlock: branches (each has children)
    // ForLoopBlock: children, empty (has children)
    // SwitchBlock: groups (Angular v21+, each is a SwitchBlockCaseGroup with
    //   children) or cases (Angular v18-v20, each has children)
    // DeferredBlock: children, placeholder/loading/error (each has children)
    if (Array.isArray(node.children)) node.children.forEach(walk);
    if (Array.isArray(node.branches)) node.branches.forEach(walk);
    if (Array.isArray(node.errorBlocks)) node.errorBlocks.forEach(walk);
    if (Array.isArray(node.groups)) node.groups.forEach(walk);
    if (Array.isArray(node.cases)) node.cases.forEach(walk);
    if (node.empty?.children) node.empty.children.forEach(walk);
    if (node.placeholder?.children) node.placeholder.children.forEach(walk);
    if (node.loading?.children) node.loading.children.forEach(walk);
    if (node.error?.children) node.error.children.forEach(walk);
  }
  nodes.forEach(walk);
  return result;
}

/**
 * Collect element tag names from template AST nodes recursively.
 *
 * When `excludeDeferBlocks` is true, the deferred body of any DeferredBlock is
 * skipped — its children are treated as deferred, not eager. The fallback
 * subtrees (`@placeholder`, `@loading`, `@error`) are still walked: Angular
 * treats them as *eager* dependencies because the placeholder must render in
 * the main bundle before the defer trigger fires. A component shared between
 * the defer body and a fallback block must stay in static imports, otherwise
 * the fallback render breaks.
 */
export function collectElementNames(
  nodes: any[],
  excludeDeferBlocks = false,
): Set<string> {
  const result = new Set<string>();
  function walk(node: any) {
    if (!node) return;
    if (excludeDeferBlocks && node.constructor?.name === 'DeferredBlock') {
      // Skip the deferred body but keep walking the fallback subtrees so
      // components referenced in `@placeholder` / `@loading` / `@error`
      // stay in the eager set.
      if (node.placeholder?.children) node.placeholder.children.forEach(walk);
      if (node.loading?.children) node.loading.children.forEach(walk);
      if (node.error?.children) node.error.children.forEach(walk);
      return;
    }
    if (node.constructor?.name === 'Element') result.add(node.name);
    if (Array.isArray(node.children)) node.children.forEach(walk);
    if (Array.isArray(node.branches)) node.branches.forEach(walk);
    if (Array.isArray(node.errorBlocks)) node.errorBlocks.forEach(walk);
    if (Array.isArray(node.groups)) node.groups.forEach(walk);
    if (Array.isArray(node.cases)) node.cases.forEach(walk);
    if (node.empty?.children) node.empty.children.forEach(walk);
    if (node.placeholder?.children) node.placeholder.children.forEach(walk);
    if (node.loading?.children) node.loading.children.forEach(walk);
    if (node.error?.children) node.error.children.forEach(walk);
  }
  nodes.forEach(walk);
  return result;
}

/** Information about how a class is imported. */
export interface ImportInfo {
  /** Module path from the import statement. */
  path: string;
  /** Whether the class was imported as a default import (`import X from`). */
  isDefault: boolean;
  /**
   * Original exported name on the source module's namespace. For
   * `import { HeavyWidget as Widget } from './heavy'`, the local
   * binding is `Widget` but the namespace exposes `HeavyWidget` —
   * `await import('./heavy')` returns `{ HeavyWidget }`, not
   * `{ Widget }`. Defer dependency emit must use the exported name,
   * not the local alias, or the lookup resolves to `undefined` at
   * runtime.
   */
  exportName: string;
  /** Local identifier bound by the import statement in this file. */
  localName: string;
}

/**
 * Build import info map: localName → { path, isDefault, exportName }
 * from source file imports. Tracks default vs named imports plus the
 * original exported name so the defer dependency generator can emit
 * `import('./p').then(m => m.default)` for default imports and
 * `import('./p').then(m => m.OriginalExportName)` for aliased named
 * imports.
 */
export function buildImportMap(
  program: any,
  typeOnlyImports?: ReadonlySet<string>,
): Map<string, ImportInfo> {
  const result = new Map<string, ImportInfo>();
  for (const stmt of program.body) {
    if (stmt.type !== 'ImportDeclaration' || stmt.importKind === 'type') {
      continue;
    }
    const path: string = stmt.source.value;
    for (const spec of stmt.specifiers) {
      if (
        spec.importKind === 'type' ||
        typeOnlyImports?.has(spec.local?.name)
      ) {
        continue;
      }
      if (spec.type === 'ImportDefaultSpecifier') {
        result.set(spec.local.name, {
          path,
          isDefault: true,
          exportName: 'default',
          localName: spec.local.name,
        });
      } else if (spec.type === 'ImportSpecifier') {
        // `import { Foo as Bar }` → imported is `Foo`, local is `Bar`.
        const exportName: string = spec.imported.name ?? spec.imported.value;
        const info: ImportInfo = {
          path,
          isDefault: false,
          exportName,
          localName: spec.local.name,
        };
        // Key the map by BOTH the local binding and the original export
        // name. The defer-dep lookup uses the className from the
        // registry — which is always the original class name from the
        // source file (`HeavyWidget`), not the consumer's local alias
        // (`Widget`). Without the export-name key, aliased imports
        // would silently produce no defer dependency at all.
        result.set(spec.local.name, info);
        if (exportName !== spec.local.name) {
          result.set(exportName, info);
        }
      }
    }
  }
  return result;
}

/**
 * Build defer block dependency map with dynamic import() expressions.
 *
 * For each defer block, identifies which imported components are only used
 * inside defer blocks (not in the eager template), and generates dynamic
 * import expressions for lazy loading.
 *
 * Returns:
 * - blocks: Map<DeferredBlock, Expression | null> for compileComponentFromMetadata
 * - deferredImports: Set<string> of class names that should be removed from static imports
 */
export function buildDeferDependencyMap(
  parsedTemplate: any,
  program: any,
  registry: ComponentRegistry | undefined,
  localSelectors: Map<string, string>,
  typeOnlyImports?: ReadonlySet<string>,
): {
  blocks: Map<any, any>;
  deferredImports: Set<string>;
  deferredByKey: Map<string, ImportInfo>;
} {
  const deferBlocks = collectDeferBlocks(parsedTemplate.nodes);
  if (deferBlocks.length === 0) {
    return {
      blocks: new Map(),
      deferredImports: new Set(),
      deferredByKey: new Map(),
    };
  }

  const deferElements = new Set<string>();
  for (const block of deferBlocks) {
    const elements = collectElementNames(block.children || []);
    for (const el of elements) deferElements.add(el);
  }
  // Eager elements = elements reachable without crossing into a DeferredBlock.
  // Pass `excludeDeferBlocks` so a defer block nested inside @switch / @if /
  // @for is not unfolded into the eager set. Without this, a component used
  // only inside such a nested defer would be misclassified as eager and lose
  // its lazy-load dependency function.
  const eagerElements = collectElementNames(parsedTemplate.nodes, true);

  // Build className → importPath map
  const importMap = buildImportMap(program, typeOnlyImports);

  // Build selector → className map from registry + local selectors.
  // Prefer keys actually imported in this file so alias keys (e.g. `ɵHeavy`)
  // do not shadow the local binding used in `declarations` (and vice versa).
  const selectorToClass = new Map<string, string>();
  if (registry) {
    for (const [className, entry] of registry) {
      if (!entry.selector) continue;
      if (!selectorToClass.has(entry.selector) || importMap.has(className)) {
        selectorToClass.set(entry.selector, className);
      }
    }
  }
  for (const [className, selector] of localSelectors) {
    selectorToClass.set(selector, className);
  }

  // Find defer-only component class names
  const deferredImports = new Set<string>();
  const deferredByKey = new Map<string, ImportInfo>();
  const deferOnlyElements = new Set<string>();
  for (const el of deferElements) {
    if (!eagerElements.has(el)) deferOnlyElements.add(el);
  }

  for (const el of deferOnlyElements) {
    const className = selectorToClass.get(el);
    const info = className ? importMap.get(className) : undefined;
    if (className && info) {
      deferredImports.add(className);
      deferredImports.add(info.localName);
      const entry = registry?.get(className);
      if (entry) {
        deferredByKey.set(`${entry.fileName}\0${entry.className}`, info);
      }
    }
  }

  // Build the blocks map with dependency functions
  const blocks = new Map<any, any>();
  for (const block of deferBlocks) {
    const blockElements = collectElementNames(block.children || []);
    const blockDeps: any[] = [];
    // Within a single block, dedupe by `${path}#${symbolName}` so two
    // refs to the same component don't generate two import expressions.
    const seenInBlock = new Set<string>();

    for (const el of blockElements) {
      const className = selectorToClass.get(el);
      if (!className || !deferredImports.has(className)) continue;
      const info = importMap.get(className)!;
      // Use the original exported name (tracked by buildImportMap) so
      // aliased imports like `import { HeavyWidget as Widget }` resolve
      // to `m.HeavyWidget` instead of `m.Widget` (which would be
      // `undefined` on the module namespace).
      const symbolName = info.exportName;
      const key = `${info.path}#${symbolName}`;
      if (seenInBlock.has(key)) continue;
      seenInBlock.add(key);
      // import('./path').then(m => m.ClassName) — or `m.default` for
      // default imports. Without the `.then(...)` resolver Angular's
      // runtime gets a module namespace and can't find the class.
      // `FnParam` and the `variable()` helper aren't on the top-level
      // namespace; they live in the `outputAst` sub-namespace.
      const ast: any = (o as any).outputAst;
      const mVar = ast.variable('m');
      const innerFn = ast.arrowFn(
        [new ast.FnParam('m', ast.DYNAMIC_TYPE)],
        new o.ReadPropExpr(mVar, symbolName),
      );
      const importExpr = new o.InvokeFunctionExpr(
        new o.ReadPropExpr(
          new o.DynamicImportExpr(new o.LiteralExpr(info.path)),
          'then',
        ),
        [innerFn],
      );
      // Angular's dependency resolver returns the import promises themselves.
      // A function in the array would be taken for an already-loaded class.
      blockDeps.push(importExpr);
    }

    if (blockDeps.length > 0) {
      // () => [import('./a').then(m => m.A), import('./b').then(m => m.default)]
      blocks.set(
        block,
        new o.ArrowFunctionExpr([], new o.LiteralArrayExpr(blockDeps)),
      );
    } else {
      blocks.set(block, null);
    }
  }

  return { blocks, deferredImports, deferredByKey };
}
