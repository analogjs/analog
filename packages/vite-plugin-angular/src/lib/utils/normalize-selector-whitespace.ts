const SELECTOR_LINE_BREAK = /[\n\r\t\f]/;

interface Edit {
  start: number;
  end: number;
  text: string;
}

function isCssWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f';
}

function skipEscape(css: string, i: number): number {
  if (i + 1 >= css.length) return css.length;
  if (css[i + 1] === '\r' && css[i + 2] === '\n') return i + 3;
  return i + 2;
}

function skipString(css: string, start: number): number {
  const quote = css[start];
  let i = start + 1;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '\\') {
      i = skipEscape(css, i);
    } else if (ch === quote) {
      return i + 1;
    } else if (ch === '\n' || ch === '\r' || ch === '\f') {
      return -1;
    } else {
      i++;
    }
  }
  return -1;
}

function skipComment(css: string, start: number): number {
  const close = css.indexOf('*/', start + 2);
  return close === -1 ? -1 : close + 2;
}

function trimPrelude(
  css: string,
  start: number,
  end: number,
): [number, number] {
  let s = start;
  while (s < end) {
    if (isCssWhitespace(css[s])) {
      s++;
    } else if (css[s] === '/' && css[s + 1] === '*') {
      s = skipComment(css, s);
    } else {
      break;
    }
  }

  let lastEnd = s;
  let i = s;
  while (i < end) {
    const ch = css[i];
    if (isCssWhitespace(ch)) {
      i++;
    } else if (ch === '/' && css[i + 1] === '*') {
      i = skipComment(css, i);
    } else if (ch === '\\') {
      i = skipEscape(css, i);
      lastEnd = i;
    } else if (ch === '"' || ch === "'") {
      i = skipString(css, i);
      lastEnd = i;
    } else {
      i++;
      lastEnd = i;
    }
  }

  return [s, lastEnd];
}

/**
 * Collapses each whitespace run in a selector that contains non-space whitespace (`\n`, `\r`,
 * `\t`, `\f`) to a single space, leaving comments, quoted strings, and escapes untouched.
 */
function flattenSelector(selector: string): string {
  let out = '';
  let i = 0;
  while (i < selector.length) {
    const ch = selector[i];
    if (ch === '\\') {
      const next = skipEscape(selector, i);
      out += selector.slice(i, next);
      i = next;
    } else if (ch === '"' || ch === "'") {
      const next = skipString(selector, i);
      out += selector.slice(i, next);
      i = next;
    } else if (ch === '/' && selector[i + 1] === '*') {
      const next = skipComment(selector, i);
      out += selector.slice(i, next);
      i = next;
    } else if (isCssWhitespace(ch)) {
      let end = i + 1;
      while (end < selector.length && isCssWhitespace(selector[end])) end++;
      const run = selector.slice(i, end);
      out += SELECTOR_LINE_BREAK.test(run) ? ' ' : run;
      i = end;
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

/**
 * Angular's style encapsulation (`ShadowCss`) does not expect non-space whitespace inside a
 * selector: in `.a\n  > .b` it places the scoping attribute after the line break
 * (`.a\n[_ngcontent-x] > .b`), turning a child combinator into a descendant one. This rewrites
 * only rule selectors that contain such whitespace, so a stylesheet without them is returned as
 * the same string. Malformed CSS (unclosed comments/strings or unbalanced delimiters) is returned
 * unchanged, to fail where it would have before.
 */
export function normalizeSelectorWhitespace(css: string): string {
  if (!SELECTOR_LINE_BREAK.test(css)) return css;

  const stack: Array<'}' | ')' | ']'> = [];
  const edits: Edit[] = [];
  let braceDepth = 0;
  let parenBracketDepth = 0;
  let stmtStart = 0;
  let customPropBraceDepth: number | null = null;

  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === '\\') {
      i = skipEscape(css, i);
      continue;
    }
    if (ch === '"' || ch === "'") {
      const next = skipString(css, i);
      if (next === -1) return css;
      i = next;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const next = skipComment(css, i);
      if (next === -1) return css;
      i = next;
      continue;
    }

    if (ch === '(') {
      stack.push(')');
      parenBracketDepth++;
    } else if (ch === '[') {
      stack.push(']');
      parenBracketDepth++;
    } else if (ch === ')' || ch === ']') {
      if (stack.pop() !== ch) return css;
      parenBracketDepth--;
    } else if (ch === '{') {
      if (parenBracketDepth === 0 && customPropBraceDepth === null) {
        const [start, end] = trimPrelude(css, stmtStart, i);
        if (start < end) {
          if (css[start] === '-' && css[start + 1] === '-') {
            customPropBraceDepth = braceDepth;
          } else if (css[start] !== '@') {
            const selector = css.slice(start, end);
            if (SELECTOR_LINE_BREAK.test(selector)) {
              const flattened = flattenSelector(selector);
              if (flattened !== selector) {
                edits.push({ start, end, text: flattened });
              }
            }
          }
        }
        stmtStart = i + 1;
      }
      stack.push('}');
      braceDepth++;
    } else if (ch === '}') {
      if (stack.pop() !== '}') return css;
      if (parenBracketDepth === 0) {
        if (customPropBraceDepth === braceDepth) {
          customPropBraceDepth = null;
        }
        stmtStart = i + 1;
      }
      braceDepth--;
    } else if (ch === ';' && parenBracketDepth === 0) {
      if (customPropBraceDepth === braceDepth) {
        customPropBraceDepth = null;
      }
      stmtStart = i + 1;
    }
    i++;
  }

  if (stack.length !== 0 || edits.length === 0) return css;

  let out = '';
  let cursor = 0;
  for (const edit of edits) {
    out += css.slice(cursor, edit.start) + edit.text;
    cursor = edit.end;
  }
  return out + css.slice(cursor);
}
