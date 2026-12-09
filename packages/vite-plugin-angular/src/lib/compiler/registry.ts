import type { parseSync } from 'oxc-parser';
import { parseOxc } from './utils.js';
import { COMPILABLE_DECORATORS } from './constants.js';

export interface RegistryInput {
  classPropertyName: string;
  bindingPropertyName: string;
  isSignal: boolean;
  required: boolean;
  /**
   * `true` when the input declares a `transform` function. The actual
   * transform expression isn't usable cross-file, but downstream tools
   * (template type checking, codegen widening) need to know whether
   * one exists so they can broaden the accepted binding type.
   */
  hasTransform?: boolean;
}

export interface RegistryEntry {
  /** CSS selector for components/directives, pipe name for pipes, class name for NgModules */
  selector: string;
  /** What kind of Angular declaration this is */
  kind: 'component' | 'directive' | 'pipe' | 'ngmodule' | 'tuple';
  /** The pipe name (only for pipes) */
  pipeName?: string;
  /** Exported class names (only for NgModules) */
  exports?: string[];
  /** Declared class names (only for NgModules) — used to wire non-standalone
   * component scope from the declaring module. */
  declarations?: string[];
  /** Imported module/class names (only for NgModules) — expanded transitively
   * to compute the directive/pipe scope of declared components. */
  imports?: string[];
  /**
   * Member class names (only for `tuple` kind) — produced by top-level
   * `export const X = [A, B, C] as const` style barrels common in
   * helm/spartan-style libraries. The compiler expands these into the
   * underlying directives when they appear in another component's
   * `imports` array, mirroring how Angular's official compiler resolves
   * static `imports` references at compile time.
   */
  members?: string[];
  /** The source file this declaration was found in */
  fileName: string;
  /** The class name */
  className: string;
  /** Input bindings (from signal APIs and @Input decorators) */
  inputs?: Record<string, RegistryInput>;
  /** Output bindings (from signal APIs and @Output decorators) */
  outputs?: Record<string, string>;
  /** The package this declaration was scanned from (e.g. "@angular/cdk") */
  sourcePackage?: string;
  /** Whether this declaration is the file's default export */
  isDefaultExport?: boolean;
  /** Public export name when exported under an alias (e.g. `export { Foo as ɵFoo }`) */
  exportName?: string;
}

/** Maps class name → registry entry */
export type ComponentRegistry = Map<string, RegistryEntry>;

const DECORATOR_RE = new RegExp(`@(${[...COMPILABLE_DECORATORS].join('|')})`);

/**
 * Lightweight scan of a TypeScript file to extract Angular decorator metadata
 * without performing full compilation. Uses OXC's native Rust parser for speed.
 */
