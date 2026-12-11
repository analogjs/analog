import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as ts from 'typescript';
import type { Plugin } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const pkgDir = resolve(import.meta.dirname, '../..');
const tempBaseDir = resolve(pkgDir, '../../node_modules/.cache/analog-dts');
const sharedPluginsUrl = pathToFileURL(
  resolve(pkgDir, '../../tools/build/shared-plugins.ts'),
).href;

describe('vite-plugin-angular declarations with nodenext and skipLibCheck: false', () => {
  let outDir = '';

  beforeAll(async () => {
    mkdirSync(tempBaseDir, { recursive: true });
    outDir = mkdtempSync(join(tempBaseDir, 'vpa-'));

    const { oxcDtsPlugin } = (await import(
      /* @vite-ignore */ sharedPluginsUrl
    )) as { oxcDtsPlugin: (dir: string) => Plugin };
    const plugin = oxcDtsPlugin(pkgDir);
    const writeBundle =
      typeof plugin.writeBundle === 'function'
        ? plugin.writeBundle
        : plugin.writeBundle?.handler;

    if (!writeBundle) {
      throw new Error('oxcDtsPlugin is missing a writeBundle hook');
    }

    await writeBundle.call(
      {
        warn: () => undefined,
        error: (message: string | Error) => {
          throw typeof message === 'string' ? new Error(message) : message;
        },
      } as never,
      { dir: outDir } as never,
      {} as never,
    );
  });

  afterAll(() => {
    if (outDir) {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('strips @internal declarations, avoids importing @angular/compiler-cli, and emits .js relative specifiers', () => {
    const ngtscDts = readFileSync(
      join(outDir, 'src/lib/ngtsc-compile-plugin.d.ts'),
      'utf-8',
    );
    const pluginDts = readFileSync(
      join(outDir, 'src/lib/angular-vite-plugin.d.ts'),
      'utf-8',
    );
    const compilerPluginOptionsDts = readFileSync(
      join(outDir, 'src/lib/utils/compiler-plugin-options.d.ts'),
      'utf-8',
    );

    expect(ngtscDts).not.toMatch(/from\s+['"]@angular\/compiler-cli['"]/);
    expect(ngtscDts).not.toContain('getFileMetadata');
    expect(pluginDts).not.toContain('getFileMetadata');
    expect(compilerPluginOptionsDts).toContain('./source-file-cache.js');
  });

  it('typechecks cleanly under nodenext with strict: true and skipLibCheck: false', () => {
    const consumerFile = join(outDir, 'consumer.mts');

    writeFileSync(
      consumerFile,
      [
        "import angular, { type PluginOptions } from './src/index.js';",
        "import type { CompilerPluginOptions } from './src/lib/utils/compiler-plugin-options.js';",
        "import { createHotUpdateBatcher } from './src/lib/hot-update-batch.js';",
        "import { elideTypeOnlyImportsMagicString } from './src/lib/compiler/type-elision.js';",
        'export const plugins = angular({ jit: false } satisfies PluginOptions);',
        'export type { CompilerPluginOptions };',
        'export { createHotUpdateBatcher, elideTypeOnlyImportsMagicString };',
      ].join('\n'),
    );

    const program = ts.createProgram([consumerFile], {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      strict: true,
      skipLibCheck: false,
      noEmit: true,
      types: ['node'],
    });

    const diagnostics = ts
      .getPreEmitDiagnostics(program)
      .map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'),
      );

    expect(diagnostics).toEqual([]);
  }, 90_000);
});
