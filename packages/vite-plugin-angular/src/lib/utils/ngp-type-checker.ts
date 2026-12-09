import { readFileSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import MagicString from 'magic-string';
import { parseSync } from 'oxc-parser';
import { debugCompiler } from './debug.js';
import { createLspTypeChecker } from './lsp-type-checker.js';
import { fromWasmPath } from './ngp-host-fs.js';
import type {
  TypeCheckerBackend,
  TypeCheckerDiagnostic,
  TypeCheckerFileChangeEvent,
  TypeCheckerOption,
} from './type-checker.js';

// Same shape as NGP's `TcbTemplateSource`
interface TcbTemplateSource {
  templateFile?: string;
  templateExpression?: { start: number; end: number };
}

type TemplateSources = Record<string, TcbTemplateSource>;

interface TcbLineRange {
  startLine: number;
  endLine: number;
  filePath: string;
  sourceCode: string;
  templateSources: TemplateSources;
  /**
   * A block that starts or ends mid-line (inline TCBs): its exact text and where it starts, so a
   * template location reads the block alone rather than the whole lines around it.
   */
  text?: string;
  textStart?: { line: number; character: number };
}

interface FileMeta {
  sourceLineCount: number;
  lines?: string[];
  tcbRanges?: TcbLineRange[];
  /**
   * For an inline-TCB document (`inlineTcbDocument`): the source position a document position
   * came from, or null when the TCB inserted it.
   */
  toSource?: SourcePositionMap;
}

type OverlayLocation = Pick<FileMeta, 'sourceLineCount' | 'toSource'>;

type SourcePositionMap = (
  line: number,
  character: number,
) => { line: number; character: number } | null;

/** NGP's footer comment mapping TCB ids to the template they were generated from. */
const TCB_TEMPLATE_SOURCES_PREFIX = 'ngp-tcb-template-sources:';

// The same codes ngtsc's `shouldReportDiagnostic` drops from type-check blocks.
const IGNORED_TCB_CODES = new Set([6133, 6199, 2695, 7006]);
// "The inferred type of 'x' cannot be named": in-memory files are never emitted
const IGNORED_IN_MEMORY_CODES = new Set([2742, 2883]);

const TCB_IMPORT_ALIAS = /^(?:_tcb_)?_?i\d+$/;
const TCB_LOCAL_NAME = /^(?:_tcb|_ctor|_pipe)\d+$/;
const SPAN_COMMENT = /^(\d+),(\d+)$/;

/**
 * ngtsc's `shouldReportDiagnostic` lets a template read its own component's private members:
 * TS2341 is not reported when the type-check block reaches the member through `this.` or
 * `(this).`. A private member read through anything else (a template reference to another
 * component, say) is still an error.
 */
function isPrivateAccessOnThis(
  code: number,
  lineText: string,
  character: number,
) {
  if (code !== 2341) return false;
  const before = lineText.slice(0, character);
  return before.endsWith('this.') || before.endsWith('(this).');
}

function readSpanComment(value: string): { start: number; end: number } | null {
  const match = SPAN_COMMENT.exec(value);
  return match ? { start: Number(match[1]), end: Number(match[2]) } : null;
}

function walk(node: any, visit: (node: any) => void): void {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const key in node) {
    const value = node[key];
    if (value && typeof value === 'object') walk(value, visit);
  }
}

function declaredName(stmt: any): string | undefined {
  if (stmt.type === 'VariableDeclaration')
    return stmt.declarations[0]?.id?.name;
  if (stmt.type === 'FunctionDeclaration' || stmt.type === 'TSDeclareFunction')
    return stmt.id?.name;
  return undefined;
}

function isTcbImport(stmt: any): boolean {
  const ns = stmt.type === 'ImportDeclaration' && stmt.specifiers[0];
  return (
    ns?.type === 'ImportNamespaceSpecifier' &&
    TCB_IMPORT_ALIAS.test(ns.local.name)
  );
}

function namespaceImportText(statements: any[], text: string): Set<string> {
  return new Set(
    statements
      .filter(isTcbImport)
      .map(({ start, end }) => text.slice(start, end)),
  );
}

function tcbSuffix(
  filePath: string,
  sourceCode: string,
  tcbCode: string,
  imports: any[],
  blocks: TcbSpan[],
): string {
  const render = (statements: TcbSpan[]) =>
    statements.map(({ start, end }) => tcbCode.slice(start, end)).join('\n');
  if (!imports.length) return render(blocks);
  // Only parse the source when a generated alias could also appear there.
  // Escaped identifiers can hide an alias from the text check.
  if (
    !sourceCode.includes('\\') &&
    !imports.some((stmt) => sourceCode.includes(stmt.specifiers[0].local.name))
  ) {
    return render([...imports, ...blocks]);
  }

  const source = parseSync(filePath, sourceCode).program.body;
  const sourceImports = namespaceImportText(source, sourceCode);
  const appendedImports = imports.filter(
    ({ start, end }) => !sourceImports.has(tcbCode.slice(start, end)),
  );
  const suffix = render([...appendedImports, ...blocks]);
  const sourceNames = new Set<string>();
  walk(source, (node) => {
    if (node.type === 'Identifier') sourceNames.add(node.name);
  });
  if (
    !appendedImports.some((stmt) =>
      sourceNames.has(stmt.specifiers[0].local.name),
    )
  ) {
    return suffix;
  }

  // Standalone TCBs allocate aliases independently of the source bindings.
  const { program } = parseSync('tcb.ts', suffix);
  const usedNames = new Set(sourceNames);
  walk(program.body, (node) => {
    if (node.type === 'Identifier') usedNames.add(node.name);
  });
  const aliases = new Map<string, string>();
  const text = new MagicString(suffix);
  for (const stmt of program.body.filter(isTcbImport)) {
    if (stmt.type !== 'ImportDeclaration') continue;
    const binding = stmt.specifiers[0].local;
    if (!sourceNames.has(binding.name)) continue;
    let alias = `_${binding.name}`;
    while (usedNames.has(alias)) alias = `_${alias}`;
    usedNames.add(alias);
    aliases.set(binding.name, alias);
    text.overwrite(binding.start, binding.end, alias);
  }
  // References to generated namespace imports are qualified. Property names
  // can coincide with an alias and must keep their spelling.
  walk(program.body, (node) => {
    const ref =
      node.type === 'MemberExpression'
        ? node.object
        : node.type === 'TSQualifiedName'
          ? node.left
          : undefined;
    if (ref?.type !== 'Identifier') return;
    const alias = aliases.get(ref.name);
    if (alias) text.overwrite(ref.start, ref.end, alias);
  });
  return text.toString();
}

