import * as o from '@angular/compiler';
import { unwrapConstructorParam, unwrapForwardRefOxc } from './utils.js';
import { FIELD_DECORATORS, SIGNAL_APIS } from './constants.js';

function getCallApi(call: any): { api: string; required: boolean } | null {
  const callee = call.callee;
  if (!callee) return null;

  if (callee.type === 'Identifier') {
    return { api: callee.name, required: false };
  }

  if (
    (callee.type === 'StaticMemberExpression' ||
      callee.type === 'MemberExpression') &&
    callee.object?.type === 'Identifier' &&
    callee.property?.name === 'required'
  ) {
    return { api: callee.object.name, required: true };
  }

  return null;
}

/**
 * Extract the string value from an OXC string literal or template literal node.
 *
 * If `consts` is provided, interpolated template literals (e.g.
 * `\`hello ${NAME}\``) are resolved when every `${...}` expression is a bare
 * `Identifier` whose name is present in the map. This lets metadata fields
 * such as `template:` reference module-level string constants via JS
 * template-literal interpolation:
 *
 *   const tw = `text-zinc-700 hover:text-zinc-900`;
 *   @Component({ template: `<a class="${tw}">x</a>` })
 *
 * Returns `null` if the node is not statically resolvable.
 */
function stringValue(node: any, consts?: Map<string, string>): string | null {
  // Type-only wrappers such as `'x' as const` and parentheses don't change the value.
  while (
    node?.type === 'TSAsExpression' ||
    node?.type === 'TSSatisfiesExpression' ||
    node?.type === 'ParenthesizedExpression'
  )
    node = node.expression;
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'BinaryExpression' && node.operator === '+') {
    const operand = (n: any) =>
      n?.type === 'Identifier'
        ? (consts?.get(n.name) ?? null)
        : stringValue(n, consts);
    const left = operand(node.left);
    const right = left === null ? null : operand(node.right);
    return right === null ? null : left + right;
  }
  if (node?.type === 'Literal' && typeof node.value === 'string')
    return node.value;
  if (node?.type === 'TemplateLiteral') {
    const quasis = node.quasis ?? [];
    const expressions = node.expressions ?? [];
    if (expressions.length === 0) {
      return quasis[0]?.value?.cooked ?? null;
    }
    if (!consts) return null;
    let result = '';
    for (let i = 0; i < quasis.length; i++) {
      const cooked = quasis[i]?.value?.cooked;
      if (cooked == null) return null;
      result += cooked;
      if (i < expressions.length) {
        const expr = expressions[i];
        if (expr?.type !== 'Identifier') return null;
        const resolved = consts.get(expr.name);
        if (resolved == null) return null;
        result += resolved;
      }
    }
    return result;
  }
  return null;
}

/** Check if an OXC node is a string-like literal. */
function isStringLike(node: any, consts?: Map<string, string>): boolean {
  return stringValue(node, consts) !== null;
}

/**
 * Walk the top-level statements of an OXC program and collect a map of
 * statically-resolvable string-valued `const NAME = ...` declarations.
 *
 * Used so decorator metadata fields like `template:` can reference
 * module-level Tailwind class chains (or any other string constants) via
 * JS template-literal interpolation. Resolution is iterative: a const may
 * reference earlier-resolved consts via `${other}` interpolation.
 *
 * Only `const` declarations are considered. Non-string initializers,
 * function calls, member access, and any expression that cannot be reduced
 * to a string at parse time are ignored.
 */
export function collectStringConstants(oxcProgram: any): Map<string, string> {
  const rawDecls = new Map<string, any>();
  for (const stmt of oxcProgram?.body || []) {
    const decl =
      stmt.type === 'ExportNamedDeclaration' ? stmt.declaration : stmt;
    if (!decl || decl.type !== 'VariableDeclaration' || decl.kind !== 'const')
      continue;
    for (const d of decl.declarations || []) {
      if (d.id?.type === 'Identifier' && d.init) {
        rawDecls.set(d.id.name, d.init);
      }
    }
  }

  const resolved = new Map<string, string>();
  // Iterative fixpoint: each pass resolves consts whose dependencies are
  // already known. Bounded by the number of declarations to prevent cycles.
  for (let pass = 0; pass < rawDecls.size + 1; pass++) {
    let progress = false;
    for (const [name, init] of rawDecls) {
      if (resolved.has(name)) continue;
      const value = stringValue(init, resolved);
      if (value !== null) {
        resolved.set(name, value);
        progress = true;
      }
    }
    if (!progress) break;
  }
  return resolved;
}

/** Get the property key name from an OXC object property. */
function propKeyName(prop: any): string | null {
  if (!prop.key) return null;
  return prop.key.name ?? prop.key.value ?? null;
}

