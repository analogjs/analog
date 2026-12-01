import {
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { build, normalizePath } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { angular } from '../angular-vite-plugin.js';
import { LspTypeChecker } from './lsp-type-checker.js';
import { TsrsApiTypeChecker } from './tsrs-api-type-checker.js';
import type { TypeCheckerHost } from './type-checker.js';

const workspace = resolve(import.meta.dirname, '../../../../..');

describe('tsrs Node API diagnostic parity', () => {
  let root: string;
  let tsconfig: string;

  beforeEach(() => {
    root = realpathSync(mkdtempSync(resolve(tmpdir(), 'analog-tsrs-')));
    tsconfig = resolve(root, 'tsconfig.json');
    writeFileSync(
      tsconfig,
      JSON.stringify({
        compilerOptions: {
          module: 'esnext',
          moduleResolution: 'bundler',
          target: 'es2022',
          strict: true,
          skipLibCheck: true,
          noUnusedLocals: true,
          noImplicitReturns: true,
          noFallthroughCasesInSwitch: true,
          types: [],
        },
        angularCompilerOptions: { strictTemplates: true },
      }),
    );
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('reports identical build diagnostics for a template and a chained TypeScript error', async () => {
    symlinkSync(
      resolve(workspace, 'node_modules'),
      resolve(root, 'node_modules'),
      'junction',
    );
    const app = resolve(root, 'app.ts');
    const template = resolve(root, 'app.html');
    const handler = resolve(root, 'handler.ts');
    writeFileSync(template, '<p>{{ missing }}</p>');
    writeFileSync(
      app,
      `import { Component } from '@angular/core';
import { handler } from './handler';

@Component({ selector: 'app-root', templateUrl: './app.html' })
export class App {
  readonly handler = handler;
}
`,
    );
    writeFileSync(
      handler,
      `const unused = 1;
export const handler: (value: string) => void = (value: number) => {};
export function partialReturn(value: boolean) {
  if (value) return 1;
}
export function fallsThrough(value: number) {
  switch (value) {
    case 0: value++;
    case 1: break;
  }
}
const a = 1, b = 2;
const { a: x, b: y } = { a: 1, b: 2 };
`,
    );

    async function diagnostics(typeChecker: 'tsrs' | 'tsrs-api') {
      try {
        await build({
          configFile: false,
          root,
          logLevel: 'silent',
          plugins: angular({
            compilation: 'ngp',
            disableTypeChecking: false,
            jit: false,
            tsconfig,
            typeChecker,
          }),
          build: {
            write: false,
            lib: { entry: app, formats: ['es'] },
            rollupOptions: { external: ['@angular/core'] },
          },
        });
      } catch (error) {
        if (error instanceof Error) {
          // Rolldown can append the plugin hook's async stack to the message.
          return normalizePath(error.message.split('\n    at ')[0]);
        }
        throw error;
      }
      throw new Error(`Expected build diagnostics from ${typeChecker}`);
    }

    const lsp = await diagnostics('tsrs');
    const api = await diagnostics('tsrs-api');
    expect(lsp).toContain(
      `${normalizePath(template)}:1:7 - error TS2339: Property 'missing' does not exist on type 'App'.`,
    );
    expect(lsp).toContain(
      `${normalizePath(handler)}:2:14 - error TS2322: Type '(value: number) => void' is not assignable to type '(value: string) => void'.\n` +
        "  Types of parameters 'value' and 'value' are incompatible.\n" +
        "    Type 'string' is not assignable to type 'number'.",
    );
    expect(lsp).not.toMatch(/TS(?:6133|7029|7030)/);
    expect(lsp).toContain(
      'error TS6198: All destructured elements are unused.',
    );
    expect(lsp).toContain('error TS6199: All variables are unused.');
    expect(api).toBe(lsp);
  }, 20_000);

  it('reports identical diagnostics as an overlay changes and is removed', async () => {
    const main = resolve(root, 'main.ts');
    const dep = resolve(root, 'dep.ts');
    const source =
      "import { value } from './dep';\nexport const count: number = value;\n";
    writeFileSync(main, source);
    async function diagnostics(transport: 'lsp' | 'api') {
      const files = new Map([[dep, 'export const value = 2;\n']]);
      const host: TypeCheckerHost = {
        inMemoryFiles: () => files,
        mapLocation: (location) => location,
      };
      writeFileSync(dep, 'export const value = 1;\n');
      const checker =
        transport === 'lsp'
          ? new LspTypeChecker(tsconfig, 'tsrs', host)
          : new TsrsApiTypeChecker(tsconfig, host);
      try {
        checker.queueFile(main, source);
        const initial = await checker.flushQueue(true);
        files.set(dep, "export const value = 'changed';\n");
        checker.queueFile(main, source);
        const changed = await checker.flushQueue(true);
        files.delete(dep);
        checker.queueFile(main, source);
        const removed = await checker.flushQueue(true);
        writeFileSync(dep, "export const value = 'changed on disk';\n");
        checker.notifyFileChanged(dep, 2);
        checker.queueFile(main, source);
        const diskChanged = await checker.flushQueue(true);
        return { initial, changed, removed, diskChanged };
      } finally {
        checker.close();
      }
    }

    const lsp = await diagnostics('lsp');
    const error = `${main}:2:14 - error TS2322: Type 'string' is not assignable to type 'number'.`;
    expect(lsp).toEqual({
      initial: [],
      changed: [error],
      removed: [],
      diskChanged: [error],
    });
    expect(await diagnostics('api')).toEqual(lsp);
  });
});
