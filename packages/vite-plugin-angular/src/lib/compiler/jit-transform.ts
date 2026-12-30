import { parseOxc } from './utils.js';
import MagicString from 'magic-string';
import { detectTypeOnlyImportNames } from './type-elision.js';
import {
  buildCtorParameters,
  buildPropDecorators,
  findConstructor,
} from './jit-metadata.js';
import {
  collectClassRuntimeScopes,
  EMPTY_RUNTIME_SCOPE,
} from './runtime-scope.js';
import { ANGULAR_DECORATORS, FIELD_DECORATORS } from './constants.js';

export interface JitTransformResult {
  code: string;
  map: any;
}

/**
 * Recursively find all ClassDeclaration nodes in an OXC AST.
 * Handles top-level, exported, and nested classes (e.g. inside function scopes).
 */
function findAllClasses(node: any): any[] {
  const result: any[] = [];
  if (!node || typeof node !== 'object') return result;
  if (Array.isArray(node)) {
    for (const item of node) {
      result.push(...findAllClasses(item));
    }
    return result;
  }
  if (
    node.declare &&
    (node.type === 'ClassDeclaration' || node.type === 'TSModuleDeclaration')
  ) {
    return result;
  }
  if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') {
    result.push(node);
  }
  for (const key of Object.keys(node)) {
    if (
      key === 'type' ||
      key === 'start' ||
      key === 'end' ||
      key === 'range' ||
      key === 'loc'
    )
      continue;
    result.push(...findAllClasses(node[key]));
  }
  return result;
}

function needsDelegatingConstructor(classNode: any): boolean {
  return (
    !!classNode.superClass &&
    !findConstructor(classNode) &&
    classNode.body.body.some(
      (member: any) =>
        member.type === 'PropertyDefinition' &&
        !!member.value &&
        !member.static &&
        member.key.type !== 'PrivateIdentifier',
    )
  );
}

/**
 * `@Injectable` and `@Service` have no JIT compile entry point: their
 * decorator functions self-register ɵprov/ɵfac when applied to the class.
 */
function isSelfRegisteringDecorator(dec: any): boolean {
  const name: string | undefined = dec.expression?.callee?.name;
  return name === 'Injectable' || name === 'Service';
}

/**
 * Whether jitTransform removes every class decorator. A decorator left for
 * the TypeScript strip would run at class definition, ahead of a
 * self-registering decorator applied after the class, reversing legacy order.
 */
function removesEveryClassDecorator(decorators: any[]): boolean {
  return decorators.every((dec: any) =>
    ANGULAR_DECORATORS.has(dec.expression?.callee?.name),
  );
}

/** Remove a decorator along with its trailing whitespace. */
function removeDecorator(ms: MagicString, sourceCode: string, dec: any): void {
  let trimEnd: number = dec.end;
  while (trimEnd < sourceCode.length && /\s/.test(sourceCode[trimEnd]))
    trimEnd++;
  ms.remove(dec.start, trimEnd);
}

/**
 * Remove a self-registering decorator and return the statement that applies
 * it to the class, as a legacy decorator runs. The output then needs no
 * decorator lowering, which the TypeScript strip only does when tsconfig
 * sets `experimentalDecorators`.
 */
function applySelfRegisteringDecorator(
  ms: MagicString,
  sourceCode: string,
  className: string,
  dec: any,
): string {
  removeDecorator(ms, sourceCode, dec);
  const call = sourceCode.slice(dec.expression.start, dec.expression.end);
  return `${call}(${className});`;
}

const DI_PARAM_DECORATORS = new Set([
  'Inject',
  'Optional',
  'Self',
  'SkipSelf',
  'Host',
  'Attribute',
]);
const PROVIDER_KEYS = new Set([
  'useClass',
  'useExisting',
  'useFactory',
  'useValue',
]);

function ctorParamDecorators(classNode: any): any[] {
  const ctor = findConstructor(classNode);
  const params: any[] = ctor?.value?.params?.items || ctor?.value?.params || [];
  // Decorators may live on the TSParameterProperty wrapper or the inner param
  return params.flatMap((param: any) => [
    ...(param.decorators || []),
    ...(param.type === 'TSParameterProperty' && param.parameter?.decorators
      ? param.parameter.decorators
      : []),
  ]);
}