interface TcbParts {
  source: any[];
  imports: any[];
  blocks: any[];
  templateSources: TemplateSources;
}

/** A generated block: its `tcbN` marker comment through the end of the `_tcbN` function it introduces. */
interface TcbSpan {
  start: number;
  end: number;
}

/**
 * The spans NGP generated: each `tcbN` marker comment through the end of the `_tcbN` function that
 * follows it. Blocks are found by these boundaries, never by a declaration's name, so a source
 * declaration that happens to be named like `_ctor1` or `_tcb1` is never taken for one.
 */
function tcbBlockSpans(program: any, comments: any[]): TcbSpan[] {
  const functions: any[] = [];
  walk(program.body, (node) => {
    if (node.type === 'FunctionDeclaration' && node.id?.name)
      functions.push(node);
  });
  const spans: TcbSpan[] = [];
  for (const marker of comments) {
    const id = /^tcb(\d+)$/.exec(marker.value)?.[1];
    if (id === undefined) continue;
    const block = functions
      .filter((fn) => fn.id.name === `_tcb${id}` && fn.start >= marker.end)
      .sort((a, b) => a.start - b.start)[0];
    if (block) spans.push({ start: marker.start, end: block.end });
  }
  return spans.sort((a, b) => a.start - b.start);
}

const within = (node: { start: number; end: number }, span: TcbSpan) =>
  node.start >= span.start && node.end <= span.end;

/**
 * Declarations NGP hoists out of the blocks to module level, ahead of the first marker: a
 * component with an external template gets its `_pipeN` and `_ctorN` declarations there, shared by
 * its blocks. Such a statement is generated when it is top-level, outside every block, named like
 * a TCB local, and absent from the source as written; a source declaration that happens to share
 * the name is in the source and stays source.
 */
function hoistedDeclarations(
  program: any,
  spans: TcbSpan[],
  tcbCode: string,
  sourceCode: string | undefined,
): any[] {
  return program.body.filter(
    (stmt: any) =>
      TCB_LOCAL_NAME.test(declaredName(stmt) ?? '') &&
      !spans.some((span) => within(stmt, span)) &&
      (sourceCode === undefined ||
        !sourceCode.includes(tcbCode.slice(stmt.start, stmt.end))),
  );
}

// NGP places each block right after its class, so source can follow a block
function splitTcb(tcbCode: string, sourceCode?: string): TcbParts | null {
  if (!tcbCode.includes('/*tcb')) return null;
  const { program, comments, errors } = parseSync('tcb.ts', tcbCode);
  if (errors.length > 0) return null;
  const parts: TcbParts = {
    source: [],
    imports: [],
    blocks: [],
    templateSources: {},
  };
  const footer = comments.find((c) =>
    c.value.startsWith(TCB_TEMPLATE_SOURCES_PREFIX),
  );
  if (footer) {
    parts.templateSources = JSON.parse(
      footer.value.slice(TCB_TEMPLATE_SOURCES_PREFIX.length),
    );
  }
  const spans = tcbBlockSpans(program, comments);
  const hoisted = new Set(
    hoistedDeclarations(program, spans, tcbCode, sourceCode),
  );
  for (const stmt of program.body) {
    if (hoisted.has(stmt) || spans.some((span) => within(stmt, span))) {
      parts.blocks.push(stmt);
    } else {
      parts.source.push(stmt);
      if (isTcbImport(stmt)) parts.imports.push(stmt);
    }
  }
  // A block inside a source statement belongs to a component declared in a function
  // (inlineTcbDocument): it cannot move, and moving only the top-level blocks would drop it.
  if (
    spans.some((span) =>
      parts.source.some(
        (stmt) => stmt.start < span.start && span.end <= stmt.end,
      ),
    )
  )
    return null;
  return parts.blocks.length > 0 ? parts : null;
}

/** Line starts of `text`, for converting between offsets and positions. */
function lineStarts(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++)
    if (text[i] === '\n') starts.push(i + 1);
  return starts;
}

function positionAt(starts: number[], offset: number) {
  let line = 0;
  while (line + 1 < starts.length && starts[line + 1] <= offset) line++;
  return { line, character: offset - starts[line] };
}

