import MagicString from 'magic-string';
import { FIELD_DECORATORS } from './constants.js';

/**
 * Lower instance class field initializers into constructor assignments.
 *
 * When `useDefineForClassFields` is `false` (the standard Angular tsconfig),
 * field initializers must run as assignments inside the constructor body
 * rather than as native ES class field initializers. This ensures:
 *
 * 1. `inject()` calls in fields have an active injection context
 * 2. Fields referencing other injected fields work (sequential assignment)
 * 3. Constructor parameter properties are available to field initializers
 * 4. Inheritance works (parent constructor runs before child field assignments)
 *
 * Rules:
 * - Regular fields with initializers: remove declaration, add `this.field = value;`
 * - Private fields (`#field`) with initializers: keep `#field;` declaration, add `this.#field = value;`
 * - Fields with a decorator that is not Angular's: keep `@Dec() declare field;`, add `this.field = value;`
 * - Computed fields with such a decorator: not lowered
 * - Static fields: not lowered
 * - Fields without initializers: not lowered
 * - `declare` fields: not lowered
 * - Assignments are inserted after `super()` (if present), before existing constructor body
 * - If no constructor exists, one is created (with `super(...args)` for subclasses)
 */
export function lowerClassFields(
  ms: MagicString,
  sourceCode: string,
  oxcProgram: any,
): void {
  for (const stmt of oxcProgram.body) {
    const decl =
      stmt.type === 'ExportNamedDeclaration' ||
      stmt.type === 'ExportDefaultDeclaration'
        ? (stmt as any).declaration
        : stmt;

    if (
      !decl ||
      (decl.type !== 'ClassDeclaration' && decl.type !== 'ClassExpression') ||
      !decl.body
    ) {
      continue;
    }

    lowerClassFieldsForClass(ms, sourceCode, decl);
  }
}

interface FieldToLower {
  /** The full property definition node */
  node: any;
  /** The member access expression to append after `this`, e.g. `.name`, `.#priv`, `[expr]`, `['some-key']`, `[123]` */
  accessor: string;
  /** The initializer source text */
  initializer: string;
  /** Whether this is a private field (#field) */
  isPrivate: boolean;
}

function lowerClassFieldsForClass(
  ms: MagicString,
  sourceCode: string,
  classNode: any,
): void {
  const body = classNode.body;
  const members: any[] = body.body;
  const fieldsToLower: FieldToLower[] = [];

  for (const member of members) {
    if (!shouldLowerField(member)) continue;

    const accessor = getFieldAccessor(member, sourceCode);
    const initializer = sourceCode.slice(member.value.start, member.value.end);

    fieldsToLower.push({
      node: member,
      accessor,
      initializer,
      isPrivate:
        member.type === 'PropertyDefinition' &&
        member.key?.type === 'PrivateIdentifier',
    });
  }

  if (fieldsToLower.length === 0) return;

  // Build assignment statements
  const assignments = fieldsToLower.map(
    (f) => `    this${f.accessor} = ${f.initializer};`,
  );

  // Find existing constructor
  const ctor = members.find(
    (m: any) => m.type === 'MethodDefinition' && m.kind === 'constructor',
  );

  // Check if class has a superclass
  const hasSuperClass = !!classNode.superClass;

  if (ctor) {
    insertIntoExistingConstructor(ms, sourceCode, ctor, assignments);
  } else {
    createConstructorWithAssignments(
      ms,
      sourceCode,
      body,
      members,
      assignments,
      hasSuperClass,
    );
  }

  // Remove or strip field declarations
  for (const field of fieldsToLower) {
    if (field.isPrivate) {
      // Keep declaration without initializer: `#field;`
      // Start scanning after the type annotation (if present) to avoid
      // matching `=` inside `=>` of arrow function type annotations.
      const scanFrom = field.node.typeAnnotation
        ? field.node.typeAnnotation.end
        : field.node.key.end;
      const eqStart = findEqualsSign(
        sourceCode,
        scanFrom,
        field.node.value.start,
      );
      ms.remove(eqStart, field.node.value.end);
    } else if (hasCustomDecorator(field.node)) {
      keepDecoratedDeclaration(ms, sourceCode, field.node);
    } else {
      // Remove the field declaration. Include the trailing newline to avoid
      // leaving blank lines, BUT only if the character after the newline isn't
      // the closing `}` of the class. Otherwise the removal range ends at the
      // same position where Ivy static definitions are appendLeft-inserted,
      // and MagicString consumes those insertions as part of the removed range.
      let end = field.node.end;
      const nextChar = sourceCode[end];
      const charAfterNewline =
        nextChar === '\n'
          ? sourceCode[end + 1]
          : nextChar === '\r' && sourceCode[end + 1] === '\n'
            ? sourceCode[end + 2]
            : null;
      // Only consume newline(s) when the next non-whitespace char is not `}`
      const safeToConsumeNewline =
        charAfterNewline !== null && charAfterNewline !== '}';
      if (safeToConsumeNewline) {
        if (nextChar === '\n') end++;
        else if (nextChar === '\r' && sourceCode[end + 1] === '\n') end += 2;
      }
      ms.remove(field.node.start, end);
    }
  }
}