/**
 * Whether an @Injectable/@Service class needs ctorParameters. Skipped when a
 * provider option replaces the constructor, or when a non-DI parameter
 * decorator must keep running as written.
 */
function needsInjectableCtorParameters(node: any, dec: any): boolean {
  const options = dec.expression.arguments?.[0];
  return (
    !options?.properties?.some((p: any) => PROVIDER_KEYS.has(p.key?.name)) &&
    ctorParamDecorators(node).every((d: any) =>
      DI_PARAM_DECORATORS.has(d.expression?.callee?.name),
    )
  );
}

/**
 * JIT transform for Angular files.
 *
 * Converts Angular decorators to static metadata arrays that Angular's
 * runtime JIT compiler reads via ReflectionCapabilities:
 *
 * - Class.decorators = [{ type: Component, args: [{...}] }]
 * - Class.ctorParameters = () => [{ type: ServiceA, decorators: [{type: Optional}] }]
 * - Class.propDecorators = { name: [{ type: Input }], ... }
 *
 * Also emits ɵfac (factory function) with constructor DI and downlevels
 * signal APIs (input, model, output, viewChild, etc.) to propDecorators.
 *
 * No template compilation — Angular's JIT compiler handles that at runtime.
 * Requires `import '@angular/compiler'` in main.ts for the browser JIT.
 *
 * Uses OXC's native Rust parser instead of TypeScript's parser for ~1.5x
 * faster parsing and source-position slicing instead of getText() calls.
 */
