import postcss from 'postcss';

const SELECTOR_LINE_BREAK = /[\n\r\t\f]/;

/**
 * Collapses each whitespace run in a selector that contains non-space whitespace (`\n`, `\r`,
 * `\t`, `\f`) to a single space, leaving quoted strings and backslash escapes untouched.
 */
function flattenSelector(selector: string): string {
  let out = '';
  let quote: '"' | "'" | undefined;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === '\\') {
      // An escape keeps its next character as written, whitespace included.
      out += ch + (selector[i + 1] ?? '');
      i++;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = undefined;
      out += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      continue;
    }
    if (/\s/.test(ch)) {
      let end = i;
      while (end + 1 < selector.length && /\s/.test(selector[end + 1])) end++;
      const run = selector.slice(i, end + 1);
      out += SELECTOR_LINE_BREAK.test(run) ? ' ' : run;
      i = end;
      continue;
    }
    out += ch;
  }
  return out;
}

/**
 * Angular's style encapsulation (`ShadowCss`) does not expect non-space whitespace inside a
 * selector: in `.a\n  > .b` it places the scoping attribute after the line break
 * (`.a\n[_ngcontent-x] > .b`), turning a child combinator into a descendant one. This rewrites
 * only rule selectors that contain such whitespace, so a stylesheet without them is returned as
 * the same string. A stylesheet postcss cannot parse is returned unchanged, to fail where it
 * would have before.
 */
export function normalizeSelectorWhitespace(css: string): string {
  if (!SELECTOR_LINE_BREAK.test(css)) return css;
  let root: postcss.Root;
  try {
    root = postcss.parse(css);
  } catch {
    return css;
  }
  let changed = false;
  root.walkRules((rule) => {
    if (!SELECTOR_LINE_BREAK.test(rule.selector)) return;
    rule.selector = flattenSelector(rule.selector);
    changed = true;
  });
  return changed ? root.toString() : css;
}