/**
 * A component class declared inside a function (a spec's `describe` callback, say) gets an
 * inline TCB: NGP writes its `_tcbN` functions into that same scope, so `tcbCode` is the whole
 * source with the blocks interleaved, sometimes mid-line (`class Inner {}` then the block, then
 * the rest of that line after the block's closing brace). That text is checked as the document
 * itself. Its generated parts are the header comment, the TCB's namespace imports, each block and
 * the footer; NGP adds only whitespace around them. Removing them must give back the source
 * exactly, character for character, or this returns null. `toSource` maps a document position
 * back to the source, or to null inside a generated part, and each block's own range locates a
 * template error.
 */
function inlineTcbDocument(
  filePath: string,
  sourceCode: string,
  tcbCode: string,
): { text: string; meta: FileMeta } | null {
  const { program, comments, errors } = parseSync('tcb.ts', tcbCode);
  if (errors.length > 0) return null;
  const footer = comments.find((c) =>
    c.value.startsWith(TCB_TEMPLATE_SOURCES_PREFIX),
  );
  const templateSources: TemplateSources = footer
    ? JSON.parse(footer.value.slice(TCB_TEMPLATE_SOURCES_PREFIX.length))
    : {};
  const blocks = tcbBlockSpans(program, comments);
  if (blocks.length === 0) return null;
  const header = comments.find(
    (c) => c.start === tcbCode.search(/\S/) && /@generated/.test(c.value),
  );
  const imports = program.body.filter(isTcbImport);
  const sourceImports = imports.length
    ? namespaceImportText(
        parseSync(filePath, sourceCode).program.body,
        sourceCode,
      )
    : new Set<string>();
  const generated: TcbSpan[] = [
    ...blocks,
    ...hoistedDeclarations(program, blocks, tcbCode, sourceCode),
    ...imports.filter(
      (stmt) => !sourceImports.has(tcbCode.slice(stmt.start, stmt.end)),
    ),
    ...(header ? [header] : []),
    ...(footer ? [footer] : []),
  ].sort((a, b) => a.start - b.start);

  // Align: inside a generated span nothing maps; elsewhere each character is the source's next
  // one, or whitespace NGP added around a span. Anything else means this is not the source.
  const sourceOffset = new Int32Array(tcbCode.length + 1).fill(-1);
  let next = 0;
  let span = 0;
  for (let i = 0; i < tcbCode.length; i++) {
    while (span < generated.length && generated[span].end <= i) span++;
    if (span < generated.length && generated[span].start <= i) continue;
    if (next < sourceCode.length && tcbCode[i] === sourceCode[next]) {
      sourceOffset[i] = next++;
    } else if (!/\s/.test(tcbCode[i])) {
      return null;
    }
  }
  if (next !== sourceCode.length) return null;

  const lines = tcbCode.split('\n');
  const documentStarts = lineStarts(tcbCode);
  const sourceStarts = lineStarts(sourceCode);
  const toSource: SourcePositionMap = (line, character) => {
    const offset = (documentStarts[line] ?? tcbCode.length) + character;
    const mapped = sourceOffset[offset] ?? -1;
    return mapped < 0 ? null : positionAt(sourceStarts, mapped);
  };
  const tcbRanges: TcbLineRange[] = blocks.map(({ start, end }) => {
    const first = positionAt(documentStarts, start);
    return {
      startLine: first.line,
      endLine: positionAt(documentStarts, end).line + 1,
      filePath,
      sourceCode,
      templateSources,
      text: tcbCode.slice(start, end),
      textStart: first,
    };
  });
  return {
    text: tcbCode,
    meta: {
      sourceLineCount: lines.length,
      lines,
      tcbRanges,
      toSource,
    },
  };
}

/** The generated blocks alone, for a TCB whose source could not be aligned with the module. */
function blocksOnly(
  filePath: string,
  tcbCode: string,
  sourceCode: string,
): string | null {
  const { program, comments, errors } = parseSync('tcb.ts', tcbCode);
  if (errors.length > 0) return null;
  const spans = tcbBlockSpans(program, comments);
  const hoisted = hoistedDeclarations(program, spans, tcbCode, sourceCode);
  // Only a top-level block keeps its scope after the module: a block nested in a function types
  // `this` as a class declared in that function, which is unresolvable at module scope and would
  // report a false error. Its template is left unchecked, and the debug log says so.
  const blocks = spans.filter((span) => {
    const nested = program.body.some(
      (stmt: any) => stmt.start < span.start && span.end <= stmt.end,
    );
    if (nested) {
      debugCompiler(
        'type check: %s has a nested TCB block its source could not be aligned with; its template is not type-checked',
        filePath,
      );
    }
    return !nested;
  });
  return tcbSuffix(
    filePath,
    sourceCode,
    tcbCode,
    program.body.filter(isTcbImport),
    [...hoisted, ...blocks],
  );
}

function inPlaceDocument(
  filePath: string,
  sourceCode: string,
  tcbCode?: string | null,
): { text: string; meta: FileMeta } {
  const lines = sourceCode.split('\n');
  const sourceLineCount = lines.length;
  if (!tcbCode) return { text: sourceCode, meta: { sourceLineCount } };
  const parts = splitTcb(tcbCode, sourceCode);
  let suffix: string;
  if (parts) {
    suffix = tcbSuffix(
      filePath,
      sourceCode,
      tcbCode,
      parts.imports,
      parts.blocks,
    );
  } else if (tcbCode.includes('/*tcb')) {
    const inline = inlineTcbDocument(filePath, sourceCode, tcbCode);
    if (inline) return inline;
    // Never the whole module a second time: the source as it is, plus the blocks alone.
    suffix = blocksOnly(filePath, tcbCode, sourceCode) ?? '';
  } else {
    suffix = tcbCode;
  }
  lines.push(...suffix.split('\n'));
  const range: TcbLineRange = {
    startLine: sourceLineCount,
    endLine: lines.length,
    filePath,
    sourceCode,
    templateSources: parts?.templateSources ?? {},
  };
  return {
    text: lines.join('\n'),
    meta: { sourceLineCount, lines, tcbRanges: [range] },
  };
}