export function jitTransform(
  sourceCode: string,
  fileName: string,
): JitTransformResult {
  const { program } = parseOxc(fileName, sourceCode);
  const ms = new MagicString(sourceCode, { filename: fileName });
  const typeOnlyImports = detectTypeOnlyImportNames(sourceCode, program);
  const classScopes = collectClassRuntimeScopes(program);
  let hasAngularClass = false;

  const allClasses = findAllClasses(program.body);
  const delegatingClasses = allClasses.filter(needsDelegatingConstructor);
  for (const node of delegatingClasses) {
    ms.appendLeft(
      node.body.start + 1,
      ' constructor() { super(...arguments); }',
    );
  }

  // Accumulates every class's emitted statements so the post-loop import
  // detection (missing field-decorator imports) can scan all of them.
  // The statements themselves are inserted in-scope after each class via
  // `ms.appendLeft(node.end, ...)` rather than dumped at the end of the
  // file — a class declared inside a function/callback scope (e.g. a host
  // `@Component` defined inside a `describe(...)`/`it(...)` block in a test)
  // is not in scope at module end, so a file-end emit would reference an
  // undefined name (#2360).
  const allEmittedStatements: string[] = [];
  let importCounter = 0;
  const resourceImports: string[] = [];
  let needsJitImport = false;

  for (const node of allClasses) {
    const decorators: any[] = node.decorators || [];

    const angularDecs = decorators.filter((dec: any) => {
      const expr = dec.expression;
      if (!expr || expr.type !== 'CallExpression') return false;
      const name: string | undefined = expr.callee?.name;
      if (isSelfRegisteringDecorator(dec)) return false;
      return name !== undefined && ANGULAR_DECORATORS.has(name);
    });
    const className: string | undefined = node.id?.name;
    if (!className) continue;
    const classScope = classScopes.get(node) ?? EMPTY_RUNTIME_SCOPE;

    // A class expression's name is not in scope after it, so only
    // declarations get their @Injectable/@Service applied after the class.
    const selfRegistering =
      node.type === 'ClassDeclaration'
        ? decorators.find(isSelfRegisteringDecorator)
        : undefined;
    const appliesSelfRegistering =
      !!selfRegistering && removesEveryClassDecorator(decorators);

    if (angularDecs.length === 0) {
      if (!selfRegistering) continue;
      // Without a type checker or emitDecoratorMetadata a param typed only
      // by annotation has no runtime DI token unless captured in
      // ctorParameters.
      const statements: string[] = [];
      const ctorParams =
        needsInjectableCtorParameters(node, selfRegistering) &&
        buildCtorParameters(node, sourceCode, typeOnlyImports, classScope);
      if (ctorParams) {
        for (const dec of ctorParamDecorators(node)) {
          removeDecorator(ms, sourceCode, dec);
        }
        statements.push(`${className}.ctorParameters = () => [${ctorParams}];`);
      }
      if (appliesSelfRegistering) {
        statements.push(
          applySelfRegisteringDecorator(
            ms,
            sourceCode,
            className,
            selfRegistering,
          ),
        );
      }
      if (statements.length === 0) continue;
      hasAngularClass = true;
      ms.appendLeft(node.end, `\n${statements.join('\n')}\n`);
      continue;
    }
    hasAngularClass = true;

    // Statements emitted for THIS class. Inserted directly after the class
    // body (see end of loop) so they run in the class's own lexical scope.
    const classStatements: string[] = [];

    // 1. Remove Angular decorators from source
    for (const dec of angularDecs) {
      removeDecorator(ms, sourceCode, dec);
    }

    // 2. Emit Class.decorators = [{ type: DecName, args: [...] }]
    //    For @Component: convert templateUrl/styleUrl/styleUrls to ESM imports
    const decoratorMeta: { name: string; argsText: string }[] = [];
    const decoratorEntries = angularDecs.map((dec: any) => {
      const call = dec.expression;
      const decName: string = call.callee.name;
      const args: any[] = call.arguments || [];

      if (
        args.length > 0 &&
        decName === 'Component' &&
        args[0].type === 'ObjectExpression'
      ) {
        // Rewrite component metadata: convert external resources to imports
        const obj = args[0];
        const rewrittenProps: string[] = [];

        for (const prop of obj.properties) {
          if (prop.type !== 'ObjectProperty' && prop.type !== 'Property') {
            rewrittenProps.push(sourceCode.slice(prop.start, prop.end));
            continue;
          }
          const key: string = prop.key?.name || prop.key?.value;
          const val = prop.value;

          if (
            key === 'templateUrl' &&
            (val?.type === 'StringLiteral' ||
              (val?.type === 'Literal' && typeof val.value === 'string'))
          ) {
            // templateUrl: './foo.html' → template: _tpl0 (with import)
            const varName = `_jit_tpl_${importCounter++}`;
            resourceImports.push(`import ${varName} from '${val.value}?raw';`);
            rewrittenProps.push(`template: ${varName}`);
          } else if (
            key === 'styleUrl' &&
            (val?.type === 'StringLiteral' ||
              (val?.type === 'Literal' && typeof val.value === 'string'))
          ) {
            // styleUrl: './foo.scss' → styles: [_style0]
            const varName = `_jit_style_${importCounter++}`;
            resourceImports.push(
              `import ${varName} from '${val.value}?inline';`,
            );
            rewrittenProps.push(`styles: [${varName}]`);
          } else if (key === 'styleUrls' && val?.type === 'ArrayExpression') {
            // styleUrls: ['./a.scss', './b.css'] → styles: [_style0, _style1]
            const vars: string[] = [];
            for (const el of val.elements) {
              if (
                el?.type === 'StringLiteral' ||
                (el?.type === 'Literal' && typeof el.value === 'string')
              ) {
                const varName = `_jit_style_${importCounter++}`;
                resourceImports.push(
                  `import ${varName} from '${el.value}?inline';`,
                );
                vars.push(varName);
              }
            }
            rewrittenProps.push(`styles: [${vars.join(', ')}]`);
          } else {
            rewrittenProps.push(sourceCode.slice(prop.start, prop.end));
          }
        }
        const rewrittenArgsText = `{${rewrittenProps.join(', ')}}`;
        decoratorMeta.push({ name: decName, argsText: rewrittenArgsText });
        return `{ type: ${decName}, args: [${rewrittenArgsText}] }`;
      }

      if (args.length > 0) {
        const argsText = args
          .map((a: any) => sourceCode.slice(a.start, a.end))
          .join(', ');
        decoratorMeta.push({ name: decName, argsText });
        return `{ type: ${decName}, args: [${argsText}] }`;
      }
      decoratorMeta.push({ name: decName, argsText: '{}' });
      return `{ type: ${decName} }`;
    });
    classStatements.push(
      `${className}.decorators = [${decoratorEntries.join(', ')}];`,
    );

    // 2b. Trigger JIT compilation with the rewritten decorator metadata
    for (const dm of decoratorMeta) {
      needsJitImport = true;
      switch (dm.name) {
        case 'Component':
          classStatements.push(
            `_jitCompileComponent(${className}, ${dm.argsText});`,
          );
          break;
        case 'Directive':
          classStatements.push(
            `_jitCompileDirective(${className}, ${dm.argsText});`,
          );
          break;
        case 'Pipe':
          classStatements.push(
            `_jitCompilePipe(${className}, ${dm.argsText});`,
          );
          break;
        case 'NgModule':
          classStatements.push(
            `_jitCompileNgModule(${className}, ${dm.argsText});`,
          );
          break;
      }
    }

    // 3. Emit Class.ctorParameters for constructor DI
    const ctorParams = buildCtorParameters(
      node,
      sourceCode,
      typeOnlyImports,
      classScope,
    );
    if (ctorParams) {
      classStatements.push(
        `${className}.ctorParameters = () => [${ctorParams}];`,
      );
    }

    // 4. Emit Class.propDecorators for field decorators + signal APIs
    const propDecorators = buildPropDecorators(node, sourceCode);
    if (propDecorators) {
      classStatements.push(`${className}.propDecorators = ${propDecorators};`);
    }

    // 5. Remove member and parameter decorators from source now that
    //    they have been extracted into static metadata above. Any other
    //    member decorator is kept for the TypeScript strip to apply.
    const members: any[] = node.body?.body || [];
    for (const member of members) {
      for (const dec of member.decorators || []) {
        if (FIELD_DECORATORS.has(dec.expression?.callee?.name)) {
          removeDecorator(ms, sourceCode, dec);
        }
      }
    }
    for (const dec of ctorParamDecorators(node)) {
      removeDecorator(ms, sourceCode, dec);
    }

    if (appliesSelfRegistering) {
      classStatements.push(
        applySelfRegisteringDecorator(
          ms,
          sourceCode,
          className,
          selfRegistering,
        ),
      );
    }

    // Insert this class's metadata statements directly after the class body
    // so they execute in the class's own lexical scope. `node.end` is the
    // position just past the closing brace (decorators were stripped before
    // `node.start`), so for a top-level class this is module scope and for a
    // class nested in a function/callback it is that enclosing scope —
    // keeping the class identifier in scope either way (#2360).
    if (classStatements.length > 0) {
      allEmittedStatements.push(...classStatements);
      ms.appendLeft(node.end, '\n' + classStatements.join('\n') + '\n');
    }
  }

  if (!hasAngularClass && delegatingClasses.length === 0) {
    return { code: sourceCode, map: null };
  }

  // Prepend ESM imports for external templates/styles
  if (resourceImports.length > 0) {
    ms.prepend(resourceImports.join('\n') + '\n');
  }

  // Prepend imports for decorator classes referenced by signal API downleveling
  // (e.g. input() → {type: Input}, model() → {type: Input} + {type: Output})
  const existingImports = new Set<string>();
  for (const stmt of program.body) {
    if (
      (stmt as any).type === 'ImportDeclaration' &&
      (stmt as any).source?.value === '@angular/core'
    ) {
      for (const spec of (stmt as any).specifiers || []) {
        if (spec.type === 'ImportSpecifier') {
          existingImports.add(spec.local?.name || spec.imported?.name);
        }
      }
    }
  }
  const allPostCode = allEmittedStatements.join('\n');
  const missingDecorators: string[] = [];
  for (const dec of FIELD_DECORATORS) {
    if (allPostCode.includes(`type: ${dec}`) && !existingImports.has(dec)) {
      missingDecorators.push(dec);
    }
  }
  if (missingDecorators.length > 0) {
    ms.prepend(
      `import { ${missingDecorators.join(', ')} } from '@angular/core';\n`,
    );
  }

  // Prepend JIT compiler imports
  if (needsJitImport) {
    ms.prepend(
      `import { ɵcompileComponent as _jitCompileComponent, ɵcompileDirective as _jitCompileDirective, ɵcompilePipe as _jitCompilePipe, ɵcompileNgModule as _jitCompileNgModule } from '@angular/core';\n`,
    );
  }

  const map = ms.generateMap({
    source: fileName,
    file: fileName + '.js',
    includeContent: true,
    hires: 'boundary',
  });

  return { code: ms.toString(), map };
}
