import { encapsulateStyle } from '@angular/compiler';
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

  it('preserves comments inside selectors while collapsing surrounding line breaks', () => {
    expect(
      normalizeSelectorWhitespace('.a /* keep\nme */\n  > .b { color: red; }'),
    ).toBe('.a /* keep\nme */ > .b { color: red; }');

    const onlyCommentNewline = '.a /* line1\nline2 */ > .b { color: red; }';
    expect(normalizeSelectorWhitespace(onlyCommentNewline)).toBe(
      onlyCommentNewline,
    );
  });

  it('preserves escaped delimiters in selectors such as Tailwind arbitrary variants', () => {
    expect(
      normalizeSelectorWhitespace(
        '.\\[\\&\\>svg\\]\\:size-4\n  > svg { width: 1rem; }',
      ),
    ).toBe('.\\[\\&\\>svg\\]\\:size-4 > svg { width: 1rem; }');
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

  it('normalizes nested rules following url(data:...;...) declarations', () => {
    const css = [
      '.card {',
      '  background: url(data:image/svg+xml;utf8,<svg></svg>);',
      '  &',
      '    > .child { color: red; }',
      '}',
    ].join('\n');
    expect(normalizeSelectorWhitespace(css)).toBe(
      [
        '.card {',
        '  background: url(data:image/svg+xml;utf8,<svg></svg>);',
        '  & > .child { color: red; }',
        '}',
      ].join('\n'),
    );
  });

  it('skips custom property block values while normalizing later rules', () => {
    const withSemicolon = [
      '.a {',
      '  --theme: {',
      '    .inside',
      '      > .untouched { color: red; }',
      '  };',
      '  &',
      '    > .after { color: blue; }',
      '}',
    ].join('\n');
    expect(normalizeSelectorWhitespace(withSemicolon)).toBe(
      [
        '.a {',
        '  --theme: {',
        '    .inside',
        '      > .untouched { color: red; }',
        '  };',
        '  & > .after { color: blue; }',
        '}',
      ].join('\n'),
    );

    const withoutSemicolon = [
      '.a {',
      '  --theme: {',
      '    .inside',
      '      > .untouched { color: red; }',
      '  }',
      '}',
      '.after',
      '  > .b { color: green; }',
    ].join('\n');
    expect(normalizeSelectorWhitespace(withoutSemicolon)).toBe(
      [
        '.a {',
        '  --theme: {',
        '    .inside',
        '      > .untouched { color: red; }',
        '  }',
        '}',
        '.after > .b { color: green; }',
      ].join('\n'),
    );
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
    expect(normalizeSelectorWhitespace(css)).toBe(
      [
        ':host > .a {}',
        ':host-context(.dark) .b {}',
        '::ng-deep .c {}',
        '.d >>> .e {}',
        '.f /deep/ .g {}',
        '.parent {\n  & > .child { color: red; }\n}',
      ].join('\n'),
    );
  });

  it('returns malformed CSS unchanged', () => {
    const cases = [
      '.a\n > .b { color: red;',
      '.a\n > .b { color: red; } }',
      '.a\n > .b { /* unclosed comment }',
      '.a\n > .b { content: "unclosed; }',
    ];
    for (const css of cases) {
      expect(normalizeSelectorWhitespace(css)).toBe(css);
    }
  });
});
