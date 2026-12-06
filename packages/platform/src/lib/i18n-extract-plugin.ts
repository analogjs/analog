import { Plugin, ResolvedConfig } from 'vite';
import { createRequire } from 'node:module';
import { resolve, relative, dirname, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  statSync,
} from 'node:fs';
import MagicString from 'magic-string';
import { parseSync } from 'oxc-parser';

import { I18nOptions } from './options.js';

const FORMAT_EXTENSIONS: Record<string, string> = {
  json: '.json',
  xliff: '.xlf',
  xliff2: '.xlf',
  xmb: '.xmb',
};

/**
 * Vite plugin that extracts i18n messages from compiled JavaScript output.
 *
 * After the client build completes, this plugin scans all `.js` files in the
 * output directory for `$localize` tagged template literals and extracts the
 * message IDs and source text. It then writes the extracted messages to a
 * translation source file.
 *
 * Uses `@angular/localize/tools` MessageExtractor when available,
 * falling back to a regex-based extractor.
 */
export function i18nExtractPlugin(i18nOptions: I18nOptions): Plugin {
  let config: ResolvedConfig;
  let isSSRBuild = false;

  const extractConfig = i18nOptions.extract;
  if (!extractConfig) {
    return { name: 'analog-i18n-extract-noop' } as Plugin;
  }

  const format = extractConfig.format ?? 'json';

  return {
    name: 'analog-i18n-extract',
    apply: 'build',

    configResolved(resolvedConfig) {
      config = resolvedConfig;
      isSSRBuild = !!config.build.ssr;
    },

    async closeBundle() {
      // Only run on the client build, not SSR. With the Vite Environment API,
      // closeBundle also runs for server/nitro environments where top-level
      // config.build.ssr is false.
      const environment = (
        this as {
          environment?: {
            config: { consumer?: string; build: { outDir: string } };
          };
        }
      ).environment;
      if (
        isSSRBuild ||
        (environment && environment.config.consumer !== 'client')
      ) {
        return;
      }

      const outDir = resolve(
        config.root,
        environment?.config.build.outDir ?? config.build.outDir,
      );
      const jsFiles = collectJsFiles(outDir);
      const filesWithLocalize = jsFiles.filter((file) => {
        const content = readFileSync(file, 'utf-8');
        return content.includes('$localize');
      });

      if (filesWithLocalize.length === 0) {
        return;
      }

      let messages: ExtractedMessage[];

      try {
        messages = await extractWithLocalizeTools(
          filesWithLocalize,
          config.root,
        );
      } catch {
        // @angular/localize/tools not available, use regex fallback
        messages = extractWithRegex(filesWithLocalize);
      }

      if (messages.length === 0) {
        return;
      }

      const ext = FORMAT_EXTENSIONS[format] ?? '.json';
      const defaultOutFile = `src/i18n/messages${ext}`;
      const outFile = resolve(
        config.root,
        extractConfig.outFile ?? defaultOutFile,
      );

      mkdirSync(dirname(outFile), { recursive: true });

      const output = serializeMessages(
        messages,
        format,
        i18nOptions.defaultLocale,
      );
      writeFileSync(outFile, output, 'utf-8');

      console.log(
        `\n[@analogjs/platform] Extracted ${messages.length} i18n message(s) to ${outFile}\n`,
      );
    },
  };
}

export interface ExtractedMessage {
  id: string;
  text: string;
  description?: string;
}

/**
 * Extracts messages using @angular/localize/tools MessageExtractor.
 * Throws if the package cannot be resolved from the application root.
 *
 * `@angular/localize` is not a dependency of `@analogjs/platform`, so it is
 * resolved from `basePath` rather than via a bare import from this package
 * (which fails under strict pnpm node_modules layouts).
 */