function hasCustomDecorator(member: any): boolean {
  return (member.decorators ?? []).some(
    (dec: any) => !FIELD_DECORATORS.has(dec.expression?.callee?.name),
  );
}

/**
 * Reduce a lowered field to `@Dec() declare name;`. The decorator has to stay
 * on a member for the TypeScript strip to apply it, and `declare` keeps the
 * strip from emitting a native field next to the constructor assignment.
 */
function keepDecoratedDeclaration(
  ms: MagicString,
  sourceCode: string,
  member: any,
): void {
  const decoratorsEnd: number = member.decorators.at(-1).end;

  ms.remove(decoratorsEnd, member.key.start);
  ms.appendRight(member.key.start, ' declare ');
  ms.remove(member.key.end, member.value.end);
  if (sourceCode[member.end - 1] !== ';') {
    ms.appendLeft(member.end, ';');
  }
}

function shouldLowerField(member: any): boolean {
  // Must be a PropertyDefinition with an initializer (value)
  if (member.type !== 'PropertyDefinition') return false;
  if (!member.value) return false;
  // Don't lower static fields
  if (member.static) return false;
  // Don't lower declare fields
  if (member.declare) return false;
  // The key must be evaluated once, for both the decorator and the field, and
  // the strip drops the key of a `declare` field
  if (member.computed && hasCustomDecorator(member)) return false;

  return true;
}

/**
 * Build the member-access expression to append after `this` for a class field
 * being lowered. Returns the accessor with its leading punctuation:
 *
 * - `.name`         — non-computed identifier key
 * - `.#priv`        — private identifier key
 * - `[expr]`        — computed key (square brackets in source)
 * - `['some-key']`  — string literal key
 * - `[123]`         — numeric literal key
 *
 * Without this, fields with non-identifier keys produced invalid syntax like
 * `this.'some-key' = …` which OXC parses as "Cannot assign to this expression".
 */
function getFieldAccessor(member: any, sourceCode: string): string {
  const key = member.key;
  if (key.type === 'PrivateIdentifier') {
    return '.#' + key.name;
  }
  // Computed key: `[expr] = value` → `this[expr] = value`
  // OXC marks the parent PropertyDefinition with `computed: true`.
  if (member.computed) {
    return '[' + sourceCode.slice(key.start, key.end) + ']';
  }
  if (key.type === 'Identifier') {
    return '.' + key.name;
  }
  // String literal key: `'some-key' = value` → `this['some-key'] = value`
  if (
    key.type === 'StringLiteral' ||
    (key.type === 'Literal' && typeof key.value === 'string')
  ) {
    return '[' + JSON.stringify(key.value) + ']';
  }
  // Numeric literal key: `123 = value` → `this[123] = value`
  if (
    key.type === 'NumericLiteral' ||
    (key.type === 'Literal' && typeof key.value === 'number')
  ) {
    return '[' + key.value + ']';
  }
  // Fallback: bracket-access with the original source text
  return '[' + sourceCode.slice(key.start, key.end) + ']';
}

function findEqualsSign(sourceCode: string, from: number, to: number): number {
  for (let i = from; i < to; i++) {
    if (sourceCode[i] === '=') return i;
  }
  return from;
}

function insertIntoExistingConstructor(
  ms: MagicString,
  sourceCode: string,
  ctor: any,
  assignments: string[],
): void {
  const ctorBody = ctor.value.body;
  if (!ctorBody) return;

  const bodyStatements: any[] = ctorBody.body;
  const assignmentBlock = '\n' + assignments.join('\n');

  // Find the position after super() call (if any)
  let insertPos: number | null = null;
  for (const stmt of bodyStatements) {
    if (isSuperCall(stmt)) {
      // Insert after super() statement including its semicolon
      insertPos = stmt.end;
      break;
    }
  }

  if (insertPos !== null) {
    ms.appendRight(insertPos, assignmentBlock);
  } else if (bodyStatements.length > 0) {
    // Insert before the first statement
    ms.appendRight(bodyStatements[0].start, assignments.join('\n') + '\n    ');
  } else {
    // Empty constructor body — insert after opening {
    ms.appendRight(ctorBody.start + 1, assignmentBlock + '\n  ');
  }
}

function createConstructorWithAssignments(
  ms: MagicString,
  sourceCode: string,
  classBody: any,
  members: any[],
  assignments: string[],
  hasSuperClass: boolean,
): void {
  const superCall = hasSuperClass ? '    super(...args);\n' : '';
  const args = hasSuperClass ? '...args' : '';
  const ctorCode = [
    `  constructor(${args}) {`,
    superCall ? superCall.trimEnd() : null,
    ...assignments,
    '  }',
  ]
    .filter((l) => l !== null)
    .join('\n');

  // Insert constructor at the beginning of the class body (after opening {)
  ms.appendRight(classBody.start + 1, '\n' + ctorCode + '\n');
}

function isSuperCall(stmt: any): boolean {
  if (stmt.type !== 'ExpressionStatement') return false;
  const expr = stmt.expression;
  if (expr.type !== 'CallExpression') return false;
  return expr.callee?.type === 'Super';
}
