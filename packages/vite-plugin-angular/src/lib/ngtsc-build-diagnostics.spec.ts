import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build, normalizePath } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { angular } from './angular-vite-plugin';

describe('ngtsc diagnostics during vite build', () => {
  let root: string;

  beforeEach(() => {
    // The plugin switches to its test-runner behavior when these are set.
    vi.stubEnv('VITEST', '');
    vi.stubEnv('NODE_ENV', 'production');

    // Inside the workspace so that `@angular/core` resolves.
    const tmpBase = resolve(__dirname, '../../../../tmp');
    mkdirSync(tmpBase, { recursive: true });
    root = normalizePath(mkdtempSync(join(tmpBase, 'ngtsc-diagnostics-')));
    writeFileSync(
      join(root, 'tsconfig.app.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'es2022',
          module: 'es2022',
          moduleResolution: 'bundler',
          strict: true,
          skipLibCheck: true,
          experimentalDecorators: true,
        },
        angularCompilerOptions: { strictTemplates: true },
        files: ['main.ts'],
      }),
    );
    writeFileSync(
      join(root, 'main.ts'),
      `
        import { Component, input } from '@angular/core';

        @Component({ selector: 'app-child', template: '{{ flag() }}' })
        export class ChildComponent {
          readonly flag = input.required<boolean>();
        }

        @Component({
          selector: 'app-root',
          imports: [ChildComponent],
          template: '<app-child [flag]="123" />',
        })
        export class AppComponent {}
      `,
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  });

  const buildApp = (disableTypeChecking?: boolean) =>
    build({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [
        angular({
          tsconfig: `${root}/tsconfig.app.json`,
          disableTypeChecking,
        }),
      ],
      build: {
        write: false,
        lib: { entry: `${root}/main.ts`, formats: ['es'] },
        rollupOptions: { external: [/^@angular\//] },
      },
    });

  it('fails on a template type error when type checking is on', async () => {
    await expect(buildApp(false)).rejects.toThrow(
      "Type 'number' is not assignable to type 'boolean'",
    );
  }, 60_000);

  it('does not report type errors by default', async () => {
    const output = await buildApp();
    // Guards against a build that passes because Angular never compiled.
    expect(JSON.stringify(output)).toContain('ɵɵdefineComponent');
  }, 60_000);
});