function trailingSpan(
  text: string,
  pos: number,
  commentsByStart: Map<number, any>,
): { start: number; end: number } | null {
  while (true) {
    while (pos < text.length && /\s/.test(text[pos])) pos++;
    const comment = commentsByStart.get(pos);
    if (!comment) return null;
    const span = readSpanComment(comment.value);
    if (span) return span;
    pos = comment.end;
  }
}

/** The offset of a line/character position in the document whose lines are `lines`. */
function documentOffset(
  lines: string[],
  position: { line: number; character: number },
): number {
  let offset = position.character;
  for (let i = 0; i < position.line; i++) offset += lines[i].length + 1;
  return offset;
}

/** Whether an exact-text range (an inline block) contains a document position. */
function containsPosition(
  range: TcbLineRange,
  lines: string[],
  position: { line: number; character: number },
): boolean {
  const start = documentOffset(lines, range.textStart!);
  const offset = documentOffset(lines, position);
  return offset >= start && offset < start + range.text!.length;
}

function lineAndCharacter(text: string, offset: number) {
  const before = text.slice(0, offset).split('\n');
  return {
    line: before.length,
    character: before[before.length - 1].length + 1,
  };
}

// Mirrors ngtsc: the span comment trailing the innermost node at the diagnostic
function templateLocation(
  range: TcbLineRange,
  lines: string[],
  position: { line: number; character: number },
): { file: string; line: number; character: number } | null {
  const chunk =
    range.text ?? lines.slice(range.startLine, range.endLine).join('\n');
  const offset =
    documentOffset(lines, position) -
    documentOffset(
      lines,
      range.textStart ?? { line: range.startLine, character: 0 },
    );
  const { program, comments } = parseSync('tcb.ts', chunk);
  const commentsByStart = new Map(comments.map((c) => [c.start, c]));
  const ancestors: any[] = [];
  walk(program.body, (node) => {
    if (node.start <= offset && offset < node.end) ancestors.push(node);
  });
  const tcbFunction = ancestors.find(
    (node) =>
      node.type === 'FunctionDeclaration' && /_tcb\d+$/.test(node.id?.name),
  );
  let span: { start: number; end: number } | null = null;
  for (let i = ancestors.length - 1; i >= 0 && !span; i--) {
    span = trailingSpan(chunk, ancestors[i].end, commentsByStart);
  }
  if (!tcbFunction || !span) return null;

  const id = /(tcb\d+)$/.exec(tcbFunction.id.name)![1];
  const source = range.templateSources[id];
  const templateFile = source?.templateFile
    ? fromWasmPath(source.templateFile)
    : undefined;
  const file = templateFile ?? range.filePath;
  let content = range.sourceCode;
  if (templateFile) {
    try {
      content = readFileSync(templateFile, 'utf-8');
    } catch {
      return null;
    }
  }
  const start = source?.templateExpression?.start ?? span.start;
  return { file, ...lineAndCharacter(content, start) };
}

function isBareTypeReference(type: any): boolean {
  return (
    type?.type === 'TSTypeReference' && type.typeName.type === 'Identifier'
  );
}

function collectExportedClasses(header: any[]): Map<string, string> {
  const exported = new Map<string, string>();
  for (const stmt of header) {
    const cls = stmt.declaration;
    if (cls?.type !== 'ClassDeclaration' || !cls.id) continue;
    if (stmt.type === 'ExportDefaultDeclaration') {
      exported.set(cls.id.name, 'default');
    } else if (stmt.type === 'ExportNamedDeclaration') {
      exported.set(cls.id.name, cls.id.name);
    }
  }
  return exported;
}

function hostRelativeSpecifier(absPath: string, hostDir: string): string {
  const spec = relative(hostDir, absPath).replace(/\\/g, '/');
  return spec.startsWith('.') ? spec : './' + spec;
}

function sharedAliasFor(spec: string, sharedImports: Map<string, string>) {
  let alias = sharedImports.get(spec);
  if (!alias) {
    alias = `_si${sharedImports.size}`;
    sharedImports.set(spec, alias);
  }
  return alias;
}

interface PackageScope {
  path: string;
  name?: string;
}

interface ResolutionCache {
  nodeModules: Map<string, string | null>;
  packages: Map<string, PackageScope | null>;
}

function packageNameFromSpec(spec: string): string | null {
  if (!spec) return null;
  if (spec.startsWith('@')) {
    const slash = spec.indexOf('/');
    if (slash <= 1 || slash === spec.length - 1) return null;
    const nextSlash = spec.indexOf('/', slash + 1);
    if (nextSlash === slash + 1) return null;
    return nextSlash === -1 ? spec : spec.slice(0, nextSlash);
  }
  const slash = spec.indexOf('/');
  return slash === -1 ? spec : spec.slice(0, slash);
}

