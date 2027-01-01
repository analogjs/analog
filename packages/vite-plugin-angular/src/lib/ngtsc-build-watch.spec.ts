import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { normalizePath, resolveConfig, type InlineConfig } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { angular, type PluginOptions } from './angular-vite-plugin';
import { releaseCssPreprocessorWorkers } from './utils/css-preprocessor-workers';

const require = createRequire(import.meta.url);

const FILES: Record<string, string> = {
  'tsconfig.base.json': JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'ES2022',
      moduleResolution: 'bundler',
      lib: ['ES2022', 'DOM'],
      experimentalDecorators: true,
      strict: true,
      skipLibCheck: true,
      types: [],
    },
  }),
  'tsconfig.json': JSON.stringify({
    extends: './tsconfig.base.json',
    files: ['src/main.ts'],
  }),
  'src/main.ts': `import { AppComponent } from './app.component';
import { low } from './level-user';
import { value } from './lib';
export * from './shape-user';
export const app = [AppComponent, low, value];
`,
  'src/app.component.ts': `import { Component, inject } from '@angular/core';
import { ChildComponent } from './child.component';
import { DataService } from './data.service';
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  imports: [ChildComponent],
})
export class AppComponent {
  data = inject(DataService);
}
`,
  'src/app.component.html': '<h1>hello</h1><app-child [size]="data.size" />',
  'src/app.component.scss': `@use './vars'; h1 { color: vars.$color; }`,
  'src/_vars.scss': '$color: red;',
  'src/child.component.ts': `import { Component, Input } from '@angular/core';
@Component({ selector: 'app-child', template: '{{ size }}' })
export class ChildComponent {
  @Input() size = 1;
}
`,
  'src/data.service.ts': `import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class DataService {
  size = 1;
}
`,
  'src/level.ts': 'export const enum Level { Low = 1 }\n',
  'src/level-barrel.ts': `export * from './level';\n`,
  'src/level-user.ts': `import { Level } from './level-barrel';
export const low = Level.Low;
`,
  'src/shape.ts': 'export interface Shape {}\n',
  'src/shape-barrel.ts': `export * from './shape';\n`,
  'src/shape-user.ts': `import { Shape } from './shape-barrel';
export { Shape };
`,
  'src/lib/index.ts': `export const enum Value { Current = 'directory' }
export const value = Value.Current;
`,
};

