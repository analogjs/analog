import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import type { ResolvedConfig } from 'vite';
import {
  i18nExtractPlugin,
  extractWithLocalizeTools,
  extractWithRegex,
  serializeMessages,
  ExtractedMessage,
} from './i18n-extract-plugin.js';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  rmSync,
} from 'node:fs';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';

describe('extractWithRegex', () => {
  const tmpDir = resolve(tmpdir(), 'analog-i18n-test-' + Date.now());

  function createTempFile(name: string, content: string): string {
    mkdirSync(tmpDir, { recursive: true });
    const filePath = resolve(tmpDir, name);
    writeFileSync(filePath, content, 'utf-8');
    return filePath;
  }

  afterAll(() => {
    try {
      rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Cleanup best-effort
    }
  });

  it('should extract messages with id and text', () => {
    const file = createTempFile(
      'test1.js',
      'const msg = $localize`:@@greeting:Hello`;',
    );

    const messages = extractWithRegex([file]);

    expect(messages).toEqual([
      { id: 'greeting', text: 'Hello', description: undefined },
    ]);
  });

  it('should extract messages with description, id, and text', () => {
    const file = createTempFile(
      'test2.js',
      'const msg = $localize`:A friendly greeting@@greeting:Hello`;',
    );

    const messages = extractWithRegex([file]);

    expect(messages).toEqual([
      {
        id: 'greeting',
        text: 'Hello',
        description: 'A friendly greeting',
      },
    ]);
  });

  it('should extract messages without metadata', () => {
    const file = createTempFile(
      'test3.js',
      'const msg = $localize`Hello World`;',
    );

    const messages = extractWithRegex([file]);

    expect(messages).toEqual([
      { id: 'Hello World', text: 'Hello World', description: undefined },
    ]);
  });

  it('should extract multiple messages from a single file', () => {
    const file = createTempFile(
      'test4.js',
      `
      const a = $localize\`:@@hello:Hello\`;
      const b = $localize\`:@@goodbye:Goodbye\`;
    `,
    );

    const messages = extractWithRegex([file]);

    expect(messages).toHaveLength(2);
    expect(messages[0].id).toBe('hello');
    expect(messages[1].id).toBe('goodbye');
  });

  it('should deduplicate messages by id', () => {
    const file = createTempFile(
      'test5.js',
      `
      const a = $localize\`:@@greeting:Hello\`;
      const b = $localize\`:@@greeting:Hello\`;
    `,
    );

    const messages = extractWithRegex([file]);

    expect(messages).toHaveLength(1);
  });

  it('should extract from multiple files', () => {
    const file1 = createTempFile(
      'test6a.js',
      'const a = $localize`:@@hello:Hello`;',
    );
    const file2 = createTempFile(
      'test6b.js',
      'const b = $localize`:@@goodbye:Goodbye`;',
    );

    const messages = extractWithRegex([file1, file2]);

    expect(messages).toHaveLength(2);
  });

  it('should return empty array for files without $localize', () => {
    const file = createTempFile('test7.js', 'const msg = "Hello";');

    const messages = extractWithRegex([file]);

    expect(messages).toEqual([]);
  });
});

const workspaceRoot = resolve(import.meta.dirname, '../../../..');

