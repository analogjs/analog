import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createLspTypeChecker,
  resolveTypeChecker,
} from './lsp-type-checker.js';
import { NgpTypeChecker } from './ngp-type-checker.js';
import type { TypeCheckerOption } from './type-checker.js';

const root = resolve(import.meta.dirname, '../../../../..');
const tsconfig = resolve(root, 'apps/analog-app/tsconfig.app.json');
const pagesDir = resolve(root, 'apps/analog-app/src/app/pages');
const cartPath = resolve(pagesDir, 'cart.page.ts');
const searchPath = resolve(pagesDir, 'search.page.ts');

// NGP-style inline TCB: the block follows the class and source can follow the block
function inlineTcb(filePath: string, className: string, body: string) {
  const source = readFileSync(filePath, 'utf-8');
  return {
    source,
    tcb: `${source}\n/*tcb1*/\nfunction _tcb1(this: ${className}) {\n${body}\n}\n\nconst trailing: number = 'not a number';\n`,
  };
}

let checker: NgpTypeChecker | undefined;
afterEach(async () => {
  await checker?.close();
  checker = undefined;
  vi.unstubAllEnvs();
});

describe.each<TypeCheckerOption>(['tsgo', 'tsrs'])(
  'LspTypeChecker (%s)',
  (option) => {
    it('relocates inline TCBs without trailing source in build mode', async () => {
      checker = new NgpTypeChecker(tsconfig, option);
      const search = inlineTcb(searchPath, 'NewsletterComponent', '');
      const cart = inlineTcb(cartPath, 'CartComponent', '(this).missing;');
      checker.queueFile(searchPath, search.source, search.tcb);
      checker.queueFile(cartPath, cart.source, cart.tcb);

      const errors = await checker.flushQueue();
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain(`${cartPath} (template)`);
      expect(errors[0]).toContain("'missing'");
    });

    it('maps template errors to external template files', async () => {
      checker = new NgpTypeChecker(tsconfig, option);
      const templateFile = resolve(pagesDir, 'shipping/shipping.html');
      const footer = `/*ngp-tcb-template-sources:${JSON.stringify({ tcb1: { templateFile } })}*/`;
      const search = inlineTcb(searchPath, 'NewsletterComponent', '');
      const cart = inlineTcb(
        cartPath,
        'CartComponent',
        '(this).missing /*0,5*/;',
      );
      checker.queueFile(searchPath, search.source, search.tcb);
      checker.queueFile(cartPath, cart.source, `${cart.tcb}${footer}\n`);

      expect(await checker.flushQueue()).toEqual([
        expect.stringContaining(`${templateFile}:1:1 - error TS2339`),
      ]);
    });

    it('checks the in-memory TCB of a document opened after another', async () => {
      checker = new NgpTypeChecker(tsconfig, option);
      const search = inlineTcb(searchPath, 'NewsletterComponent', '');
      checker.queueFile(searchPath, search.source, search.tcb);
      await checker.flushQueue(true);

      const cart = inlineTcb(cartPath, 'CartComponent', '(this).missing;');
      checker.queueFile(cartPath, cart.source, cart.tcb);
      const errors = await checker.flushQueue(true);
      expect(errors).toHaveLength(1);
      expect(errors[0]).toContain("'missing'");
    });

    it.each(['copied', 'generated'] as const)(
      'preserves a source namespace binding with a %s TCB import',
      async (kind) => {
        const dir = realpathSync(
          mkdtempSync(resolve(tmpdir(), 'lsp-checker-')),
        );
        try {
          const config = resolve(dir, 'tsconfig.json');
          const app = resolve(dir, 'app.ts');
          writeFileSync(
            config,
            JSON.stringify({ compilerOptions: { strict: true } }),
          );
          writeFileSync(
            resolve(dir, 'source.ts'),
            'export type Value = number; export const read = (value: Value) => value;',
          );
          writeFileSync(
            resolve(dir, 'generated.ts'),
            'export type Value = string; export const read = (value: Value) => value;',
          );
          const source =
            "import * as i0 from './source';\nconst _i0 = 1;\nclass App { i0: i0.Value = _i0; }\n";
          writeFileSync(app, source);
          const header =
            kind === 'copied' ? source : "import * as i0 from './generated';\n";
          const value =
            kind === 'copied' ? '(this).i0' : '(this).i0.toString()';
          const tcb = `${header}/*tcb1*/\nfunction _tcb1(this: App) { const value: i0.Value = i0.read(${value}); }\n`;

          checker = new NgpTypeChecker(config, option);
          checker.queueFile(app, source, tcb);
          expect(await checker.flushQueue(true)).toEqual([]);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      },
    );

    it('follows the text and removal of in-memory files', async () => {
      const dir = realpathSync(mkdtempSync(resolve(tmpdir(), 'lsp-checker-')));
      try {
        writeFileSync(
          resolve(dir, 'tsconfig.json'),
          JSON.stringify({ compilerOptions: { strict: true, noEmit: true } }),
        );
        const dep = resolve(dir, 'dep.ts');
        const main = resolve(dir, 'main.ts');
        const mainSource =
          "import { value } from './dep';\nconst n: number = value;\n";
        writeFileSync(main, mainSource);
        const inMemory = new Map([[dep, 'export const value = 1;\n']]);
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option, {
          inMemoryFiles: () => inMemory,
          mapLocation: (location) => location,
        });
        checker.queueFile(main, mainSource);
        expect(await checker.flushQueue(true)).toEqual([]);

        inMemory.set(dep, "export const value = 'one';\n");
        checker.queueFile(main, mainSource);
        expect(await checker.flushQueue(true)).toEqual([
          expect.stringContaining('TS2322'),
        ]);

        inMemory.delete(dep);
        checker.queueFile(main, mainSource);
        expect(await checker.flushQueue(true)).toEqual([
          expect.stringContaining('TS2307'),
        ]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it.each([
      { depOpen: false, state: 'unopened' },
      { depOpen: true, state: 'open' },
    ])(
      'rechecks after an $state dependency changes on disk',
      async ({ depOpen }) => {
        const dir = realpathSync(
          mkdtempSync(resolve(tmpdir(), 'lsp-checker-')),
        );
        try {
          writeFileSync(
            resolve(dir, 'tsconfig.json'),
            JSON.stringify({ compilerOptions: { strict: true, noEmit: true } }),
          );
          const dep = resolve(dir, 'dep.ts');
          const main = resolve(dir, 'main.ts');
          const mainSource =
            "import { value } from './dep';\nconst n: number = value;\n";
          writeFileSync(dep, 'export const value = 1;\n');
          writeFileSync(main, mainSource);
          checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
          if (depOpen) checker.queueFile(dep, 'export const value = 1;\n');
          checker.queueFile(main, mainSource);
          expect(await checker.flushQueue(true)).toEqual([]);

          writeFileSync(dep, "export const value = 'one';\n");
          await checker.notifyFileChanged(dep, 'update');
          checker.queueFile(main, mainSource);
          expect(await checker.flushQueue(true)).toEqual([
            expect.stringContaining('TS2322'),
          ]);
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      },
    );

    it("relocates a generic directive's type constructor in build mode", async () => {
      const dir = realpathSync(mkdtempSync(resolve(tmpdir(), 'lsp-checker-')));
      try {
        writeFileSync(
          resolve(dir, 'tsconfig.json'),
          JSON.stringify({ compilerOptions: { strict: true, noEmit: true } }),
        );
        writeFileSync(
          resolve(dir, 'panel.ts'),
          'export class Panel<T> { value?: T; }\n',
        );
        const host = resolve(dir, 'host.ts');
        const hostSource = 'export class Host {}\n';
        writeFileSync(host, hostSource);
        const app = resolve(dir, 'app.ts');
        const appSource = 'export class App {}\n';
        writeFileSync(app, appSource);
        // NGP's TCB for a generic directive: the type constructor's annotation names the
        // directive through the TCB's import alias, so both the binding and the alias inside
        // its annotation are renamed when the block is relocated into the host document. The
        // block's `this: App` type (an exported class) is rewritten to the host's import too.
        const tcb = `${appSource}import * as i1 from './panel';\n/*tcb1*/\nconst _ctor1: <T = void>(init: Pick<i1.Panel<T>, 'value'>) => i1.Panel<T> = null!;\nfunction _tcb1(this: App) {\n  const _t1 = _ctor1({ value: 1 });\n  (this).missing;\n}\n`;
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
        checker.queueFile(
          host,
          hostSource,
          `${hostSource}/*tcb1*/\nfunction _tcb1(this: Host) {}\n`,
        );
        checker.queueFile(app, appSource, tcb);

        const errors = await checker.flushQueue();
        expect(errors).toHaveLength(1);
        expect(errors[0]).toContain(`${app} (template)`);
        expect(errors[0]).toContain("'missing'");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    // A component declared inside a function (a spec's `describe` callback) gets its TCB written
    // into that function: `tcbCode` is the whole source with the block interleaved, under NGP's
    // header and with the blank lines it adds around each block.
    function nestedComponentFile(dir: string, body: string) {
      const file = resolve(dir, 'nested.spec.ts');
      const source = [
        "import * as i0 from './helper';",
        '',
        'export function suite() {',
        '  class Nested {',
        '    label = i0.helper();',
        '  }',
        '  return Nested;',
        '}',
        "export const late: number = 'not a number';",
        '',
      ].join('\n');
      const tcb = [
        '/**',
        ` * TCB for ${file}`,
        ' * @generated',
        ' */',
        '',
        "import * as i0 from './helper';",
        '',
        'export function suite() {',
        '  class Nested {',
        '    label = i0.helper();',
        '  }',
        '',
        '/*tcb1*/',
        'function _tcb1(this: Nested) {',
        body,
        '}',
        '',
        '  return Nested;',
        '}',
        "export const late: number = 'not a number';",
        '',
      ].join('\n');
      writeFileSync(file, source);
      return { file, source, tcb };
    }

    function checkerDirectory() {
      const dir = realpathSync(mkdtempSync(resolve(tmpdir(), 'lsp-checker-')));
      writeFileSync(
        resolve(dir, 'tsconfig.json'),
        JSON.stringify({ compilerOptions: { strict: true, noEmit: true } }),
      );
      writeFileSync(
        resolve(dir, 'helper.ts'),
        "export const helper = () => 'label';\n",
      );
      const host = resolve(dir, 'host.ts');
      writeFileSync(host, 'export class Host {}\n');
      return { dir, host };
    }

    it.each([
      ['after another file', false],
      ['as the host document', true],
    ])(
      'checks a component declared inside a function %s, without duplicating its module',
      async (_label, first) => {
        const { dir, host } = checkerDirectory();
        try {
          const nested = nestedComponentFile(
            dir,
            '  "" + (this).label;\n  (this).missing;',
          );
          checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
          const queueHost = () =>
            checker!.queueFile(
              host,
              'export class Host {}\n',
              'export class Host {}\n/*tcb1*/\nfunction _tcb1(this: Host) {}\n',
            );
          if (!first) queueHost();
          checker.queueFile(nested.file, nested.source, nested.tcb);
          if (first) queueHost();

          const errors = await checker.flushQueue();
          // No TS2300 from a second copy of the module; the template error is the block's, and
          // the source error after the block keeps its own line (9) of the source.
          expect(errors).toEqual([
            expect.stringContaining(`${nested.file} (template): error TS2339`),
            expect.stringMatching(
              new RegExp(
                `${nested.file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:9:14 - error TS2322`,
              ),
            ),
          ]);
          expect(errors[0]).toContain("'missing'");
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      },
    );

    it('checks a nested block when the same file also has a top-level one', async () => {
      const { dir } = checkerDirectory();
      try {
        const file = resolve(dir, 'mixed.ts');
        const source =
          'export class Top {}\nexport function make() {\n  class Inner {}\n  return Inner;\n}\n';
        writeFileSync(file, source);
        const tcb =
          'export class Top {}\n/*tcb1*/\nfunction _tcb1(this: Top) {}\n\nexport function make() {\n  class Inner {}\n/*tcb2*/\nfunction _tcb2(this: Inner) {\n  (this).absent;\n}\n  return Inner;\n}\n';
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
        checker.queueFile(file, source, tcb);

        const errors = await checker.flushQueue();
        expect(errors).toEqual([
          expect.stringContaining(`${file} (template): error TS2339`),
        ]);
        expect(errors[0]).toContain("'absent'");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('does not take a source declaration named like a TCB local for a generated block', async () => {
      const { dir } = checkerDirectory();
      try {
        const file = resolve(dir, 'named.ts');
        // A source helper named `_ctor1`, inside a function: only the `tcbN` marker and its
        // `_tcbN` function are generated.
        const source =
          'export class App {}\nexport function helper() {\n  const _ctor1 = 1;\n  return _ctor1;\n}\n';
        writeFileSync(file, source);
        const tcb =
          'export class App {}\n\n/*tcb1*/\nfunction _tcb1(this: App) {\n  (this).missing;\n}\nexport function helper() {\n  const _ctor1 = 1;\n  return _ctor1;\n}\n';
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
        checker.queueFile(file, source, tcb);

        const errors = await checker.flushQueue();
        expect(errors).toEqual([
          expect.stringContaining(`${file} (template): error TS2339`),
        ]);
        expect(errors[0]).toContain("'missing'");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('checks a nested component whose block NGP inserts mid-line', async () => {
      const { dir } = checkerDirectory();
      try {
        const file = resolve(dir, 'shared-line.ts');
        // `class Inner {} return Inner;` on one line: NGP inserts the block after the class's
        // brace and the rest of the line follows the block's closing brace.
        const source =
          "export function make() {\n  class Inner { label = 'x'; } return Inner;\n}\nexport const late: number = 'not a number';\n";
        writeFileSync(file, source);
        const tcb =
          "export function make() {\n  class Inner { label = 'x'; }\n\n/*tcb1*/\nfunction _tcb1(this: Inner) {\n  \"\" + (this).label;\n  (this).missing;\n} return Inner;\n}\nexport const late: number = 'not a number';\n";
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
        checker.queueFile(file, source, tcb);

        const errors = await checker.flushQueue();
        // The template error is the block's; the source error keeps its own line (4) and
        // column (14) of the source; nothing is declared twice.
        expect(errors).toEqual([
          expect.stringContaining(`${file} (template): error TS2339`),
          expect.stringContaining(`${file}:4:14 - error TS2322`),
        ]);
        expect(errors[0]).toContain("'missing'");
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('checks the source unchanged when an inline TCB does not reproduce it', async () => {
      const { dir } = checkerDirectory();
      try {
        const file = resolve(dir, 'drifted.ts');
        const source =
          "export function make() {\n  class Inner {}\n  return Inner;\n}\nexport const late: number = 'not a number';\n";
        writeFileSync(file, source);
        // A TCB whose source text no longer matches the module (a stale compile): never the
        // module a second time, so no declaration is reported twice.
        const tcb =
          "export function make() {\n  class Inner { extra = 1; }\n\n/*tcb1*/\nfunction _tcb1(this: Inner) {\n}\n  return Inner;\n}\nexport const late: number = 'not a number';\n";
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
        checker.queueFile(file, source, tcb);

        const errors = await checker.flushQueue();
        // A second copy of the module would redeclare `make` (TS2393) and `late` (TS2451).
        expect(errors.filter((e) => /TS(2300|2393|2451)\b/.test(e))).toEqual(
          [],
        );
        // Only the module's own error: the nested block's `this: Inner` cannot resolve after the
        // module, so its template is left unchecked rather than reported as a false TS2304.
        expect(errors).toEqual([
          expect.stringContaining(`${file}:5:14 - error TS2322`),
        ]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    // A component with an external template: NGP hoists its `_pipeN` (and `_ctorN`) declarations
    // to module level ahead of the block's marker, and the block refers to them. Relocation into
    // the host must carry the declarations with the references it renames.
    it.each([
      ['after another file', false],
      ['as the host document', true],
    ])(
      "relocates a block's hoisted pipe declaration %s",
      async (_label, first) => {
        const { dir, host } = checkerDirectory();
        try {
          writeFileSync(
            resolve(dir, 'upper.pipe.ts'),
            'export class UpperPipe {\n  transform(value: unknown): string {\n    return String(value);\n  }\n}\n',
          );
          const app = resolve(dir, 'app.ts');
          const source = 'export class App {\n  label = 1;\n}\n';
          writeFileSync(app, source);
          const tcb = [
            '/**',
            ` * TCB for ${app}`,
            ' * @generated',
            ' */',
            '',
            "import * as i0 from './app';",
            "import * as i1 from './upper.pipe';",
            '',
            'var _pipe1 = null! as i1.UpperPipe;',
            '',
            '/*tcb1*/',
            'function _tcb1(this: i0.App) {',
            '  "" + (_pipe1.transform((this).label));',
            '  (this).missing;',
            '}',
            '',
          ].join('\n');
          checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
          const queueHost = () =>
            checker!.queueFile(
              host,
              'export class Host {}\n',
              'export class Host {}\n/*tcb1*/\nfunction _tcb1(this: Host) {}\n',
            );
          if (!first) queueHost();
          checker.queueFile(app, source, tcb);
          if (first) queueHost();

          const errors = await checker.flushQueue();
          // The template's own error only: no TS2304 for a renamed `_pipe1` left undeclared.
          expect(errors).toEqual([
            expect.stringContaining(`${app} (template): error TS2339`),
          ]);
          expect(errors[0]).toContain("'missing'");
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      },
    );

    it("reads the component's own private members, as ngtsc does", async () => {
      const dir = realpathSync(mkdtempSync(resolve(tmpdir(), 'lsp-checker-')));
      try {
        writeFileSync(
          resolve(dir, 'tsconfig.json'),
          JSON.stringify({ compilerOptions: { strict: true, noEmit: true } }),
        );
        const app = resolve(dir, 'app.ts');
        const source = 'export class App {\n  private secret = 1;\n}\n';
        writeFileSync(app, source);
        // `this.secret` and `(this).secret` are the template reading its own component; a
        // template reference to another instance (`other`) still may not reach a private member.
        const tcb = `${source}/*tcb1*/\nfunction _tcb1(this: App) {\n  this.secret;\n  (this).secret;\n  const other = null! as App;\n  other.secret;\n}\n`;
        checker = new NgpTypeChecker(resolve(dir, 'tsconfig.json'), option);
        checker.queueFile(app, source, tcb);

        expect(await checker.flushQueue(true)).toEqual([
          expect.stringMatching(/error TS2341: Property 'secret' is private/),
        ]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it.each([
      {
        name: 'parent tsconfig.json with no local tsconfig.json',
        appDir: 'app',
        extendsPath: '../tsconfig.json',
      },
      {
        name: 'sibling non-solution tsconfig.json',
        appDir: '.',
        extendsPath: './tsconfig.json',
      },
    ])(
      'uses the configured tsconfig over a $name',
      async ({ appDir, extendsPath }) => {
        const dir = realpathSync(
          mkdtempSync(resolve(tmpdir(), 'lsp-checker-')),
        );
        try {
          writeFileSync(
            resolve(dir, 'tsconfig.json'),
            JSON.stringify({ compilerOptions: { strict: true, noEmit: true } }),
          );
          const rootDir = resolve(dir, appDir);
          const srcDir = resolve(rootDir, 'src');
          mkdirSync(srcDir, { recursive: true });
          const appConfig = resolve(rootDir, 'tsconfig.app.json');
          writeFileSync(
            appConfig,
            JSON.stringify({
              extends: extendsPath,
              compilerOptions: {
                paths: { '#fixture/barrier': ['./src/barrier.ts'] },
              },
              include: ['src/**/*.ts'],
            }),
          );
          writeFileSync(
            resolve(srcDir, 'barrier.ts'),
            "export function controlBarrier(action: 'wait' | 'release') {\n  return action;\n}\n",
          );
          const page = resolve(srcDir, 'page.ts');
          const validSource =
            "import { controlBarrier } from '#fixture/barrier';\ncontrolBarrier('wait');\n";
          writeFileSync(page, validSource);

          checker = new NgpTypeChecker(appConfig, option);
          checker.queueFile(page, validSource);
          expect(await checker.flushQueue(true)).toEqual([]);

          const invalidSource =
            "import { controlBarrier } from '#fixture/barrier';\ncontrolBarrier('hold');\n";
          checker.queueFile(page, invalidSource);
          expect(await checker.flushQueue(true)).toEqual([
            expect.stringContaining('TS2345'),
          ]);
        } finally {
          await checker?.close();
          checker = undefined;
          rmSync(dir, { recursive: true, force: true });
        }
      },
    );
  },
);

describe('LspTypeChecker startup', () => {
  it('runs tsrs through its launcher', () => {
    expect(resolveTypeChecker(tsconfig, 'tsrs')).toEqual({
      command: process.execPath,
      args: [
        realpathSync(resolve(root, 'node_modules/tsrs/bin/tsrs')),
        '--lsp',
        '--stdio',
      ],
    });
  });

  it('rejects requests when the type checker cannot start', async () => {
    vi.stubEnv('TSNATIVE_BINARY_PATH', resolve(root, 'missing-checker'));
    checker = new NgpTypeChecker(tsconfig);
    checker.queueFile(cartPath, readFileSync(cartPath, 'utf-8'));
    await expect(checker.flushQueue()).rejects.toThrow('ENOENT');
    checker.queueFile(searchPath, readFileSync(searchPath, 'utf-8'));
    await expect(checker.flushQueue()).rejects.toThrow('ENOENT');
  });

  it('spawns a custom type checker command', async () => {
    checker = new NgpTypeChecker(tsconfig, {
      command: process.execPath,
      args: [resolve(root, 'node_modules/tsrs/bin/tsrs'), '--lsp', '--stdio'],
    });
    const cart = inlineTcb(cartPath, 'CartComponent', '(this).missing;');
    checker.queueFile(cartPath, cart.source, cart.tcb);
    const errors = await checker.flushQueue();
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("'missing'");
  });
});

it
  .skipIf(process.platform === 'win32')
  .each([
    'normal shutdown',
    'failed initialization',
    'ignored SIGTERM',
  ] as const)('waits for process exit after %s', async (mode) => {
  const dir = mkdtempSync(resolve(tmpdir(), 'lsp-shutdown-'));
  const pidFile = resolve(dir, 'pid');
  const options = {
    command: process.execPath,
    args: [
      '-e',
      `
        const fs = require('node:fs');
        fs.writeFileSync(process.argv[1], String(process.pid));
        process.on('SIGTERM', () => {
          if (process.argv[2] !== 'ignored SIGTERM') {
            setTimeout(() => process.exit(0), 50);
          }
        });
        process.stdin.once('data', () => {
          const response = JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            ...(process.argv[2] === 'failed initialization'
              ? { error: { code: -32603, message: 'Initialization failed' } }
              : { result: {} }),
          });
          process.stdout.write('Content-Length: ' + Buffer.byteLength(response) + '\\r\\n\\r\\n' + response);
        });
        process.stdin.resume();
      `,
      pidFile,
      mode,
    ],
  };

  try {
    const backend = createLspTypeChecker(tsconfig, options);
    if (mode === 'failed initialization') {
      await expect(backend).rejects.toThrow('Initialization failed');
    } else {
      await (await backend).close();
    }
    const pid = Number(readFileSync(pidFile, 'utf8'));
    expect(() => process.kill(pid, 0)).toThrow('ESRCH');
  } finally {
    try {
      const pid = Number(readFileSync(pidFile, 'utf8'));
      if (Number.isInteger(pid) && pid > 0) process.kill(pid, 'SIGKILL');
    } catch {
      // The process may already have exited. Preserve the test result.
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});
