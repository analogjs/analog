// Runs the real TypeScript strip, which fast-compile-plugin.spec.ts mocks.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizePath } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { fastCompilePlugin } from './fast-compile-plugin';

describe('fastCompilePlugin member decorators', () => {
  let root: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'analog-member-decorators-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  async function transform(
    code: string,
    options: { jit: boolean; useDefineForClassFields: boolean },
  ): Promise<string> {
    // Not named tsconfig.json, so only the plugin's own config can enable
    // the decorators: Vite discovers the nearest tsconfig.json by itself.
    const tsconfig = join(root, 'tsconfig.spec.json');
    writeFileSync(
      tsconfig,
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          experimentalDecorators: true,
          useDefineForClassFields: options.useDefineForClassFields,
        },
        files: [],
      }),
    );
    const plugin = fastCompilePlugin({
      tsconfigGetter: () => tsconfig,
      workspaceRoot: root,
      inlineStylesExtension: 'css',
      jit: options.jit,
      liveReload: false,
      isTest: true,
      isAstroIntegration: false,
    });
    await (plugin.config as any)({ root }, { command: 'build' });
    await (plugin.buildStart as any)();
    const hook = plugin.transform as any;
    const result = await (hook.handler ?? hook).call(
      { addWatchFile: () => undefined, resolve: async () => null },
      code,
      normalizePath(join(root, 'host.ts')),
    );
    return result.code;
  }

  const members = `
  @Tagged() public id = '1';
  @Returns('decorated') public run(): string { return 'plain'; }
}`;
  const componentClass = `import { Component } from '@angular/core';
import { Returns, Tagged } from './decorators';
@Component({ selector: 'app-host', template: '' })
export class Host {${members}`;
  const plainClass = `import { Returns, Tagged } from './decorators';
export class Host {${members}`;

  for (const jit of [true, false]) {
    for (const useDefineForClassFields of [true, false]) {
      for (const [kind, code] of [
        ['component', componentClass],
        ['plain class', plainClass],
      ]) {
        it(`applies them on a ${kind} (jit: ${jit}, useDefineForClassFields: ${useDefineForClassFields})`, async () => {
          const result = await transform(code, {
            jit,
            useDefineForClassFields,
          });

          expect(result).toMatch(
            /_decorate\(\[Tagged\(\)\], Host\.prototype, "id"/,
          );
          expect(result).toMatch(
            /_decorate\(\[Returns\(["']decorated["']\)\], Host\.prototype, "run"/,
          );
          expect(result).not.toMatch(/@(Tagged|Returns)/);
          expect(result).toMatch(/id = ["']1["']/);
        });
      }
    }
  }
});