export async function extractWithLocalizeTools(
  files: string[],
  basePath: string,
): Promise<ExtractedMessage[]> {
  const appRequire = createRequire(resolve(basePath, 'package.json'));
  const localizeTools = await import(
    /* @vite-ignore */ pathToFileURL(
      appRequire.resolve('@angular/localize/tools'),
    ).href
  );
  const { MessageExtractor } = localizeTools as {
    MessageExtractor: new (
      fs: unknown,
      logger: unknown,
      config: { basePath: string; useSourceMaps: boolean },
    ) => {
      extractMessages(
        filename: string,
      ): Array<{ id: string; text: string; description?: string }>;
    };
  };

  const fs = {
    readFile: (path: string) =>
      normalizeLocalizeTemplateArrays(path, readFileSync(path, 'utf-8')),
    readFileBuffer: (path: string) => readFileSync(path),
    relative: (from: string, to: string) => relative(from, to),
    resolve: (...paths: string[]) => resolve(...paths),
    exists: (path: string) => {
      try {
        statSync(path);
        return true;
      } catch {
        return false;
      }
    },
    dirname: (path: string) => dirname(path),
  };

  const logger = {
    debug: () => {
      /* noop */
    },
    info: () => {
      /* noop */
    },
    warn: (msg: string) => console.warn(msg),
    error: (msg: string) => console.error(msg),
    level: 0,
  };

  const extractor = new MessageExtractor(fs, logger, {
    basePath,
    useSourceMaps: false,
  });

  const messages: ExtractedMessage[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    let parsed: Array<{ id: string; text: string; description?: string }>;
    try {
      parsed = extractor.extractMessages(file);
    } catch (error) {
      console.warn(
        `[@analogjs/platform] Skipped i18n extraction for ${file}: ${error}`,
      );
      continue;
    }

    for (const msg of parsed) {
      if (!msg.id || seen.has(msg.id)) {
        continue;
      }
      seen.add(msg.id);
      messages.push({
        id: msg.id,
        text: msg.text,
        description: msg.description || undefined,
      });
    }
  }

  return messages;
}

/**
 * Rewrites no-substitution template literal elements inside downleveled
 * `$localize(...)` message-parts arrays back to string literals.
 *
 * Vite 8 / Rolldown's OXC minifier rewrites `[":@@id:text"]` inside template
 * helper calls to ``[`:@@id:text`]``, which Angular's `MessageExtractor`
 * rejects because it only accepts `StringLiteral` array elements.
 */
function normalizeLocalizeTemplateArrays(
  filename: string,
  code: string,
): string {
  if (!code.includes('$localize') || !code.includes('`')) {
    return code;
  }

  const parsed = parseSync(filename, code, { lang: 'js' });
  if (parsed.errors.length > 0) {
    return code;
  }

  let magic: MagicString | undefined;
  const rewritten = new Set<number>();
  const localizeArgs: unknown[] = [];
  const stack: unknown[] = [parsed.program];

  const pushChildren = (record: Record<string, unknown>, target: unknown[]) => {
    for (const value of Object.values(record)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item && typeof item === 'object' && 'type' in item) {
            target.push(item);
          }
        }
      } else if (value && typeof value === 'object' && 'type' in value) {
        target.push(value);
      }
    }
  };

  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') {
      continue;
    }

    const record = node as Record<string, unknown>;
    if (
      record['type'] === 'CallExpression' &&
      (record['callee'] as Record<string, unknown> | undefined)?.['type'] ===
        'Identifier' &&
      (record['callee'] as Record<string, unknown>)['name'] === '$localize' &&
      Array.isArray(record['arguments']) &&
      record['arguments'].length > 0
    ) {
      localizeArgs.push(record['arguments'][0]);
    }

    pushChildren(record, stack);
  }

  while (localizeArgs.length > 0) {
    const node = localizeArgs.pop();
    if (!node || typeof node !== 'object') {
      continue;
    }

    const record = node as Record<string, unknown>;
    if (
      record['type'] === 'ArrayExpression' &&
      Array.isArray(record['elements'])
    ) {
      for (const element of record['elements']) {
        if (!element || typeof element !== 'object') {
          continue;
        }
        const el = element as Record<string, unknown>;
        if (
          el['type'] === 'TemplateLiteral' &&
          Array.isArray(el['expressions']) &&
          el['expressions'].length === 0 &&
          Array.isArray(el['quasis']) &&
          el['quasis'].length === 1
        ) {
          const quasi = el['quasis'][0] as {
            value?: { cooked?: string | null };
          };
          const cooked = quasi?.value?.cooked;
          if (
            typeof cooked === 'string' &&
            typeof el['start'] === 'number' &&
            typeof el['end'] === 'number' &&
            !rewritten.has(el['start'])
          ) {
            rewritten.add(el['start']);
            magic ??= new MagicString(code);
            magic.overwrite(el['start'], el['end'], JSON.stringify(cooked));
          }
        }
      }
      continue;
    }

    pushChildren(record, localizeArgs);
  }

  return magic ? magic.toString() : code;
}

/**
 * Regex-based fallback extractor for when @angular/localize/tools is not available.
 *
 * Parses `$localize` tagged template literals to extract message IDs and text.
 * Handles the common forms:
 *   $localize`:@@messageId:text`
 *   $localize`:description@@messageId:text`
 *   $localize`text`
 */