/** Resolve a host key or value to a string literal or same-file string const. */
function hostString(node: any, consts?: Map<string, string>): string | null {
  if (node?.type === 'Identifier') return consts?.get(node.name) ?? null;
  return stringValue(node, consts);
}

/**
 * Extract decorator metadata from an OXC decorator AST node.
 * Parses @Component, @Directive, @Pipe, @Injectable, @Service, @NgModule arguments.
 *
 * `stringConsts`, when provided, lets string-typed metadata fields
 * (`template`, `selector`, `templateUrl`, `styles`, `styleUrl`, `styleUrls`,
 * `name`, `exportAs`, `providedIn`) resolve module-level string constants
 * referenced via template-literal interpolation, e.g.
 * `template: \`<div class="${tw}">x</div>\``.
 */
export function extractMetadata(
  dec: any | undefined,
  sourceCode: string,
  stringConsts?: Map<string, string>,
): any {
  if (!dec) return null;
  const call = dec.expression;
  if (!call || call.type !== 'CallExpression') return null;
  const arg = call.arguments?.[0];
  const meta: any = {
    hostRaw: {},
    inputs: {},
    outputs: {},
    standalone: true,
    imports: [],
    providers: null,
    viewProviders: null,
    animations: null,
    changeDetection: null,
    encapsulation: null,
    preserveWhitespaces: false,
    exportAs: null,
    selector: undefined,
    styles: [],
    templateUrl: null,
    styleUrls: [],
  };
  if (!arg || arg.type !== 'ObjectExpression') return meta;

  for (const p of arg.properties || []) {
    if (p.type !== 'ObjectProperty' && p.type !== 'Property') continue;
    const key = propKeyName(p);
    if (!key) continue;
    const valNode = p.value;
    const valText = sourceCode.slice(valNode.start, valNode.end);

    switch (key) {
      case 'host':
        if (valNode.type === 'ObjectExpression') {
          for (const hp of valNode.properties || []) {
            const hKey = hp.computed
              ? hostString(hp.key, stringConsts)
              : propKeyName(hp);
            const hVal = hostString(hp.value, stringConsts);
            // Spreads, imported constants, and other expressions cannot be
            // evaluated without a ts.Program; fail instead of emitting the
            // identifier name as the binding.
            if (hKey === null || hVal === null) {
              throw new Error(
                `[fast-compile] Cannot statically resolve host binding \`${sourceCode.slice(hp.start, hp.end)}\`. ` +
                  'Only string literals and string constants declared in the same file are supported; ' +
                  'use a string literal or @HostBinding/@HostListener instead.',
              );
            }
            meta.hostRaw[String(hKey).replace(/^['"`]|['"`]$/g, '')] = hVal;
          }
        }
        break;
      case 'changeDetection':
        meta.changeDetection = valText.includes('OnPush') ? 0 : 1;
        break;
      case 'encapsulation':
        meta.encapsulation = valText.includes('None')
          ? 2
          : valText.includes('ShadowDom')
            ? 3
            : 0;
        break;
      case 'preserveWhitespaces':
        meta.preserveWhitespaces = valText === 'true';
        break;
      case 'pure':
      case 'standalone':
        meta[key] = valText !== 'false';
        break;
      case 'template':
      case 'selector':
      case 'name':
      case 'exportAs':
      case 'templateUrl':
      case 'providedIn': {
        const sv = stringValue(valNode, stringConsts);
        if (sv !== null) {
          meta[key] = sv;
        } else if (valNode.type === 'TemplateLiteral') {
          // Template literal with `${...}` interpolations that couldn't
          // all be resolved at parse time (e.g. they reference imports
          // or non-string values). The previous fallback stripped every
          // quote character from the source, which silently corrupted
          // templates such as `<a class="${cls} foo">…</a>` into
          // `<a class=${cls} foo>…</a>` — making Angular's HTML parser
          // fail with confusing errors like `Opening tag "a" not
          // terminated`. Instead, walk the quasis and substitute each
          // unresolved interpolation with the empty string so the
          // surrounding HTML (including quoted attributes) is preserved.
          const quasis = valNode.quasis ?? [];
          const expressions = valNode.expressions ?? [];
          let result = '';
          for (let i = 0; i < quasis.length; i++) {
            result += quasis[i]?.value?.cooked ?? '';
            if (i < expressions.length) {
              const expr = expressions[i];
              if (expr?.type === 'Identifier') {
                const resolved = stringConsts?.get(expr.name);
                if (resolved != null) {
                  result += resolved;
                  continue;
                }
              }
              // Unresolvable — substitute empty string. This keeps the
              // surrounding HTML well-formed even if the resulting class
              // list is incomplete.
            }
          }
          meta[key] = result;
        } else {
          // Non-string, non-template-literal expression. Strip only the
          // outermost JS string delimiters, not every embedded quote.
          meta[key] = valText.replace(/^['"`]|['"`]$/g, '');
        }
        if (key === 'exportAs') meta.exportAs = [meta.exportAs];
        break;
      }
      case 'styleUrl': {
        const sv = stringValue(valNode, stringConsts);
        meta.styleUrls = [sv !== null ? sv : valText.replace(/['"`]/g, '')];
        break;
      }
      case 'styleUrls':
        if (valNode.type === 'ArrayExpression') {
          meta.styleUrls = (valNode.elements || []).map((e: any) => {
            const sv = stringValue(e, stringConsts);
            return sv !== null
              ? sv
              : sourceCode.slice(e.start, e.end).replace(/['"`]/g, '');
          });
        }
        break;
      case 'styles':
        if (valNode.type === 'ArrayExpression') {
          meta.styles = (valNode.elements || []).map((e: any) => {
            const sv = stringValue(e, stringConsts);
            return sv !== null
              ? sv
              : sourceCode.slice(e.start, e.end).replace(/['"`]/g, '');
          });
        } else {
          const sv = stringValue(valNode, stringConsts);
          if (sv !== null) meta.styles = [sv];
        }
        break;
      case 'imports':
      case 'animations':
      case 'rawImports':
      case 'declarations':
      case 'exports':
      case 'bootstrap':
        if (valNode.type === 'ArrayExpression') {
          meta[key] = (valNode.elements || []).map(
            (e: any) => new o.WrappedNodeExpr(unwrapForwardRefOxc(e)),
          );
        }
        break;
      case 'providers':
      case 'viewProviders':
        if (valNode.type === 'ArrayExpression') {
          meta[key] = (valNode.elements || []).map(
            (e: any) => new o.WrappedNodeExpr(unwrapForwardRefOxc(e)),
          );
        } else {
          // `providers: safeProviders` / `viewProviders: SHARED_PROVIDERS`
          // — a reference to a module-level const (or any non-literal
          // expression such as a spread or function call) rather than an
          // inline array literal. ngtsc's partial evaluator expands the
          // identifier to its array; fastCompile does no static evaluation,
          // so it cannot. But Angular emits injector/host `providers` as a
          // single Expression and flattens nested arrays at runtime, so the
          // reference can be passed through by value. Storing it as a bare
          // `o.Expression` (not an array) signals the emission sites to emit
          // it directly instead of wrapping it in a `LiteralArrayExpr`.
          // Without this, the whole `providers` list is silently dropped and
          // every token it provides fails at runtime with NG0201.
          meta[key] = new o.WrappedNodeExpr(valNode);
        }
        break;
      // @Injectable provider configuration. Pass these through to
      // compileInjectable so the emitted `ɵprov` reflects the user's
      // intent. `useClass`/`useExisting`/`useValue` are
      // `MaybeForwardRefExpression` (`{ expression, forwardRef }`);
      // `useFactory` is a bare `Expression`.
      case 'useClass':
      case 'useExisting':
      case 'useValue': {
        const unwrapped = unwrapForwardRefOxc(valNode);
        const isForwardRef =
          valNode.type === 'CallExpression' && unwrapped !== valNode;
        meta[key] = {
          expression: new o.WrappedNodeExpr(unwrapped),
          forwardRef: isForwardRef ? 2 : 0,
        };
        break;
      }
      case 'useFactory':
        meta[key] = new o.WrappedNodeExpr(valNode);
        break;
      // `@Injectable({ deps: [...] })` — the dependency list for `useFactory`
      // / `useClass`. Each entry is either a bare token or a flag array such
      // as `[new Optional(), new SkipSelf(), Token]`. Without parsing this the
      // emitted factory ignores the deps and calls the factory/ctor with no
      // arguments.
      case 'deps':
        if (valNode.type === 'ArrayExpression') {
          meta.deps = extractInjectableDeps(valNode, sourceCode);
        }
        break;
      // `@Service` configuration. `autoProvided` defaults to `true`, so only
      // an explicit `false` is meaningful; `factory` is a bare expression
      // forwarded to compileService.
      case 'autoProvided':
        meta.autoProvided = valText === 'true';
        break;
      case 'factory':
        meta.factory = new o.WrappedNodeExpr(valNode);
        break;
      case 'hostDirectives':
        if (valNode.type === 'ArrayExpression') {
          meta.hostDirectives = (valNode.elements || [])
            .map((el: any) => {
              // Bare identifier: hostDirectives: [MatTooltip]
              if (el.type === 'Identifier' || el.type === 'CallExpression') {
                const unwrapped = unwrapForwardRefOxc(el);
                const ref = {
                  value: new o.WrappedNodeExpr(unwrapped),
                  type: new o.WrappedNodeExpr(unwrapped),
                };
                return {
                  directive: ref,
                  isForwardReference: el.type === 'CallExpression',
                  inputs: null,
                  outputs: null,
                };
              }
              // Object form: { directive: MatTooltip, inputs: [...], outputs: [...] }
              if (el.type === 'ObjectExpression') {
                let directiveNode: any = null;
                let isForwardRef = false;
                let inputs: Record<string, string> | null = null;
                let outputs: Record<string, string> | null = null;
                for (const prop of el.properties || []) {
                  if (
                    prop.type !== 'ObjectProperty' &&
                    prop.type !== 'Property'
                  )
                    continue;
                  const pName = propKeyName(prop);
                  if (pName === 'directive') {
                    directiveNode = unwrapForwardRefOxc(prop.value);
                    isForwardRef =
                      prop.value?.type === 'CallExpression' &&
                      sourceCode
                        .slice(prop.value.start, prop.value.end)
                        .includes('forwardRef');
                  } else if (
                    pName === 'inputs' &&
                    prop.value?.type === 'ArrayExpression'
                  ) {
                    inputs = {};
                    for (const e of prop.value.elements || []) {
                      const sv = stringValue(e);
                      if (sv !== null) {
                        const [source, alias = source] = sv
                          .split(':')
                          .map((part: string) => part.trim());
                        if (source) inputs[source] = alias;
                      }
                    }
                  } else if (
                    pName === 'outputs' &&
                    prop.value?.type === 'ArrayExpression'
                  ) {
                    outputs = {};
                    for (const e of prop.value.elements || []) {
                      const sv = stringValue(e);
                      if (sv !== null) {
                        const [source, alias = source] = sv
                          .split(':')
                          .map((part: string) => part.trim());
                        if (source) outputs[source] = alias;
                      }
                    }
                  }
                }
                if (directiveNode) {
                  const ref = {
                    value: new o.WrappedNodeExpr(directiveNode),
                    type: new o.WrappedNodeExpr(directiveNode),
                  };
                  return {
                    directive: ref,
                    isForwardReference: isForwardRef,
                    inputs,
                    outputs,
                  };
                }
              }
              return null;
            })
            .filter(Boolean);
        }
        break;
      default:
        meta[key] = valText.replace(/['"`]/g, '');
    }
  }
  return meta;
}

/**
 * Detect signal-based APIs on class members: input(), model(), output(),
 * viewChild(), contentChild(), viewChildren(), contentChildren().
 */
export function detectSignals(classNode: any, sourceCode: string) {
  const inputs: any = {},
    outputs: any = {},
    viewQueries: any[] = [],
    contentQueries: any[] = [];

  const members: any[] = classNode.body?.body || [];

  for (const m of members) {
    if (
      m.type !== 'PropertyDefinition' ||
      !m.key?.name ||
      !m.value ||
      m.value.type !== 'CallExpression'
    )
      continue;

    const name: string = m.key.name;
    const signalCall = getCallApi(m.value);
    if (!signalCall) continue;

    const { api, required } = signalCall;
    if (!SIGNAL_APIS.has(api)) continue;

    // Skip signal synthesis when an explicit Angular decorator already
    // covers the same field. Mirrors Angular's transform behavior
    // (input_function.ts:42-48 et al.) and the JIT fix in
    // jit-metadata.ts. Without this, the downstream merge in compile.ts
    // overwrites decorator-derived metadata or, worse, concats duplicate
    // query entries that fire twice.
    const explicit = new Set<string>();
    for (const dec of m.decorators || []) {
      const decName: string | undefined = dec.expression?.callee?.name;
      if (decName && FIELD_DECORATORS.has(decName)) explicit.add(decName);
    }
    const hasInput = explicit.has('Input');
    const hasOutput = explicit.has('Output');
    const hasQuery =
      explicit.has('ViewChild') ||
      explicit.has('ViewChildren') ||
      explicit.has('ContentChild') ||
      explicit.has('ContentChildren');
    if (api === 'input' && hasInput) continue;
    if (api === 'model' && (hasInput || hasOutput)) continue;
    if ((api === 'output' || api === 'outputFromObservable') && hasOutput) {
      continue;
    }
    if (
      (api === 'viewChild' ||
        api === 'viewChildren' ||
        api === 'contentChild' ||
        api === 'contentChildren') &&
      hasQuery
    ) {
      continue;
    }

    const args: any[] = m.value.arguments || [];

    // 1. SIGNAL INPUTS (Standard & Required)
    if (api === 'input') {
      let alias: string | null = null;
      const optionsArg = required ? args[0] : args[1];
      if (optionsArg?.type === 'ObjectExpression') {
        for (const prop of optionsArg.properties || []) {
          if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
            continue;
          if (propKeyName(prop) === 'alias') {
            const sv = stringValue(prop.value);
            if (sv !== null) alias = sv;
          }
        }
      }
      inputs[name] = {
        classPropertyName: name,
        // The binding (public) name is the alias if provided, otherwise
        // the class property name. Without honoring `alias`, host
        // directives that map by public name (e.g.
        // `inputs: ['aria-label']` against `ariaLabel = input(null, {
        // alias: 'aria-label' })`) fail at runtime with NG0311.
        bindingPropertyName: alias ?? name,
        isSignal: true,
        required,
        // Always null for signal inputs. The input() factory already
        // applies the user's transform internally; forwarding it to the
        // directive metadata would make Angular's emitter set the
        // HasDecoratorInputTransform flag, causing the transform to run
        // again via the runtime input setter. Mirrors upstream
        // input_function.ts:74.
        transform: null,
      };
    }

    // 2. MODEL SIGNALS (Writable Inputs)
    else if (api === 'model') {
      // model() supports the same options object as input(); honor `alias`
      // for the same reason (host-directive mappings use the public name).
      let alias: string | null = null;
      const optionsArg = required ? args[0] : args[1];
      if (optionsArg?.type === 'ObjectExpression') {
        for (const prop of optionsArg.properties || []) {
          if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
            continue;
          if (propKeyName(prop) === 'alias') {
            const sv = stringValue(prop.value);
            if (sv !== null) alias = sv;
          }
        }
      }
      inputs[name] = {
        classPropertyName: name,
        bindingPropertyName: alias ?? name,
        isSignal: true,
        // Propagate `.required` so the runtime enforces the unbound-required
        // check. Without this, `model.required(...)` accepts an unbound parent
        // and the model signal stays at its undefined initial value silently.
        required,
      };
      // The compiled `outputs` field is `{ classPropertyName: bindingName }`.
      // Angular inverts this at runtime via
      // `parseAndConvertOutputsForDefinition`, producing the lookup map
      // `{ bindingName: classPropertyName }` used by `listenToOutput`.
      // For a `model()` signal, the class property is `name` and the
      // binding event is `${aliasOrName}Change`, and the model signal
      // itself is the subscribable, so `instance[name]` is what
      // `listenToOutput` needs to resolve.
      outputs[name] = (alias ?? name) + 'Change';
    }

    // 3. SIGNAL QUERIES (viewChild, contentChild)
    else if (
      api === 'viewChild' ||
      api === 'viewChildren' ||
      api === 'contentChild' ||
      api === 'contentChildren'
    ) {
      const isViewQuery = api === 'viewChild' || api === 'viewChildren';
      const isChildrenQuery =
        api === 'viewChildren' || api === 'contentChildren';

      const firstArg = args[0];
      const sv = stringValue(firstArg);

      // Parse the optional second-arg options object for `read` and
      // (content queries only) `descendants`. Without this, queries like
      // `viewChild('ref', { read: ElementRef })` and
      // `contentChildren(Foo, { descendants: false })` silently lose
      // their options at runtime.
      let read: any = null;
      // Defaults match Angular's signal-query API and the decorator
      // path (`isView || isFirst` in detectFieldDecorators):
      //   viewChild        → true   (view queries always traverse)
      //   viewChildren     → true
      //   contentChild     → true   (single-result content queries
      //                              traverse by default)
      //   contentChildren  → false  (multi-result content queries are
      //                              shallow unless explicitly opted in)
      let descendants = isViewQuery || !isChildrenQuery;
      const optArg = args[1];
      if (optArg?.type === 'ObjectExpression') {
        for (const prop of optArg.properties || []) {
          if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
            continue;
          const k = propKeyName(prop);
          if (k === 'read') {
            read = new o.WrappedNodeExpr(unwrapForwardRefOxc(prop.value));
          } else if (k === 'descendants') {
            const t = prop.value?.type;
            if (
              t === 'BooleanLiteral' ||
              (t === 'Literal' && typeof prop.value.value === 'boolean')
            ) {
              descendants = prop.value.value;
            }
          }
        }
      }

      const query = {
        propertyName: name,
        // Class predicates must be wrapped in an `R3QueryReference`
        // (`{ forwardRef, expression }`); Angular's `getQueryPredicate`
        // dispatches on `predicate.forwardRef` and reads
        // `predicate.expression`, so a bare `WrappedNodeExpr` is silently
        // dropped to `undefined` and emitted as `null`, leaving the query
        // with no target. `0 = ForwardRefHandling.None`.
        predicate:
          sv !== null
            ? [sv]
            : { forwardRef: 0, expression: new o.WrappedNodeExpr(firstArg) },
        first: !isChildrenQuery,
        descendants,
        read,
        static: false,
        emitFlags: 0,
        isSignal: true,
      };

      if (isViewQuery) viewQueries.push(query);
      else contentQueries.push(query);
    }

    // 4. STANDARD OUTPUTS (output() and outputFromObservable())
    else if (api === 'output' || api === 'outputFromObservable') {
      let alias = name;
      // outputFromObservable(observable, options) — options is args[1].
      // output(options) — options is args[0]. Mirrors upstream
      // output_function.ts:81.
      const optArg = api === 'outputFromObservable' ? args[1] : args[0];
      if (optArg?.type === 'ObjectExpression') {
        for (const prop of optArg.properties || []) {
          if (
            (prop.type === 'ObjectProperty' || prop.type === 'Property') &&
            propKeyName(prop) === 'alias'
          ) {
            const sv = stringValue(prop.value);
            if (sv !== null) alias = sv;
          }
        }
      }
      outputs[name] = alias;
    }
  }

  return { inputs, outputs, viewQueries, contentQueries };
}

/**
 * Detect decorator-based field metadata: @Input, @Output, @ViewChild,
 * @ContentChild, @ViewChildren, @ContentChildren, @HostBinding, @HostListener.
 */
export function detectFieldDecorators(classNode: any, sourceCode: string) {
  const inputs: any = {};
  const outputs: any = {};
  const viewQueries: any[] = [];
  const contentQueries: any[] = [];
  const hostProperties: Record<string, string> = {};
  const hostListeners: Record<string, string> = {};

  const members: any[] = classNode.body?.body || [];

  for (const member of members) {
    const decorators: any[] = member.decorators || [];
    if (decorators.length === 0) continue;

    const memberName: string = member.key?.name || '';

    for (const dec of decorators) {
      const expr = dec.expression;
      if (!expr || expr.type !== 'CallExpression') continue;
      const decName: string | undefined = expr.callee?.name;
      if (!decName) continue;
      const args: any[] = expr.arguments || [];

      switch (decName) {
        case 'Input': {
          let bindingName = memberName;
          let required = false;
          let transformFunction: any = null;

          if (args.length > 0) {
            const arg = args[0];
            const sv = stringValue(arg);
            if (sv !== null) {
              bindingName = sv;
            } else if (arg.type === 'ObjectExpression') {
              for (const prop of arg.properties || []) {
                if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
                  continue;
                const k = propKeyName(prop);
                if (k === 'alias') {
                  const asv = stringValue(prop.value);
                  if (asv !== null) bindingName = asv;
                }
                if (k === 'required')
                  required =
                    sourceCode.slice(prop.value.start, prop.value.end) ===
                    'true';
                if (k === 'transform')
                  transformFunction = new o.WrappedNodeExpr(prop.value);
              }
            }
          }

          inputs[memberName] = {
            classPropertyName: memberName,
            bindingPropertyName: bindingName,
            isSignal: false,
            required,
            transformFunction,
          };
          break;
        }

        case 'Output': {
          const sv = args.length > 0 ? stringValue(args[0]) : null;
          const alias = sv !== null ? sv : memberName;
          outputs[memberName] = alias;
          break;
        }

        case 'ViewChild':
        case 'ViewChildren':
        case 'ContentChild':
        case 'ContentChildren': {
          const isView = decName.startsWith('View');
          const isFirst = decName === 'ViewChild' || decName === 'ContentChild';

          // Default predicate when no argument is given is the member
          // name. Class predicates (the non-string case) must be wrapped
          // in an `R3QueryReference` (`{ forwardRef, expression }`) so
          // Angular's `getQueryPredicate` can dispatch on `forwardRef`
          // and read `.expression`. A bare `WrappedNodeExpr` is silently
          // dropped to undefined and emitted as `null`.
          let predicate: any = [memberName];
          if (args.length > 0) {
            const pred = args[0];
            const sv = stringValue(pred);
            if (sv !== null) {
              predicate = [sv];
            } else {
              predicate = {
                forwardRef: 0,
                expression: new o.WrappedNodeExpr(unwrapForwardRefOxc(pred)),
              };
            }
          }

          let read: any = null;
          let isStatic = false;
          let descendants = isView || isFirst;

          if (args.length > 1 && args[1]?.type === 'ObjectExpression') {
            for (const prop of args[1].properties || []) {
              if (prop.type !== 'ObjectProperty' && prop.type !== 'Property')
                continue;
              const k = propKeyName(prop);
              if (k === 'read') read = new o.WrappedNodeExpr(prop.value);
              if (k === 'static')
                isStatic =
                  sourceCode.slice(prop.value.start, prop.value.end) === 'true';
              if (k === 'descendants')
                descendants =
                  sourceCode.slice(prop.value.start, prop.value.end) === 'true';
            }
          }

          const query = {
            propertyName: memberName,
            predicate,
            first: isFirst,
            descendants,
            read,
            static: isStatic,
            emitFlags: 0,
            isSignal: false,
          };

          if (isView) viewQueries.push(query);
          else contentQueries.push(query);
          break;
        }

        case 'HostBinding': {
          const sv = args.length > 0 ? stringValue(args[0]) : null;
          const target = sv !== null ? sv : memberName;
          hostProperties[target] = memberName;
          break;
        }

        case 'HostListener': {
          const sv = args.length > 0 ? stringValue(args[0]) : null;
          if (sv !== null) {
            const event = sv;
            let handler = `${memberName}()`;
            if (args.length > 1 && args[1]?.type === 'ArrayExpression') {
              const handlerArgs = (args[1].elements || [])
                .map((e: any) => stringValue(e))
                .filter((v: string | null): v is string => v !== null)
                .join(', ');
              handler = `${memberName}(${handlerArgs})`;
            }
            hostListeners[event] = handler;
          }
          break;
        }
      }
    }
  }

  return {
    inputs,
    outputs,
    viewQueries,
    contentQueries,
    hostProperties,
    hostListeners,
  };
}

/**
 * Analyze constructor parameters for dependency injection.
 * Returns:
 * - R3DependencyMetadata[] for normal constructors
 * - null if class extends another without own constructor (use inherited factory)
 * - 'invalid' if any parameter has a type-only import token
 *
 * Accepts an OXC ClassDeclaration node and the original source string.
 */
/**
 * Parse an `@Injectable({ deps: [...] })` dependency list into
 * R3DependencyMetadata. Each element is either a bare token expression or a
 * flag array combining DI modifiers with the token, e.g.
 * `[new Optional(), new SkipSelf(), Token]` or `[new Inject(TOKEN)]`.
 */
function extractInjectableDeps(depsNode: any, sourceCode: string): any[] {
  const deps: any[] = [];
  for (const el of depsNode.elements || []) {
    if (!el) continue;
    let tokenNode: any = el;
    let optional = false,
      self = false,
      skipSelf = false,
      host = false;

    if (el.type === 'ArrayExpression') {
      // Flag array: zero or more `new <Modifier>()` instances plus the token.
      tokenNode = null;
      for (const item of el.elements || []) {
        if (!item) continue;
        if (item.type === 'NewExpression') {
          switch (item.callee?.name) {
            case 'Optional':
              optional = true;
              continue;
            case 'Self':
              self = true;
              continue;
            case 'SkipSelf':
              skipSelf = true;
              continue;
            case 'Host':
              host = true;
              continue;
            case 'Inject':
              tokenNode = item.arguments?.[0] ?? null;
              continue;
          }
        }
        // Bare token (identifier, member expression, `new InjectionToken()`…)
        tokenNode = item;
      }
    }

    // Unwrap `forwardRef(() => TOKEN)` to TOKEN so the emitted factory
    // references the token directly — matching `extractConstructorDeps` and
    // covering every form (`deps: [forwardRef(...)]`,
    // `[new Inject(forwardRef(...))]`, `[[new Optional(), forwardRef(...)]]`).
    const resolvedToken = tokenNode ? unwrapForwardRefOxc(tokenNode) : null;
    const tokenStr = resolvedToken
      ? sourceCode.slice(resolvedToken.start, resolvedToken.end)
      : null;
    deps.push({
      token: tokenStr
        ? new o.WrappedNodeExpr(tokenStr)
        : new o.LiteralExpr(null),
      attributeNameType: null,
      host,
      optional,
      self,
      skipSelf,
    });
  }
  return deps;
}

export function extractConstructorDeps(
  classNode: any,
  sourceCode: string,
  typeOnlyImports: Set<string>,
): any[] | 'invalid' | null {
  const heritage: any[] = classNode.superClass ? [classNode.superClass] : [];
  const hasSuper = heritage.length > 0;

  const members: any[] = classNode.body?.body || [];
  const ctors = members.filter(
    (m: any) => m.type === 'MethodDefinition' && m.kind === 'constructor',
  );
  // With overloaded constructors, only the implementation carries the real
  // parameter list and parameter decorators; the overload *signatures* have
  // `value.body === null`. Picking the first constructor would read an
  // overload signature and emit a factory missing the remaining deps.
  const ctor = ctors.find((m: any) => m.value?.body != null) ?? ctors[0];

  if (!ctor) {
    return hasSuper ? null : [];
  }

  const params: any[] = ctor.value?.params?.items || ctor.value?.params || [];
  const deps: any[] = [];
  let invalid = false;

  for (const param of params) {
    let token: string | null = null;
    // For `@Attribute(...)` the injected value is the attribute name itself,
    // not a type token. `attributeToken` holds that name expression (a string
    // literal for `@Attribute('name')`, or the raw expression for a computed
    // name like `@Attribute(dynamicAttrName())`); `attributeNameType` being
    // non-null flags the dep as an attribute injection so the factory emits
    // `ɵɵinjectAttribute(<name>)` instead of `ɵɵdirectiveInject(...)`.
    let attributeToken: any = null;
    let attributeNameType: any = null;
    let host = false,
      optional = false,
      self = false,
      skipSelf = false;

    // Process parameter decorators before type-annotation inference so
    // explicit tokens (@Inject/@Attribute) aren't rejected by union or
    // intersection parameter types (e.g., `@Inject(TOKEN) val: string | null = null`).
    const paramDecs: any[] = [
      ...(param.decorators || []),
      ...(param.type === 'TSParameterProperty' && param.parameter?.decorators
        ? param.parameter.decorators
        : []),
    ];
    let hasExplicitToken = false;
    for (const dec of paramDecs) {
      const expr = dec.expression;
      if (!expr || expr.type !== 'CallExpression') continue;
      const decName: string | undefined = expr.callee?.name;
      if (!decName) continue;
      const args: any[] = expr.arguments || [];

      switch (decName) {
        case 'Inject':
          if (args.length > 0) {
            hasExplicitToken = true;
            const sv = stringValue(args[0]);
            if (sv !== null) {
              token = sv;
            } else {
              // Unwrap `@Inject(forwardRef(() => TOKEN))` so the
              // emitted token references TOKEN directly. Without this
              // the raw `forwardRef(() => TOKEN)` source slice would
              // appear in the factory output, producing broken code
              // that calls forwardRef at definition time.
              const unwrapped = unwrapForwardRefOxc(args[0]);
              token = sourceCode.slice(unwrapped.start, unwrapped.end);
            }
          }
          break;
        case 'Optional':
          optional = true;
          break;
        case 'Self':
          self = true;
          break;
        case 'SkipSelf':
          skipSelf = true;
          break;
        case 'Host':
          host = true;
          break;
        case 'Attribute':
          if (args.length > 0) {
            hasExplicitToken = true;
            const sv = stringValue(args[0]);
            if (sv !== null) {
              attributeToken = new o.LiteralExpr(sv);
              attributeNameType = new o.LiteralExpr(sv);
            } else {
              // Computed attribute name, e.g. `@Attribute(dynamicAttrName())`.
              // ngtsc emits `ɵɵinjectAttribute(<expr>)`; pass the expression
              // through by value. `attributeNameType` only feeds the (unused)
              // `.d.ts` type, so a placeholder is sufficient to flag the dep.
              attributeToken = new o.WrappedNodeExpr(args[0]);
              attributeNameType = new o.LiteralExpr('unknown');
            }
            token = '';
          }
          break;
      }
    }

    // Handle TSParameterProperty and AssignmentPattern (e.g., constructor(private foo: Bar = null))
    const actualParam = unwrapConstructorParam(param);
    const typeAnn =
      actualParam?.typeAnnotation?.typeAnnotation ??
      param?.typeAnnotation?.typeAnnotation;

    // Extract type annotation as token when no explicit @Inject/@Attribute token was provided
    if (!hasExplicitToken && typeAnn) {
      if (typeAnn.type === 'TSTypeReference' && typeAnn.typeName) {
        token =
          typeAnn.typeName.name ??
          sourceCode.slice(typeAnn.typeName.start, typeAnn.typeName.end);
      } else if (typeAnn.type === 'TSUnionType') {
        // Filter out null/undefined/void arms — `T | null` and
        // `T | undefined` are common patterns that should resolve to T.
        // Anything else (multiple TypeReference arms, primitives, etc.)
        // is ambiguous and ngtsc rejects it. Mark as invalid so the
        // factory falls through to ɵɵinvalidFactory rather than
        // silently picking the first arm.
        const nonNullTypes = (typeAnn.types || []).filter((t: any) => {
          if (!t) return false;
          if (t.type === 'TSNullKeyword') return false;
          if (t.type === 'TSUndefinedKeyword') return false;
          if (t.type === 'TSVoidKeyword') return false;
          if (
            t.type === 'TSLiteralType' &&
            (t.literal?.type === 'NullLiteral' ||
              (t.literal?.type === 'Literal' && t.literal.value === null))
          ) {
            return false;
          }
          return true;
        });
        if (
          nonNullTypes.length === 1 &&
          nonNullTypes[0].type === 'TSTypeReference' &&
          nonNullTypes[0].typeName
        ) {
          const t = nonNullTypes[0];
          token =
            t.typeName.name ??
            sourceCode.slice(t.typeName.start, t.typeName.end);
        } else {
          // Ambiguous union — no suitable injection token.
          invalid = true;
          continue;
        }
      } else if (typeAnn.type === 'TSIntersectionType') {
        // Intersection types (`A & B`) have no single injection token.
        invalid = true;
        continue;
      }
    }

    if (!token && !attributeToken) {
      invalid = true;
      continue;
    }

    if (token && typeOnlyImports.has(token)) {
      invalid = true;
      continue;
    }

    deps.push({
      token:
        attributeToken ??
        (token ? new o.WrappedNodeExpr(token) : new o.LiteralExpr(null)),
      attributeNameType,
      host,
      optional,
      self,
      skipSelf,
    });
  }

  return invalid ? 'invalid' : deps;
}