function typesPackageName(pkgName: string): string | null {
  if (pkgName.startsWith('@types/')) return null;
  return pkgName.startsWith('@')
    ? `@types/${pkgName.slice(1).replace('/', '__')}`
    : `@types/${pkgName}`;
}

function findInNodeModules(
  dir: string,
  pkgName: string,
  cache: Map<string, string | null>,
): string | null {
  const visited: string[] = [];
  let found: string | null = null;
  for (let current = dir; ; current = dirname(current)) {
    const key = `${current}\0${pkgName}`;
    const cached = cache.get(key);
    if (cached !== undefined) {
      found = cached;
      break;
    }
    visited.push(key);
    try {
      found = realpathSync(join(current, 'node_modules', pkgName));
      break;
    } catch {
      const parent = dirname(current);
      if (parent === current) break;
    }
  }
  for (const key of visited) cache.set(key, found);
  return found;
}

function nearestPackage(
  dir: string,
  cache: Map<string, PackageScope | null>,
): PackageScope | null {
  const visited: string[] = [];
  let found: PackageScope | null = null;
  for (let current = dir; ; current = dirname(current)) {
    const cached = cache.get(current);
    if (cached !== undefined) {
      found = cached;
      break;
    }
    visited.push(current);
    try {
      const pkgPath = realpathSync(join(current, 'package.json'));
      let name: string | undefined;
      try {
        const parsed = JSON.parse(readFileSync(pkgPath, 'utf-8'));
        if (typeof parsed?.name === 'string') name = parsed.name;
      } catch {
        // Malformed or unreadable package.json still defines a package boundary.
      }
      found = { path: pkgPath, name };
      break;
    } catch {
      const parent = dirname(current);
      if (parent === current) break;
    }
  }
  for (const key of visited) cache.set(key, found);
  return found;
}

function canRelocateSpecifier(
  rawSpec: string,
  fileDir: string,
  hostDir: string,
  cache: ResolutionCache,
): boolean {
  if (rawSpec.startsWith('.') || isAbsolute(rawSpec)) return true;

  if (rawSpec.startsWith('#')) {
    const filePkg = nearestPackage(fileDir, cache.packages);
    return (
      filePkg !== null &&
      filePkg.path === nearestPackage(hostDir, cache.packages)?.path
    );
  }

  const pkgName = packageNameFromSpec(rawSpec);
  if (!pkgName) return false;

  if (
    findInNodeModules(fileDir, pkgName, cache.nodeModules) !==
    findInNodeModules(hostDir, pkgName, cache.nodeModules)
  ) {
    return false;
  }

  const typesPkg = typesPackageName(pkgName);
  if (
    typesPkg &&
    findInNodeModules(fileDir, typesPkg, cache.nodeModules) !==
      findInNodeModules(hostDir, typesPkg, cache.nodeModules)
  ) {
    return false;
  }

  const filePkg = nearestPackage(fileDir, cache.packages);
  const hostPkg = nearestPackage(hostDir, cache.packages);
  if (
    filePkg?.path !== hostPkg?.path &&
    (filePkg?.name === pkgName || hostPkg?.name === pkgName)
  ) {
    return false;
  }

  return true;
}

function relocateTcb(
  filePath: string,
  tcbCode: string,
  hostDir: string,
  fileIdx: number,
  sharedImports: Map<string, string>,
  resolutionCache: ResolutionCache,
  sourceCode?: string,
): { body: string; templateSources: TemplateSources } | null {
  const parts = splitTcb(tcbCode, sourceCode);
  if (!parts) return null;

  const aliasSpecs = new Map<string, string>();
  for (const stmt of parts.imports) {
    aliasSpecs.set(stmt.specifiers[0].local.name, stmt.source.value);
  }

  const exportedClasses = collectExportedClasses(parts.source);
  const identifiers: any[] = [];
  const thisTypes: Array<{ node: any; exportProp: string }> = [];
  let relocatable = true;

  walk(parts.blocks, (node) => {
    if (node.type === 'Identifier') {
      identifiers.push(node);
      return;
    }
    // Same-file directives or pipes have no namespace import to relocate
    if (
      (node.type === 'VariableDeclarator' &&
        /^_pipe\d+$/.test(node.id.name) &&
        isBareTypeReference(node.init?.typeAnnotation)) ||
      (node.type === 'TSFunctionType' &&
        node.params[0]?.name === 'init' &&
        isBareTypeReference(node.returnType?.typeAnnotation))
    ) {
      relocatable = false;
      return;
    }
    if (node.type !== 'FunctionDeclaration' || !/^_tcb\d+$/.test(node.id?.name))
      return;
    const thisType = node.params[0]?.typeAnnotation?.typeAnnotation;
    if (node.params[0]?.name !== 'this' || !isBareTypeReference(thisType))
      return;
    const exportProp = exportedClasses.get(thisType.typeName.name);
    if (node.typeParameters || !exportProp) {
      relocatable = false;
      return;
    }
    thisTypes.push({ node: thisType.typeName, exportProp });
  });
  if (!relocatable) return null;

  const fileDir = dirname(resolve(filePath));
  if (fileDir !== hostDir) {
    for (const rawSpec of aliasSpecs.values()) {
      if (!canRelocateSpecifier(rawSpec, fileDir, hostDir, resolutionCache)) {
        return null;
      }
    }
  }

  const aliasMap = new Map<string, string>();
  for (const [alias, rawSpec] of aliasSpecs) {
    const spec = rawSpec.startsWith('.')
      ? hostRelativeSpecifier(resolve(fileDir, rawSpec), hostDir)
      : rawSpec;
    aliasMap.set(alias, sharedAliasFor(spec, sharedImports));
  }

  const ms = new MagicString(tcbCode);
  // A binding identifier's span covers its type annotation (`_ctor1: <T>(...) => i1.Dir<T>`),
  // so only its name is rewritten; the identifiers inside the annotation get their own edits.
  const nameEnd = (node: any) => node.start + node.name.length;
  for (const node of identifiers) {
    if (TCB_LOCAL_NAME.test(node.name)) {
      ms.overwrite(node.start, nameEnd(node), `_f${fileIdx}_${node.name}`);
    } else if (aliasMap.has(node.name)) {
      ms.overwrite(node.start, nameEnd(node), aliasMap.get(node.name)!);
    }
  }
  if (thisTypes.length > 0) {
    const selfSpec = hostRelativeSpecifier(
      resolve(filePath).replace(/\.[cm]?tsx?$/, ''),
      hostDir,
    );
    const selfAlias = sharedAliasFor(selfSpec, sharedImports);
    for (const { node, exportProp } of thisTypes) {
      ms.overwrite(node.start, nameEnd(node), `${selfAlias}.${exportProp}`);
    }
  }

  return {
    body: parts.blocks.map((stmt) => ms.slice(stmt.start, stmt.end)).join('\n'),
    templateSources: parts.templateSources,
  };
}

