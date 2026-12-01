import { encapsulateStyle } from '@angular/compiler';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { normalizeSelectorWhitespace } from './normalize-selector-whitespace.js';

const COMPONENT_ID = 'c123';

describe('normalizeSelectorWhitespace', () => {
  it('keeps a child combinator that spans a line break a child combinator after encapsulation', () => {
    const multiline = '.a\n  > .b { color: red; }';
    const oneLine = '.a > .b { color: red; }';

    // Counterexample: ShadowCss scopes the unnormalized selector as a descendant selector.
    expect(encapsulateStyle(multiline, COMPONENT_ID)).not.toBe(
      encapsulateStyle(oneLine, COMPONENT_ID),
    );
    expect(
      encapsulateStyle(normalizeSelectorWhitespace(multiline), COMPONENT_ID),
    ).toBe(encapsulateStyle(oneLine, COMPONENT_ID));
  });

  it('keeps runs of plain spaces in a selector as written', () => {
    expect(normalizeSelectorWhitespace('.a   >\n .b {}')).toBe('.a   > .b {}');
  });

  it('returns CSS without line breaks in selectors as the same string', () => {
    const css = ':host { display: block; }\n.a > .b {\n  color: red;\n}\n';
    expect(normalizeSelectorWhitespace(css)).toBe(css);
  });

  it('collapses runs of \\n, \\r, \\t and \\f in selectors to one space', () => {
    expect(normalizeSelectorWhitespace('.a\r\n.b,\t.c\f.d {}')).toBe(
      '.a .b, .c .d {}',
    );
  });

  it('leaves quoted strings and escapes in a selector as written', () => {
    expect(normalizeSelectorWhitespace('.a\n[title="x\ty"] > .b\\9 {}')).toBe(
      '.a [title="x\ty"] > .b\\9 {}',
    );
    expect(normalizeSelectorWhitespace(".a\n[title='x\ty'] .c {}")).toBe(
      ".a [title='x\ty'] .c {}",
    );
  });

  it('does not touch declarations, comments or at-rule params', () => {
    const css =
      '/* a\n b */\n@media (min-width:\n  1px) {\n  .a\n  > .b { content: "x\ty"; grid-template-areas:\n    "a" "b"; }\n}';
    const out = normalizeSelectorWhitespace(css);
    expect(out).toContain('/* a\n b */');
    expect(out).toContain('@media (min-width:\n  1px)');
    expect(out).toContain('content: "x\ty"');
    expect(out).toContain('grid-template-areas:\n    "a" "b"');
    expect(out).toContain('.a > .b {');
  });

  it('keeps every rule of Angular-specific and nested selectors', () => {
    const css = [
      ':host\n  > .a {}',
      ':host-context(.dark)\n  .b {}',
      '::ng-deep\n  .c {}',
      '.d\n  >>> .e {}',
      '.f\n  /deep/ .g {}',
      '.parent {\n  &\n    > .child { color: red; }\n}',
    ].join('\n');
    const out = normalizeSelectorWhitespace(css);
    const selectors: string[] = [];
    postcss.parse(out).walkRules((rule) => {
      selectors.push(rule.selector);
    });
    expect(selectors).toEqual([
      ':host > .a',
      ':host-context(.dark) .b',
      '::ng-deep .c',
      '.d >>> .e',
      '.f /deep/ .g',
      '.parent',
      '& > .child',
    ]);
  });

  it('returns CSS postcss cannot parse unchanged', () => {
    const css = '.a\n > .b { color: red;';
    expect(normalizeSelectorWhitespace(css)).toBe(css);
  });
});