describe('extractWithLocalizeTools', { timeout: 20_000 }, () => {
  const tempDirs: string[] = [];

  function makeTempDir(): string {
    const dir = mkdtempSync(resolve(tmpdir(), 'analog-i18n-tools-'));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });

  it('extracts tagged templates, downleveled $localize calls, and deduplicates by id', async () => {
    const dir = makeTempDir();
    const file1 = resolve(dir, 'main.js');
    const file2 = resolve(dir, 'chunk.js');

    writeFileSync(
      file1,
      [
        'const a = $localize`:site header@@greeting:Hello`;',
        'const b = $localize`:@@farewell:Goodbye`;',
        // Downleveled template literal emitted by fastCompile / TypeScript
        'const c = $localize(((t,r)=>(Object.defineProperty(t,"raw",{value:r}),t))([":@@welcome:Welcome ", "!"],[":@@welcome:Welcome ", "!"]), "world");',
      ].join('\n'),
      'utf-8',
    );
    writeFileSync(
      file2,
      'const dup = $localize`:site header@@greeting:Hello`;\n',
      'utf-8',
    );

    const messages = await extractWithLocalizeTools(
      [file1, file2],
      workspaceRoot,
    );

    expect(messages).toEqual([
      { id: 'greeting', text: 'Hello', description: 'site header' },
      { id: 'farewell', text: 'Goodbye', description: undefined },
      { id: 'welcome', text: 'Welcome {$PH}!', description: undefined },
    ]);
  });

  it('extracts OXC-minified downleveled $localize calls with template-literal array elements', async () => {
    const dir = makeTempDir();
    const file = resolve(dir, 'minified.js');

    writeFileSync(
      file,
      [
        'const e=$localize(((e,t)=>(Object.defineProperty(e,"raw",{value:t}),e))([`:@@tpl:From "template"`],[`:@@tpl:From "template"`]));',
        'const t=$localize(((e,t)=>(Object.defineProperty(e,"raw",{value:t}),e))([`:@@welcome:Welcome `,`!`],[`:@@welcome:Welcome `,`!`]),globalThis.name);',
        'const n=$localize(((e,t)=>(Object.defineProperty(e,"raw",{value:t}),e))([`:@@multi:Line 1\nLine 2`],[`:@@multi:Line 1\\nLine 2`]));',
      ].join('\n'),
      'utf-8',
    );

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const messages = await extractWithLocalizeTools([file], workspaceRoot);

    expect(warnSpy).not.toHaveBeenCalled();
    expect(messages).toEqual([
      { id: 'tpl', text: 'From "template"', description: undefined },
      { id: 'welcome', text: 'Welcome {$PH}!', description: undefined },
      { id: 'multi', text: 'Line 1\nLine 2', description: undefined },
    ]);
  });

  it('warns and continues when a file cannot be parsed', async () => {
    const dir = makeTempDir();
    const brokenFile = resolve(dir, 'broken.js');
    const validFile = resolve(dir, 'valid.js');

    writeFileSync(brokenFile, 'const x = $localize`unterminated', 'utf-8');
    writeFileSync(
      validFile,
      'const ok = $localize`:@@ok:Still works`;',
      'utf-8',
    );

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const messages = await extractWithLocalizeTools(
      [brokenFile, validFile],
      workspaceRoot,
    );

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining(`Skipped i18n extraction for ${brokenFile}`),
    );
    expect(messages).toEqual([
      { id: 'ok', text: 'Still works', description: undefined },
    ]);
  });
});