export function extractWithRegex(files: string[]): ExtractedMessage[] {
  const messages: ExtractedMessage[] = [];
  const seen = new Set<string>();

  // Match $localize`...` or $localize(__makeTemplateObject([...], [...]))
  // The tagged template form: $localize`:[description@@]id:text`
  const taggedTemplateRegex = /\$localize\s*`([^`]*)`/g;

  // Match the metadata block: :[@description@@]id:
  const metadataRegex = /^:((?:([^@]*)@@)?([^:]*)):(.*)$/s;

  for (const file of files) {
    const content = readFileSync(file, 'utf-8');
    let match: RegExpExecArray | null;

    taggedTemplateRegex.lastIndex = 0;
    while ((match = taggedTemplateRegex.exec(content)) !== null) {
      const body = match[1];
      const metaMatch = metadataRegex.exec(body);

      let id: string;
      let text: string;
      let description: string | undefined;

      if (metaMatch) {
        description = metaMatch[2]?.trim() || undefined;
        id = metaMatch[3];
        text = metaMatch[4];
      } else {
        // No metadata block — use the text as both id and text
        text = body;
        id = body;
      }

      if (id && !seen.has(id)) {
        seen.add(id);
        messages.push({ id, text, description });
      }
    }
  }

  return messages;
}

/**
 * Serializes extracted messages into the specified format.
 */
export function serializeMessages(
  messages: ExtractedMessage[],
  format: string,
  sourceLocale: string,
): string {
  switch (format) {
    case 'xliff':
      return serializeXliff1(messages, sourceLocale);
    case 'xliff2':
      return serializeXliff2(messages, sourceLocale);
    case 'xmb':
      return serializeXmb(messages);
    case 'json':
    default:
      return serializeJson(messages);
  }
}

function serializeJson(messages: ExtractedMessage[]): string {
  const obj: Record<string, string> = {};
  for (const msg of messages) {
    obj[msg.id] = msg.text;
  }
  return JSON.stringify(obj, null, 2) + '\n';
}

function serializeXliff1(
  messages: ExtractedMessage[],
  sourceLocale: string,
): string {
  const units = messages
    .map((msg) => {
      const note = msg.description
        ? `\n        <note>${escapeXml(msg.description)}</note>`
        : '';
      return `      <trans-unit id="${escapeXml(msg.id)}" datatype="html">
        <source>${escapeXml(msg.text)}</source>${note}
      </trans-unit>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<xliff version="1.2" xmlns="urn:oasis:names:tc:xliff:document:1.2">
  <file source-language="${sourceLocale}" datatype="plaintext" original="ng2.template">
    <body>
${units}
    </body>
  </file>
</xliff>
`;
}

function serializeXliff2(
  messages: ExtractedMessage[],
  sourceLocale: string,
): string {
  const units = messages
    .map((msg) => {
      const notes = msg.description
        ? `\n        <notes><note>${escapeXml(msg.description)}</note></notes>`
        : '';
      return `      <unit id="${escapeXml(msg.id)}">${notes}
        <segment>
          <source>${escapeXml(msg.text)}</source>
        </segment>
      </unit>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<xliff version="2.0" xmlns="urn:oasis:names:tc:xliff:document:2.0" srcLang="${sourceLocale}">
  <file id="ngi18n" original="ng.template">
${units}
  </file>
</xliff>
`;
}

function serializeXmb(messages: ExtractedMessage[]): string {
  const msgs = messages
    .map((msg) => {
      const desc = msg.description
        ? ` desc="${escapeXml(msg.description)}"`
        : '';
      return `  <msg id="${escapeXml(msg.id)}"${desc}>${escapeXml(msg.text)}</msg>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE messagebundle [
<!ELEMENT messagebundle (msg)*>
<!ELEMENT msg (#PCDATA)>
<!ATTLIST msg id CDATA #REQUIRED>
<!ATTLIST msg desc CDATA #IMPLIED>
]>
<messagebundle>
${msgs}
</messagebundle>
`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Recursively collects all .js files from a directory.
 */
function collectJsFiles(dir: string): string[] {
  const files: string[] = [];

  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = resolve(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...collectJsFiles(fullPath));
      } else if (entry.isFile() && extname(entry.name) === '.js') {
        files.push(fullPath);
      }
    }
  } catch {
    // Directory doesn't exist yet (e.g., first build)
  }

  return files;
}