/** A reported location, with a one-based line and character. */
export interface SourceLocation {
  file: string;
  line: number;
  character: number;
}

/** Hooks for checking files that don't exist on disk. */
export interface NgpTypeCheckerHost {
  /**
   * The text of files that exist only in memory, by normalized path. They're
   * opened before any check, so imports of them resolve.
   */
  inMemoryFiles(): ReadonlyMap<string, string>;
  /** Maps a reported location to the source it was generated from. */
  mapLocation(location: SourceLocation): SourceLocation;
}

/** Each checked file's errors, and the files whose own document update failed (watch mode). */
interface CheckResult {
  errors: Map<string, string[]>;
  failures: Map<string, unknown>;
}

interface QueuedFile {
  filePath: string;
  sourceCode: string;
  tcbCode?: string | null;
}

export class NgpTypeChecker {
  private readonly backend: Promise<TypeCheckerBackend>;
  private pending: Promise<unknown> = Promise.resolve();
  private closing?: Promise<void>;
  private readonly queued = new Map<string, QueuedFile>();
  /** The text last submitted for each path by `checkFile`, until a disk change. */
  private readonly latest = new Map<string, QueuedFile>();
  /** The watch-mode batch that has not started yet, which a checked file joins. */
  private nextBatch?: {
    entries: Map<string, QueuedFile>;
    result: Promise<CheckResult>;
  };
  private readonly openDocuments = new Map<
    string,
    OverlayLocation | undefined
  >();
  /** Host text last synced for each in-memory file. */
  private readonly inMemoryText = new Map<string, string>();

  constructor(
    tsconfig: string,
    option: TypeCheckerOption = 'tsgo',
    private readonly host?: NgpTypeCheckerHost,
  ) {
    tsconfig = resolve(tsconfig);
    this.backend = Promise.resolve().then(() =>
      typeof option === 'function'
        ? option({ tsconfig })
        : createLspTypeChecker(tsconfig, option),
    );
    // The factory starts with the first queued file. Its error surfaces at the first flush.
    this.backend.catch(() => undefined);
  }