describe('ngtsc compilation in vite build --watch', () => {
  let root: string;
  let emitted: string[];
  const cleanups: (() => unknown)[] = [];

  const write = (file: string, content: string) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  };
  const replace = (file: string, from: string, to: string) => {
    const content = readFileSync(join(root, file), 'utf-8');
    expect(content).toContain(from);
    write(file, content.replace(from, to));
  };
  const remove = (file: string) => rmSync(join(root, file));
  const link = (target: string, file: string) => {
    const path = join(root, file);
    rmSync(path, { force: true });
    mkdirSync(dirname(path), { recursive: true });
    symlinkSync(join(root, target), path, 'junction');
  };

  beforeEach(() => {
    root = normalizePath(
      realpathSync.native(mkdtempSync(join(tmpdir(), 'analog-build-watch-'))),
    );
    symlinkSync(
      resolve(import.meta.dirname, '../../../../node_modules'),
      join(root, 'node_modules'),
      'junction',
    );
    emitted = [];
    for (const [file, content] of Object.entries(FILES)) {
      write(file, content);
    }
  });

  afterEach(async () => {
    for (const cleanup of cleanups.splice(0)) {
      await cleanup();
    }
    releaseCssPreprocessorWorkers();
    rmSync(root, { recursive: true, force: true });
  });

  /** Creates the plugin as an app build does, recording the files it emits. */
  function createPlugin(options: PluginOptions): any {
    const ts = require('typescript');
    const tsModule = require.cache[require.resolve('typescript')]!;
    const recordEmits =
      (createBuilder: (...args: unknown[]) => any) =>
      (...args: unknown[]) => {
        const builder = createBuilder(...args);
        const emit = builder.emit;
        builder.emit = (sourceFile: any, ...rest: unknown[]) => {
          emitted.push(basename(sourceFile.fileName));
          return emit.call(builder, sourceFile, ...rest);
        };
        return builder;
      };
    const { VITEST, NODE_ENV } = process.env;
    delete process.env['VITEST'];
    delete process.env['NODE_ENV'];
    tsModule.exports = {
      ...ts,
      createAbstractBuilder: recordEmits(ts.createAbstractBuilder),
      createEmitAndSemanticDiagnosticsBuilderProgram: recordEmits(
        ts.createEmitAndSemanticDiagnosticsBuilderProgram,
      ),
    };
    try {
      return angular({
        tsconfig: join(root, 'tsconfig.json'),
        workspaceRoot: root,
        ...options,
      }).find((p) => p.name === '@analogjs/vite-plugin-angular');
    } finally {
      tsModule.exports = ts;
      process.env['VITEST'] = VITEST;
      if (NODE_ENV) {
        process.env['NODE_ENV'] = NODE_ENV;
      }
    }
  }

  async function createBuild(
    watch: boolean,
    options: PluginOptions = {},
    build: InlineConfig['build'] = {},
  ) {
    const plugin = createPlugin(options);
    await plugin.config({ root }, { command: 'build', mode: 'production' });
    const config = await resolveConfig(
      {
        configFile: false,
        logLevel: 'silent',
        root,
        build: { ...build, watch: watch ? {} : null },
      },
      'build',
    );
    plugin.configResolved(config);
    const ctx = {
      environment: { name: 'client', config },
      warn: vi.fn(),
      addWatchFile: vi.fn(),
      error: (message: string) => {
        throw new Error(message);
      },
    };
    if (watch) {
      cleanups.push(() => plugin.closeWatcher?.());
    }

    /** Runs the hooks of one build and returns the code of every source. */
    return async (): Promise<Record<string, string | undefined>> => {
      emitted = [];
      const output: Record<string, string | undefined> = {};
      const files = readdirSync(join(root, 'src'), { recursive: true })
        .map((file) => normalizePath(join(root, 'src', String(file))))
        .filter((file) => file.endsWith('.ts') && !file.endsWith('.d.ts'))
        .sort();
      try {
        await plugin.buildStart.call(ctx);
        for (const file of files) {
          const result = await plugin.transform.handler.call(
            ctx,
            readFileSync(file, 'utf-8'),
            file,
          );
          output[file.slice(root.length + 1)] = result?.code;
        }
      } finally {
        await plugin.buildEnd.call(ctx);
        await plugin.closeBundle.call(ctx);
      }
      return output;
    };
  }

  const cleanBuild = async (options?: PluginOptions) =>
    (await createBuild(false, options))();

  it.each<{ edit: string; apply: () => void; emits: string[] }>([
    {
      edit: 'template',
      apply: () => replace('src/app.component.html', 'hello', 'edited'),
      emits: ['app.component.ts'],
    },
    {
      edit: 'style',
      apply: () => replace('src/app.component.scss', 'color:', 'background:'),
      emits: ['app.component.ts'],
    },
    {
      edit: 'style partial',
      apply: () => replace('src/_vars.scss', 'red', 'blue'),
      emits: ['app.component.ts'],
    },
    {
      edit: 'component selector',
      apply: () => {
        replace('src/child.component.ts', 'app-child', 'app-renamed');
        replace('src/app.component.html', 'app-child', 'app-renamed');
      },
      emits: ['app.component.ts', 'child.component.ts'],
    },
    {
      edit: 'value that keeps its type',
      apply: () => replace('src/data.service.ts', 'size = 1', 'size = 2'),
      emits: ['data.service.ts'],
    },
    {
      edit: 'type that becomes a value behind a barrel',
      apply: () => replace('src/shape.ts', 'interface Shape', 'class Shape'),
      emits: ['main.ts', 'shape-barrel.ts', 'shape-user.ts', 'shape.ts'],
    },
    {
      edit: 'const enum value',
      apply: () => replace('src/level.ts', '1', '42'),
      emits: ['level-barrel.ts', 'level-user.ts', 'level.ts', 'main.ts'],
    },
    {
      edit: 'const enum that becomes a runtime import',
      apply: () => replace('src/level.ts', 'const enum', 'enum'),
      emits: ['level-barrel.ts', 'level-user.ts', 'level.ts', 'main.ts'],
    },
  ])(
    'matches a clean build after a $edit edit and only emits what it affects',
    async ({ apply, emits }) => {
      const build = await createBuild(true);
      const before = await build();

      apply();
      const rebuilt = await build();

      expect([...new Set(emitted)].sort()).toEqual(emits);
      expect(rebuilt).not.toEqual(before);
      expect(rebuilt).toEqual(await cleanBuild());
    },
    60_000,
  );

  it('emits nothing when no input changed', async () => {
    const build = await createBuild(true);
    const before = await build();

    expect(await build()).toEqual(before);
    expect(emitted).toEqual([]);
  }, 60_000);

  it.each<{ change: string; prepare?: () => void; apply: () => void }>([
    {
      change: 'an added file that an import resolves to instead',
      apply: () =>
        write(
          'src/lib.ts',
          `export const enum Value { Current = 'file' }\nexport const value = Value.Current;\n`,
        ),
    },
    {
      change: 'a deleted file',
      prepare: () =>
        write(
          'src/lib.ts',
          `export const enum Value { Current = 'file' }\nexport const value = Value.Current;\n`,
        ),
      apply: () => remove('src/lib.ts'),
    },
    {
      change: 'an added file that an import was missing',
      prepare: () => remove('src/level.ts'),
      apply: () => write('src/level.ts', FILES['src/level.ts']),
    },
    {
      change: 'an extended tsconfig',
      apply: () => replace('tsconfig.base.json', 'ES2022"', 'ES2015"'),
    },
    {
      change: 'a global const enum',
      prepare: () => {
        write('src/global.ts', 'declare const enum Size { S = 1 }\n');
        write('src/size.ts', 'export const size = Size.S;\n');
        replace(
          'tsconfig.json',
          '"src/main.ts"',
          '"src/main.ts","src/global.ts","src/size.ts"',
        );
      },
      apply: () => replace('src/global.ts', 'S = 1', 'S = 2'),
    },
    {
      change: 'an import of another global const enum',
      prepare: () => {
        write('src/small.ts', 'const enum Size { S = 1 }\n');
        write('src/large.ts', 'const enum Size { S = 2 }\n');
        write('src/load-size.ts', `import './small';\nexport {};\n`);
        write('src/size.ts', 'export const size = Size.S;\n');
        replace(
          'tsconfig.json',
          '"src/main.ts"',
          '"src/main.ts","src/load-size.ts","src/size.ts"',
        );
      },
      apply: () => replace('src/load-size.ts', './small', './large'),
    },
    {
      change: 'a package added to a type root',
      prepare: () => {
        write('typings/small/index.d.ts', 'declare const enum Size { S = 1 }');
        write('src/size.ts', 'export const size = Size.S + Size.M;\n');
        replace('tsconfig.base.json', '"types":[]', '"types":["*"]');
        replace(
          'tsconfig.base.json',
          '"strict"',
          '"typeRoots":["./typings"],"strict"',
        );
        replace(
          'tsconfig.json',
          '"src/main.ts"',
          '"src/main.ts","src/size.ts"',
        );
      },
      apply: () =>
        write('typings/medium/index.d.ts', 'declare const enum Size { M = 2 }'),
    },
  ])(
    'matches a clean build after $change',
    async ({ prepare, apply }) => {
      prepare?.();
      const build = await createBuild(true);
      const before = await build();
      await build();
      expect(emitted).toEqual([]);

      apply();
      const rebuilt = await build();

      expect(rebuilt).not.toEqual(before);
      expect(rebuilt).toEqual(await cleanBuild());
    },
    60_000,
  );

  it('follows a root file that is a symlink to its new target', async () => {
    write('first/selected.ts', 'export const selected = 1;\n');
    write('second/selected.ts', 'export const selected = 2;\n');
    link('first', 'src/linked');
    replace(
      'tsconfig.json',
      '"src/main.ts"',
      '"src/main.ts","src/linked/selected.ts"',
    );
    const build = await createBuild(true);
    await build();

    link('second', 'src/linked');
    const rebuilt = await build();

    expect(rebuilt['src/linked/selected.ts']).toContain('selected = 2');
    expect(rebuilt).toEqual(await cleanBuild());
  }, 60_000);

  it.each<{ change: string; path: string; apply: () => void }>([
    {
      change: 'an edit behind a symlinked directory',
      path: 'src/linked',
      apply: () => replace('first/index.ts', '1', '9'),
    },
    {
      change: 'a symlinked directory with a new target',
      path: 'src/linked',
      apply: () => link('second', 'src/linked'),
    },
    {
      change: 'a symlinked package with a new target',
      path: 'src/node_modules/linked',
      apply: () => link('second', 'src/node_modules/linked'),
    },
  ])(
    'matches a clean build after $change',
    async ({ path, apply }) => {
      write('first/index.ts', 'export const enum Size { S = 1 }\n');
      write('second/index.ts', 'export const enum Size { S = 9 }\n');
      // Files written together can share a modification time.
      const time = new Date();
      utimesSync(join(root, 'first/index.ts'), time, time);
      utimesSync(join(root, 'second/index.ts'), time, time);
      link('first', path);
      write(
        'src/size.ts',
        `import { Size } from '${path === 'src/linked' ? './linked/index' : 'linked'}';
export const size = Size.S;
`,
      );
      replace('tsconfig.json', '"src/main.ts"', '"src/main.ts","src/size.ts"');
      const build = await createBuild(true);
      expect((await build())['src/size.ts']).toContain('size = 1');

      apply();
      const rebuilt = await build();

      expect(rebuilt['src/size.ts']).toContain('size = 9');
      expect(rebuilt).toEqual(await cleanBuild());
    },
    60_000,
  );

  it('recompiles the importers of both paths of a symlinked file', async () => {
    write('first/index.ts', 'export const enum Size { S = 1 }\n');
    link('first', 'src/linked');
    write(
      'src/real.ts',
      `import { Size } from '../first/index';
export const real = Size.S;
`,
    );
    write(
      'src/link.ts',
      `import { Size } from './linked/index';
export const link = Size.S;
`,
    );
    replace(
      'tsconfig.json',
      '"src/main.ts"',
      '"src/main.ts","src/real.ts","src/link.ts"',
    );
    const build = await createBuild(true);
    await build();

    replace('first/index.ts', '1', '9');
    const rebuilt = await build();

    expect(rebuilt['src/real.ts']).toContain('real = 9');
    expect(rebuilt['src/link.ts']).toContain('link = 9');
    expect(rebuilt).toEqual(await cleanBuild());
  }, 60_000);

  it('skips a path mapping it cannot read', async () => {
    link('loop', 'loop');
    replace(
      'tsconfig.base.json',
      '"compilerOptions":{',
      '"compilerOptions":{"paths":{"mapped":["./loop/index","./src/lib/index"]},',
    );
    replace('src/main.ts', './lib', 'mapped');
    const build = await createBuild(true);

    expect(await build()).toEqual(await cleanBuild());
  }, 60_000);

  it.each<{ change: string; dependency: string; apply: () => void }>([
    {
      change: 'global declarations that a style depends on',
      dependency: `{ type: 'dependency', file: join(__dirname, 'src/global.ts') }`,
      apply: () => replace('src/global.ts', '1', '9'),
    },
    {
      change: 'a file added to a directory that a style depends on',
      dependency: `{ type: 'dir-dependency', dir: join(__dirname, 'content'), glob: '**/*.html' }`,
      apply: () => write('content/second.html', ''),
    },
  ])(
    'matches a clean build after $change',
    async ({ dependency, apply }) => {
      write('content/first.html', '');
      write('src/global.ts', 'declare const enum Size { S = 1 }\n');
      write('src/size.ts', 'export const size = Size.S;\n');
      replace(
        'tsconfig.json',
        '"src/main.ts"',
        '"src/main.ts","src/global.ts","src/size.ts"',
      );
      write(
        'postcss.config.cjs',
        `const { readdirSync } = require('node:fs');
const { join } = require('node:path');
module.exports = { plugins: [{
  postcssPlugin: 'content',
  Once(root, { result }) {
    const count = readdirSync(join(__dirname, 'content')).length;
    root.append({ selector: '.count-' + count, nodes: [] });
    root.last.append({ prop: 'order', value: String(count) });
    result.messages.push({ plugin: 'content', parent: root.source.input.file, ...${dependency} });
  },
}] };
`,
      );
      const build = await createBuild(true);
      const before = await build();
      await build();
      expect(emitted).toEqual([]);

      apply();
      const rebuilt = await build();

      expect(rebuilt).not.toEqual(before);
      expect(rebuilt).toEqual(await cleanBuild());
    },
    60_000,
  );

  it('picks up a style dependency saved while it was being compiled', async () => {
    const config = join(root, 'postcss.config.cjs');
    write(
      'postcss.config.cjs',
      `const { readFileSync, writeFileSync } = require('node:fs');
const vars = ${JSON.stringify(join(root, 'src/_vars.scss'))};
let saved = false;
module.exports = { plugins: [{
  postcssPlugin: 'save-during-build',
  Once() {
    if (!saved) {
      saved = true;
      writeFileSync(vars, readFileSync(vars, 'utf-8').replace('red', 'blue'));
    }
  },
}] };
`,
    );
    const build = await createBuild(true);
    expect((await build())['src/app.component.ts']).toContain('red');

    rmSync(config);
    const rebuilt = await build();

    expect(rebuilt['src/app.component.ts']).toContain('blue');
  }, 60_000);

  it('emits what a failed build left out once it is fixed', async () => {
    const options = { disableTypeChecking: false };
    const build = await createBuild(true, options);
    await build();

    replace('src/level.ts', '1', '42');
    replace('src/app.component.ts', 'data =', 'data: string =');
    await expect(build()).rejects.toThrow(/TS2322/);
    expect(emitted).not.toContain('level-user.ts');

    replace('src/app.component.ts', 'data: string =', 'data =');
    const rebuilt = await build();

    expect(rebuilt['src/level-user.ts']).toContain('42');
    expect(emitted).not.toContain('data.service.ts');
    expect(rebuilt).toEqual(await cleanBuild(options));
  }, 60_000);

  it('reports the errors another file causes in a file it does not import', async () => {
    write(
      'src/declared.component.ts',
      `import { Component } from '@angular/core';
@Component({ selector: 'app-declared', standalone: false, template: '' })
export class DeclaredComponent {}
`,
    );
    for (const name of ['First', 'Second']) {
      write(
        `src/${name.toLowerCase()}.module.ts`,
        `import { NgModule } from '@angular/core';
import { DeclaredComponent } from './declared.component';
export const component = DeclaredComponent;
@NgModule({ declarations: [${name === 'First' ? 'DeclaredComponent' : ''}] })
export class ${name}Module {}
`,
      );
    }
    replace(
      'tsconfig.json',
      '"src/main.ts"',
      '"src/main.ts","src/first.module.ts","src/second.module.ts"',
    );
    const options = { disableTypeChecking: false };
    const build = await createBuild(true, options);
    await build();
    await build();
    expect(emitted).toEqual([]);

    replace('src/second.module.ts', '[]', '[DeclaredComponent]');
    const error = /declared\.component\.ts.*NG6007/s;
    await expect(build()).rejects.toThrow(error);
    await expect(cleanBuild(options)).rejects.toThrow(error);

    replace('src/second.module.ts', '[DeclaredComponent]', '[]');
    expect(await build()).toEqual(await cleanBuild(options));
  }, 60_000);

  it('writes every declaration file again in library builds', async () => {
    const build = await createBuild(
      true,
      {},
      { lib: { entry: 'src/main.ts', formats: ['es'] } },
    );
    await build();
    const declaration = join(root, 'dist/data.service.d.ts');
    expect(existsSync(declaration)).toBe(true);

    rmSync(join(root, 'dist'), { recursive: true });
    replace('src/app.component.html', 'hello', 'edited');
    await build();
    expect(existsSync(declaration)).toBe(true);
  }, 60_000);

  it('starts over after the watcher closes', async () => {
    const build = await createBuild(true);
    await build();
    await build();
    expect(emitted).toEqual([]);

    await cleanups.pop()!();
    await build();
    expect(emitted).toContain('data.service.ts');
  }, 60_000);
});
