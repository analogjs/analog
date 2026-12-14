import type { MarkedExtension, Token, Tokens } from 'marked';

type AdmonitionKind = 'tip' | 'info' | 'note' | 'warning' | 'caution';

const KIND_PATTERN =
  /^:::(tip|info|note|warning|caution)(?:[ \t]+([^\r\n]+))?[ \t]*\r?\n([\s\S]*?)\r?\n:::(?:\r?\n|$)/;

interface AdmonitionToken extends Tokens.Generic {
  type: 'admonition';
  raw: string;
  kind: AdmonitionKind;
  titleTokens?: Token[];
  tokens: Tokens.Generic[];
}

export const admonitionExtension: MarkedExtension = {
  extensions: [
    {
      name: 'admonition',
      level: 'block',
      start(src) {
        const i = src.indexOf('\n:::');
        return i === -1 ? (src.startsWith(':::') ? 0 : undefined) : i + 1;
      },
      tokenizer(src) {
        const match = KIND_PATTERN.exec(src);
        if (!match) return undefined;
        const [raw, kind, title, body] = match;
        const trimmedTitle = title?.trim();
        return {
          type: 'admonition',
          raw,
          kind: kind as AdmonitionKind,
          titleTokens: trimmedTitle
            ? this.lexer.inlineTokens(trimmedTitle)
            : undefined,
          tokens: this.lexer.blockTokens(body.trim(), []),
        } satisfies AdmonitionToken;
      },
      renderer(token) {
        const t = token as AdmonitionToken;
        const heading = t.titleTokens
          ? `<p class="admonition-title">${this.parser.parseInline(t.titleTokens)}</p>`
          : '';
        const inner = this.parser.parse(t.tokens);
        return `<aside class="admonition admonition-${t.kind}">${heading}${inner}</aside>`;
      },
    },
  ],
};