  private serialize<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.pending.then(operation);
    this.pending = result.catch(() => undefined);
    return result;
  }

  private async closeDocument(backend: TypeCheckerBackend, filePath: string) {
    if (this.openDocuments.has(filePath)) {
      await backend.closeDocument(filePath);
      this.openDocuments.delete(filePath);
    }
    this.inMemoryText.delete(filePath);
  }

  notifyFileChanged(
    filePath: string,
    event: TypeCheckerFileChangeEvent,
  ): Promise<void> {
    if (this.closing) return this.closing;
    const path = resolve(filePath);
    // A file checked after this change must not join a check queued before it.
    this.nextBatch = undefined;
    this.latest.delete(path);
    return this.serialize(async () => {
      // Flushes report startup failures. Disk changes need a working backend.
      const backend = await this.backend.catch(() => undefined);
      if (!backend) return;
      await this.closeDocument(backend, path);
      await backend.notifyFileChanged?.(path, event);
    });
  }

  queueFile(
    filePath: string,
    sourceCode: string,
    tcbCode?: string | null,
  ): void {
    this.queued.set(resolve(filePath), { filePath, sourceCode, tcbCode });
  }

  async flushQueue(watchMode = false): Promise<string[]> {
    if (this.closing || this.queued.size === 0) return [];
    const entries = [...this.queued.entries()];
    this.queued.clear();
    const inMemoryFiles = this.readInMemoryFiles();
    const { errors, failures } = await this.check(
      () => ({ entries, inMemoryFiles }),
      watchMode,
    );
    for (const error of failures.values()) throw error;
    return [...errors.values()].flat();
  }

  /**
   * Checks one file in watch mode and resolves to its own errors. Files checked
   * while an earlier check runs share the next batch: one round of document
   * updates and one `getDiagnostics` call.
   */
  checkFile(
    filePath: string,
    sourceCode: string,
    tcbCode?: string | null,
  ): Promise<string[]> {
    if (this.closing) return Promise.resolve([]);
    const path = resolve(filePath);
    const previous = this.latest.get(path);
    const entry: QueuedFile =
      previous?.sourceCode === sourceCode &&
      (previous.tcbCode ?? null) === (tcbCode ?? null)
        ? previous
        : { filePath, sourceCode, tcbCode };
    this.latest.set(path, entry);
    const waiting = this.nextBatch?.entries.get(path);
    if (waiting && waiting !== entry) {
      // Each call is checked against the text it submitted, so different text waits its turn.
      this.nextBatch = undefined;
    }
    if (!this.nextBatch) {
      const entries = new Map<string, QueuedFile>();
      const batch = {
        entries,
        result: this.check(() => {
          // A disk change may already have opened a later batch.
          if (this.nextBatch === batch) this.nextBatch = undefined;
          return {
            entries: [...entries],
            inMemoryFiles: this.readInMemoryFiles(),
          };
        }, true),
      };
      this.nextBatch = batch;
    }
    const batch = this.nextBatch;
    batch.entries.set(path, entry);
    return batch.result.then(
      ({ errors, failures }) => {
        if (failures.has(path)) throw failures.get(path);
        return errors.get(path) ?? [];
      },
      (error: unknown) => {
        // A failure no one file caused (backend startup, in-memory files, diagnostics) fails
        // the batch; check this file alone so a batch-mate's failure is not cached as its own,
        // unless a disk change or a later check has superseded this text.
        if (
          batch.entries.size === 1 ||
          this.closing ||
          this.latest.get(path) !== entry
        ) {
          throw error;
        }
        return this.check(
          () => ({
            entries: [[path, entry]],
            inMemoryFiles: this.readInMemoryFiles(),
          }),
          true,
        ).then(({ errors, failures }) => {
          if (failures.has(path)) throw failures.get(path);
          return errors.get(path) ?? [];
        });
      },
    );
  }

  private readInMemoryFiles(): Map<string, string> {
    const inMemoryFiles = new Map<string, string>();
    for (const [filePath, text] of this.host?.inMemoryFiles() ?? []) {
      inMemoryFiles.set(resolve(filePath), text);
    }
    return inMemoryFiles;
  }

  /**
   * Checks the files `take` returns when the check's turn comes, and resolves
   * to the errors of each file.
   */
  private check(
    take: () => {
      entries: [string, QueuedFile][];
      inMemoryFiles: Map<string, string>;
    },
    watchMode: boolean,
  ): Promise<CheckResult> {
    return this.serialize(async () => {
      const { entries, inMemoryFiles } = take();
      const backend = await this.backend;
      const update = async (
        filePath: string,
        text: string,
        meta?: FileMeta,
      ) => {
        try {
          await backend.updateDocument(filePath, text);
        } catch (error) {
          // An update can fail after the backend installs the overlay.
          this.openDocuments.set(filePath, undefined);
          this.inMemoryText.delete(filePath);
          await this.closeDocument(backend, filePath).catch(() => undefined);
          throw error;
        }
        this.openDocuments.set(
          filePath,
          meta?.tcbRanges && {
            sourceLineCount: meta.sourceLineCount,
            toSource: meta.toSource,
          },
        );
      };

      for (const filePath of this.inMemoryText.keys()) {
        if (!inMemoryFiles.has(filePath)) {
          await this.closeDocument(backend, filePath);
        }
      }
      for (const [filePath, text] of inMemoryFiles) {
        if (this.inMemoryText.get(filePath) !== text) {
          await update(filePath, text);
          this.inMemoryText.set(filePath, text);
        }
      }

      const metas = new Map<string, FileMeta>();
      const failures = new Map<string, unknown>();
      if (!watchMode && entries.length > 1 && backend.relocateTcb !== false) {
        const [hostPath, hostItem] = entries[0];
        const hostFilePath = hostItem.filePath;
        const hostDir = dirname(hostPath);
        const sharedImports = new Map<string, string>();
        const resolutionCache: ResolutionCache = {
          nodeModules: new Map(),
          packages: new Map(),
        };
        const relocatedChunks: Array<{
          filePath: string;
          sourceCode: string;
          body: string;
          templateSources: TemplateSources;
        }> = [];
        let hostRelocated = false;

        for (let i = 0; i < entries.length; i++) {
          const [path, { filePath, sourceCode, tcbCode }] = entries[i];
          if (
            tcbCode &&
            !this.openDocuments.has(path) &&
            !inMemoryFiles.has(path)
          ) {
            const relocated = relocateTcb(
              filePath,
              tcbCode,
              hostDir,
              i,
              sharedImports,
              resolutionCache,
              sourceCode,
            );
            if (relocated !== null) {
              relocatedChunks.push({ filePath, sourceCode, ...relocated });
              if (i === 0) {
                hostRelocated = true;
              } else {
                metas.set(path, {
                  sourceLineCount: sourceCode.split('\n').length,
                });
              }
              continue;
            }
          }
          if (i === 0) continue;

          const { text, meta } = inPlaceDocument(filePath, sourceCode, tcbCode);
          if (
            tcbCode ||
            this.openDocuments.has(path) ||
            inMemoryFiles.has(path)
          ) {
            await update(path, text, meta);
          }
          metas.set(path, meta);
        }

        const { meta: hostMeta } = inPlaceDocument(
          hostFilePath,
          hostItem.sourceCode,
          hostRelocated ? null : hostItem.tcbCode,
        );
        const hostLines = hostMeta.lines ?? hostItem.sourceCode.split('\n');
        const hostTcbRanges = hostMeta.tcbRanges ?? [];

        if (relocatedChunks.length > 0) {
          for (const [spec, alias] of sharedImports) {
            hostLines.push(`import * as ${alias} from '${spec}';`);
          }
          for (const {
            filePath,
            sourceCode,
            body,
            templateSources,
          } of relocatedChunks) {
            const startLine = hostLines.length;
            hostLines.push(...body.split('\n'));
            hostTcbRanges.push({
              startLine,
              endLine: hostLines.length,
              filePath,
              sourceCode,
              templateSources,
            });
          }
        }

        const hasHostTcb = hostTcbRanges.length > 0;
        const meta: FileMeta = {
          sourceLineCount: hostMeta.sourceLineCount,
          lines: hasHostTcb ? hostLines : undefined,
          tcbRanges: hasHostTcb ? hostTcbRanges : undefined,
          toSource: hostMeta.toSource,
        };
        if (
          hasHostTcb ||
          this.openDocuments.has(hostPath) ||
          inMemoryFiles.has(hostPath)
        ) {
          await update(hostPath, hostLines.join('\n'), meta);
        }
        metas.set(hostPath, meta);
      } else {
        for (const [path, { filePath, sourceCode, tcbCode }] of entries) {
          const { text, meta } = inPlaceDocument(filePath, sourceCode, tcbCode);
          if (
            tcbCode ||
            watchMode ||
            this.openDocuments.has(path) ||
            inMemoryFiles.has(path)
          ) {
            try {
              await update(path, text, meta);
            } catch (error) {
              // In watch mode a file's own update failure is that file's alone; the rest of
              // the batch is still checked.
              if (!watchMode) throw error;
              failures.set(path, error);
              continue;
            }
          }
          metas.set(path, meta);
        }
      }

      const filePaths = entries
        .map(([path]) => path)
        .filter((path) => !failures.has(path));
      if (filePaths.length === 0) {
        return { errors: new Map(), failures };
      }
      const diagnostics = new Map<string, readonly TypeCheckerDiagnostic[]>();
      for (const [filePath, items] of await backend.getDiagnostics(filePaths)) {
        if (!items.length) continue;
        const path = resolve(filePath);
        if (!watchMode || metas.has(path)) diagnostics.set(path, items);
      }
      const errors = new Map<string, string[]>();
      const errorsOf = (path: string) => {
        const list = errors.get(path) ?? [];
        errors.set(path, list);
        return list;
      };
      for (const [path, { filePath }] of entries) {
        if (failures.has(path)) continue;
        this.reportDiagnostics(
          errorsOf(path),
          filePath,
          diagnostics.get(path) ?? [],
          inMemoryFiles.has(path),
          metas.get(path),
        );
      }
      for (const [filePath, items] of diagnostics) {
        if (!metas.has(filePath)) {
          this.reportDiagnostics(
            errorsOf(filePath),
            filePath,
            items,
            inMemoryFiles.has(filePath),
            this.openDocuments.get(filePath),
            true,
          );
        }
      }
      return { errors, failures };
    });
  }

  private reportDiagnostics(
    errors: string[],
    filePath: string,
    diagnostics: readonly TypeCheckerDiagnostic[],
    inMemory: boolean,
    { sourceLineCount, lines, tcbRanges, toSource }: Partial<FileMeta> = {},
    sourceOnly = false,
  ) {
    for (const item of diagnostics) {
      if (item.severity !== undefined && item.severity !== 'error') continue;
      if (inMemory && IGNORED_IN_MEMORY_CODES.has(Number(item.code))) continue;
      const { line } = item;
      const position = { line, character: item.character };
      const inDocument =
        sourceLineCount === undefined || line < sourceLineCount;
      const mapped =
        toSource && inDocument ? toSource(line, position.character) : undefined;
      if (
        mapped === null ||
        (sourceLineCount !== undefined && line >= sourceLineCount)
      ) {
        if (sourceOnly) continue;
        if (
          !IGNORED_TCB_CODES.has(Number(item.code)) &&
          !lines?.[line]?.includes('/*D:ignore*/') &&
          !isPrivateAccessOnThis(
            Number(item.code),
            lines?.[line] ?? '',
            position.character,
          )
        ) {
          const range = tcbRanges?.find((r) =>
            r.text !== undefined && r.textStart && lines
              ? containsPosition(r, lines, position)
              : line >= r.startLine && line < r.endLine,
          );
          const location =
            range && lines && templateLocation(range, lines, position);
          errors.push(
            location
              ? `${this.formatLocation(location)} - error TS${item.code}: ${item.message}`
              : `${range?.filePath ?? filePath} (template): error TS${item.code}: ${item.message}`,
          );
        }
      } else {
        const location = {
          file: filePath,
          line: (mapped?.line ?? line) + 1,
          character: (mapped?.character ?? position.character) + 1,
        };
        errors.push(
          `${this.formatLocation(location)} - error TS${item.code}: ${item.message}`,
        );
      }
    }
  }

  private formatLocation(location: SourceLocation): string {
    const { file, line, character } =
      this.host?.mapLocation(location) ?? location;
    return `${file}:${line}:${character}`;
  }

  close(): Promise<void> {
    return (this.closing ??= this.serialize(async () => {
      const backend = await this.backend.catch(() => undefined);
      await backend?.close();
    }));
  }
}