describe('i18nExtractPlugin', { timeout: 20_000 }, () => {
  const tempDirs: string[] = [];

  function makeTempDir(): string {
    const dir = mkdtempSync(resolve(tmpdir(), 'analog-i18n-plugin-'));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });

  async function runCloseBundle(
    plugin: ReturnType<typeof i18nExtractPlugin>,
    resolvedConfig: Partial<ResolvedConfig>,
    context: Record<string, unknown> = {},
  ): Promise<void> {
    const configResolved = plugin.configResolved as (
      config: ResolvedConfig,
    ) => void;
    const closeBundle = plugin.closeBundle as (
      this: Record<string, unknown>,
    ) => Promise<void>;

    configResolved(resolvedConfig as ResolvedConfig);
    await closeBundle.call(context);
  }

  it('skips non-client Vite environments even when top-level build.ssr is false', async () => {
    const dir = makeTempDir();
    const serverOutDir = resolve(dir, 'dist/server');
    const outFile = resolve(dir, 'src/i18n/messages.json');
    mkdirSync(serverOutDir, { recursive: true });
    writeFileSync(
      resolve(serverOutDir, 'entry.js'),
      'const a = $localize`:@@greeting:Hello`;',
      'utf-8',
    );

    const plugin = i18nExtractPlugin({
      defaultLocale: 'en',
      locales: ['en', 'fr'],
      extract: { format: 'json', outFile },
    });

    await runCloseBundle(
      plugin,
      { root: dir, build: { ssr: false, outDir: serverOutDir } as any },
      {
        environment: {
          config: { consumer: 'server', build: { outDir: serverOutDir } },
        },
      },
    );

    expect(existsSync(outFile)).toBe(false);
  });

  it('skips legacy SSR builds when no environment is present', async () => {
    const dir = makeTempDir();
    const ssrOutDir = resolve(dir, 'dist/ssr');
    const outFile = resolve(dir, 'src/i18n/messages.json');
    mkdirSync(ssrOutDir, { recursive: true });
    writeFileSync(
      resolve(ssrOutDir, 'entry.js'),
      'const a = $localize`:@@greeting:Hello`;',
      'utf-8',
    );

    const plugin = i18nExtractPlugin({
      defaultLocale: 'en',
      locales: ['en', 'fr'],
      extract: { format: 'json', outFile },
    });

    await runCloseBundle(plugin, {
      root: dir,
      build: { ssr: true, outDir: ssrOutDir } as any,
    });

    expect(existsSync(outFile)).toBe(false);
  });

  it('reads from client environment outDir and extracts via @angular/localize/tools', async () => {
    const dir = makeTempDir();
    const topLevelOutDir = resolve(dir, 'dist/unused');
    const clientOutDir = resolve(dir, 'dist/client');
    const outFile = resolve(dir, 'messages.json');
    mkdirSync(clientOutDir, { recursive: true });
    writeFileSync(
      resolve(clientOutDir, 'main.js'),
      // Downleveled $localize call only parsed by @angular/localize/tools
      'const c = $localize(((t,r)=>(Object.defineProperty(t,"raw",{value:r}),t))([":@@tpl:From template"],[":@@tpl:From template"]));',
      'utf-8',
    );

    vi.spyOn(console, 'log').mockImplementation(() => {});

    const plugin = i18nExtractPlugin({
      defaultLocale: 'en',
      locales: ['en', 'fr'],
      extract: { format: 'json', outFile },
    });

    await runCloseBundle(
      plugin,
      {
        root: workspaceRoot,
        build: { ssr: false, outDir: topLevelOutDir } as any,
      },
      {
        environment: {
          config: { consumer: 'client', build: { outDir: clientOutDir } },
        },
      },
    );

    expect(JSON.parse(readFileSync(outFile, 'utf-8'))).toEqual({
      tpl: 'From template',
    });
  });

  it('falls back to regex extraction when @angular/localize/tools is unavailable from root', async () => {
    const dir = makeTempDir();
    const clientOutDir = resolve(dir, 'dist/client');
    const outFile = resolve(dir, 'messages.json');
    mkdirSync(clientOutDir, { recursive: true });
    writeFileSync(
      resolve(clientOutDir, 'main.js'),
      'const a = $localize`:@@fallback:Regex fallback`;',
      'utf-8',
    );

    vi.spyOn(console, 'log').mockImplementation(() => {});

    const plugin = i18nExtractPlugin({
      defaultLocale: 'en',
      locales: ['en', 'fr'],
      extract: { format: 'json', outFile },
    });

    await runCloseBundle(
      plugin,
      { root: dir, build: { ssr: false, outDir: clientOutDir } as any },
      {
        environment: {
          config: { consumer: 'client', build: { outDir: clientOutDir } },
        },
      },
    );

    expect(JSON.parse(readFileSync(outFile, 'utf-8'))).toEqual({
      fallback: 'Regex fallback',
    });
  });
});

describe('serializeMessages', () => {
  const messages: ExtractedMessage[] = [
    { id: 'greeting', text: 'Hello', description: 'A greeting' },
    { id: 'farewell', text: 'Goodbye' },
  ];

  it('should serialize to JSON', () => {
    const output = serializeMessages(messages, 'json', 'en');
    const parsed = JSON.parse(output);

    expect(parsed).toEqual({
      greeting: 'Hello',
      farewell: 'Goodbye',
    });
  });

  it('should serialize to XLIFF 1.2', () => {
    const output = serializeMessages(messages, 'xliff', 'en');

    expect(output).toContain('xliff version="1.2"');
    expect(output).toContain('source-language="en"');
    expect(output).toContain('trans-unit id="greeting"');
    expect(output).toContain('<source>Hello</source>');
    expect(output).toContain('<note>A greeting</note>');
    expect(output).toContain('trans-unit id="farewell"');
  });

  it('should serialize to XLIFF 2.0', () => {
    const output = serializeMessages(messages, 'xliff2', 'en');

    expect(output).toContain('xliff version="2.0"');
    expect(output).toContain('srcLang="en"');
    expect(output).toContain('unit id="greeting"');
    expect(output).toContain('<source>Hello</source>');
    expect(output).toContain('<note>A greeting</note>');
  });

  it('should serialize to XMB', () => {
    const output = serializeMessages(messages, 'xmb', 'en');

    expect(output).toContain('<messagebundle>');
    expect(output).toContain('msg id="greeting"');
    expect(output).toContain('desc="A greeting"');
    expect(output).toContain('>Hello</msg>');
    expect(output).toContain('msg id="farewell"');
  });

  it('should escape XML special characters', () => {
    const msgs: ExtractedMessage[] = [
      { id: 'html', text: '<b>Bold & "quoted"</b>' },
    ];
    const output = serializeMessages(msgs, 'xliff', 'en');

    expect(output).toContain(
      '&lt;b&gt;Bold &amp; &quot;quoted&quot;&lt;/b&gt;',
    );
  });
});