export function scanFile(
  code: string,
  fileName: string,
  program?: ReturnType<typeof parseSync>['program'],
): RegistryEntry[] {
  const entries: RegistryEntry[] = [];

  // Fast regex pre-filter — skip files with neither Angular decorators
  // nor a top-level `const X = [...]` that might be a directive tuple
  // barrel re-export.
  if (!DECORATOR_RE.test(code) && !/\bconst\s+\w+\s*=\s*\[/.test(code)) {
    return entries;
  }

  program ??= parseOxc(fileName, code).program;

  // First pass: collect tuple barrels — top-level `const X = [A, B, C]`
  // (with or without `export`/`as const`) where every element is a bare
  // class identifier. These are how spartan-style libraries expose a
  // group of directives behind a single import (e.g. `HlmSelectImports`).
  // Without registering them, the fast-compile path treats the bare
  // identifier as an unknown directive and Angular's runtime never
  // matches the underlying classes.
  // The same arrays, flattened, so NgModule metadata can be resolved to
  // class names: the array itself may not be exported.
  const localArrays = new Map<string, string[]>();
  for (const node of program.body) {
    const varDecl =
      node.type === 'ExportNamedDeclaration' &&
      (node as any).declaration?.type === 'VariableDeclaration'
        ? (node as any).declaration
        : node.type === 'VariableDeclaration'
          ? node
          : null;
    if (!varDecl || varDecl.kind !== 'const') continue;
    for (const declarator of varDecl.declarations || []) {
      if (declarator.id?.type !== 'Identifier') continue;
      // Unwrap `arr as const` → ArrayExpression
      let init = declarator.init;
      if (init?.type === 'TSAsExpression') init = init.expression;
      if (init?.type !== 'ArrayExpression') continue;
      const members: string[] = [];
      let allClassRefs = true;
      for (const el of init.elements || []) {
        if (el?.type === 'Identifier') {
          members.push(el.name);
        } else if (
          el?.type === 'SpreadElement' &&
          el.argument?.type === 'Identifier'
        ) {
          members.push(el.argument.name);
        } else {
          allClassRefs = false;
          break;
        }
      }
      if (!allClassRefs || members.length === 0) continue;
      const tupleName: string = declarator.id.name;
      localArrays.set(
        tupleName,
        members.flatMap((m) => localArrays.get(m) ?? [m]),
      );
      entries.push({
        selector: tupleName,
        kind: 'tuple',
        members,
        fileName,
        className: tupleName,
      });
    }
  }

  // Collect separate `export default Foo`, `export { Foo as default }`,
  // `export { Foo }`, and `export { Foo as Bar }` bindings so classes
  // declared earlier record default and aliased export names.
  let defaultExportedName: string | undefined;
  const directNamedExports = new Set<string>();
  const localExportAliases = new Map<string, string>();
  for (const node of program.body) {
    if (
      node.type === 'ExportDefaultDeclaration' &&
      (node as any).declaration?.type === 'Identifier'
    ) {
      defaultExportedName = (node as any).declaration.name;
    } else if (
      node.type === 'ExportNamedDeclaration' &&
      !(node as any).source &&
      (node as any).exportKind !== 'type'
    ) {
      for (const spec of (node as any).specifiers || []) {
        if (spec.exportKind === 'type') continue;
        const exported =
          spec.exported?.type === 'Identifier'
            ? spec.exported.name
            : spec.exported?.value;
        const local =
          spec.local?.type === 'Identifier' ? spec.local.name : undefined;
        if (!local || typeof exported !== 'string') continue;
        if (exported === 'default') {
          defaultExportedName = local;
        } else if (exported === local) {
          directNamedExports.add(local);
        } else if (!localExportAliases.has(local)) {
          localExportAliases.set(local, exported);
        }
      }
    }
  }

  for (const node of program.body) {
    // Handle `class Foo {}`, `export class Foo {}`, and `export default class Foo {}`
    const decl =
      node.type === 'ExportNamedDeclaration' ||
      node.type === 'ExportDefaultDeclaration'
        ? (node as any).declaration
        : node;
    if (!decl || decl.type !== 'ClassDeclaration') continue;
    // Skip anonymous default exports (no name to register)
    if (!decl.id?.name) continue;

    const className: string = decl.id.name;
    const isDefaultExport =
      node.type === 'ExportDefaultDeclaration' ||
      className === defaultExportedName;
    const exportName =
      node.type !== 'ExportNamedDeclaration' &&
      !directNamedExports.has(className)
        ? localExportAliases.get(className)
        : undefined;
    const decorators: any[] = decl.decorators || [];

    for (const dec of decorators) {
      const expr = dec.expression;
      if (!expr || expr.type !== 'CallExpression') continue;

      const decoratorName: string = expr.callee?.name;
      if (!COMPILABLE_DECORATORS.has(decoratorName)) continue;

      const arg = expr.arguments?.[0];
      if (!arg || arg.type !== 'ObjectExpression') continue;

      let selector: string | undefined;
      let pipeName: string | undefined;
      let moduleExports: string[] | undefined;
      let moduleDeclarations: string[] | undefined;
      let moduleImports: string[] | undefined;

      // Class names from an NgModule metadata array: bare `Identifier`s, the
      // members of this file's arrays (nested or spread), cross-file tuple
      // identifiers (expanded at compile time), and the module out of
      // `Module.forRoot(...)`/`forChild(...)` ModuleWithProviders.
      const classNamesFrom = (val: any): string[] =>
        (val?.elements ?? [])
          .flatMap((e: any) => {
            if (e?.type === 'Identifier') {
              return localArrays.get(e.name) ?? e.name;
            }
            if (
              e?.type === 'SpreadElement' &&
              e.argument?.type === 'Identifier'
            ) {
              return localArrays.get(e.argument.name) ?? e.argument.name;
            }
            if (
              e?.type === 'CallExpression' &&
              // OXC emits `StaticMemberExpression`; the ESTree shape some
              // versions produce uses `MemberExpression`. Accept both (matches
              // the other member-expression checks in this file).
              (e.callee?.type === 'StaticMemberExpression' ||
                e.callee?.type === 'MemberExpression') &&
              e.callee.object?.type === 'Identifier'
            ) {
              return e.callee.object.name;
            }
            return undefined;
          })
          .filter((n: unknown): n is string => typeof n === 'string');

      for (const prop of arg.properties) {
        if (prop.type !== 'Property') continue;
        const key: string = prop.key?.name || prop.key?.value;
        const val = prop.value;

        if (
          key === 'selector' &&
          val?.type === 'Literal' &&
          typeof val.value === 'string'
        ) {
          selector = val.value;
        }
        if (
          key === 'name' &&
          val?.type === 'Literal' &&
          typeof val.value === 'string' &&
          decoratorName === 'Pipe'
        ) {
          pipeName = val.value;
        }
        if (decoratorName === 'NgModule') {
          const resolved =
            val?.type === 'ArrayExpression'
              ? classNamesFrom(val)
              : val?.type === 'Identifier'
                ? (localArrays.get(val.name) ?? [val.name])
                : undefined;
          if (resolved) {
            if (key === 'exports') moduleExports = resolved;
            else if (key === 'declarations') moduleDeclarations = resolved;
            else if (key === 'imports') moduleImports = resolved;
          }
        }
      }

      if (decoratorName === 'NgModule') {
        entries.push({
          selector: className,
          kind: 'ngmodule',
          exports: moduleExports || [],
          declarations: moduleDeclarations || [],
          imports: moduleImports || [],
          fileName,
          className,
          ...(isDefaultExport ? { isDefaultExport: true } : {}),
          ...(exportName ? { exportName } : {}),
        });
      } else if (decoratorName === 'Pipe' && pipeName) {
        entries.push({
          selector: pipeName,
          kind: 'pipe',
          pipeName,
          fileName,
          className,
          ...(isDefaultExport ? { isDefaultExport: true } : {}),
          ...(exportName ? { exportName } : {}),
        });
      } else if (selector) {
        // Extract inputs/outputs from class members
        const inputs: Record<string, RegistryInput> = {};
        const outputs: Record<string, string> = {};
        const members: any[] = decl.body?.body || [];

        for (const member of members) {
          if (member.type !== 'PropertyDefinition' || !member.key?.name)
            continue;
          const name: string = member.key.name;
          const init = member.value;

          // Signal APIs: input(), input.required(), model(), output()
          if (init?.type === 'CallExpression') {
            const callee = init.callee;
            let calleeName = '';
            if (callee?.type === 'Identifier') {
              calleeName = callee.name;
            } else if (
              callee?.type === 'StaticMemberExpression' ||
              callee?.type === 'MemberExpression'
            ) {
              calleeName =
                (callee.object?.name || '') +
                '.' +
                (callee.property?.name || '');
            }

            // Extract `alias` from an options object at the given
            // argument index. Used for input/model (options at index 1,
            // or 0 for the `.required` variants) and for output (options
            // at index 0). Without this, host-directive mappings that
            // reference the public name (e.g. `inputs: ['aria-label']`,
            // `outputs: ['publicEvent']`) fail to resolve.
            const aliasFromArg = (argIndex: number): string | null => {
              const optionsArg = init.arguments?.[argIndex];
              if (optionsArg?.type !== 'ObjectExpression') return null;
              for (const prop of optionsArg.properties || []) {
                if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
                  continue;
                const k = prop.key?.name ?? prop.key?.value;
                if (k !== 'alias') continue;
                const v = prop.value;
                if (
                  v?.type === 'StringLiteral' ||
                  (v?.type === 'Literal' && typeof v.value === 'string')
                ) {
                  return v.value;
                }
              }
              return null;
            };
            // Detect a `transform: ...` entry in the input options object
            // so cross-file consumers know the binding type is widened.
            const hasTransformAtArg = (argIndex: number): boolean => {
              const optionsArg = init.arguments?.[argIndex];
              if (optionsArg?.type !== 'ObjectExpression') return false;
              for (const prop of optionsArg.properties || []) {
                if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
                  continue;
                const k = prop.key?.name ?? prop.key?.value;
                if (k === 'transform') return true;
              }
              return false;
            };
            const inputAliasIndex =
              calleeName === 'input.required' || calleeName === 'model.required'
                ? 0
                : 1;

            if (calleeName === 'input' || calleeName === 'input.required') {
              const alias = aliasFromArg(inputAliasIndex);
              const hasTransform = hasTransformAtArg(inputAliasIndex);
              inputs[name] = {
                classPropertyName: name,
                bindingPropertyName: alias ?? name,
                isSignal: true,
                required: calleeName === 'input.required',
                ...(hasTransform ? { hasTransform: true } : {}),
              };
            } else if (
              calleeName === 'model' ||
              calleeName === 'model.required'
            ) {
              const alias = aliasFromArg(inputAliasIndex);
              inputs[name] = {
                classPropertyName: name,
                bindingPropertyName: alias ?? name,
                isSignal: true,
                required: calleeName === 'model.required',
              };
              // outputs map is `{ classPropertyName: bindingName }` —
              // for a model, the class property is `name` and the
              // binding name is `${aliasOrName}Change`.
              outputs[name] = (alias ?? name) + 'Change';
            } else if (
              calleeName === 'output' ||
              calleeName === 'outputFromObservable'
            ) {
              // output() options at arg[0]; outputFromObservable(source,
              // opts?) options at arg[1].
              const alias = aliasFromArg(
                calleeName === 'outputFromObservable' ? 1 : 0,
              );
              outputs[name] = alias ?? name;
            }
          }

          // Decorator-based: @Input(), @Output()
          const memberDecorators: any[] = member.decorators || [];
          for (const mdec of memberDecorators) {
            const mexpr = mdec.expression;
            if (!mexpr) continue;
            const mdecName =
              mexpr.type === 'CallExpression'
                ? mexpr.callee?.name
                : mexpr.type === 'Identifier'
                  ? mexpr.name
                  : undefined;
            if (mdecName === 'Input') {
              const alias =
                mexpr.arguments?.[0]?.type === 'Literal'
                  ? mexpr.arguments[0].value
                  : name;
              inputs[name] = {
                classPropertyName: name,
                bindingPropertyName: alias || name,
                isSignal: false,
                required: false,
              };
            } else if (mdecName === 'Output') {
              const alias =
                mexpr.arguments?.[0]?.type === 'Literal'
                  ? mexpr.arguments[0].value
                  : name;
              outputs[name] = alias || name;
            }
          }
        }

        entries.push({
          selector: selector.split(',')[0].trim(),
          kind: decoratorName === 'Component' ? 'component' : 'directive',
          fileName,
          className,
          ...(Object.keys(inputs).length > 0 ? { inputs } : {}),
          ...(Object.keys(outputs).length > 0 ? { outputs } : {}),
          ...(isDefaultExport ? { isDefaultExport: true } : {}),
          ...(exportName ? { exportName } : {}),
        });
      }
    }
  }

  return entries;
}

/**
 * Whether the file declares a `@Component({ standalone: false })`. Such a
 * component's template scope comes from the NgModule that declares it, which
 * can only be found by scanning the whole project.
 */
export function declaresNonStandaloneComponent(
  program: ReturnType<typeof parseSync>['program'],
): boolean {
  for (const node of program.body) {
    const decl =
      node.type === 'ExportNamedDeclaration' ||
      node.type === 'ExportDefaultDeclaration'
        ? (node as any).declaration
        : node;
    if (decl?.type !== 'ClassDeclaration') continue;
    for (const dec of decl.decorators || []) {
      const expr = dec.expression;
      if (expr?.type !== 'CallExpression') continue;
      if (expr.callee?.name !== 'Component') continue;
      const arg = expr.arguments?.[0];
      if (arg?.type !== 'ObjectExpression') continue;
      for (const prop of arg.properties) {
        if (
          prop.type === 'Property' &&
          (prop.key?.name || prop.key?.value) === 'standalone' &&
          prop.value?.type === 'Literal' &&
          prop.value.value === false
        ) {
          return true;
        }
      }
    }
  }
  return false;
}
