import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Generator, getConfig } from '@tanstack/router-generator';
import { createRouterPluginContext } from '@tanstack/router-plugin/context';
import { tanStackRouterCodeSplitter } from '@tanstack/router-plugin/vite';
import { describe, expect, it } from 'vitest';
import type { Plugin, PluginOption } from 'vite';
import { tanstackStart } from '../src/plugin/vite';

function flattenPlugins(options: Array<PluginOption>): Array<Plugin> {
  const result: Array<Plugin> = [];
  for (const item of options) {
    if (!item || typeof item !== 'object' || 'then' in item) continue;
    if (Array.isArray(item)) {
      result.push(...flattenPlugins(item));
    } else {
      result.push(item);
    }
  }
  return result;
}

describe('tanstack-angular-start vite plugin', () => {
  it('registers start compiler, file-router generator, code-splitter, and package aliases', () => {
    const plugins = flattenPlugins(tanstackStart());
    const names = plugins.map((plugin) => plugin.name);

    expect(names).toContain('tanstack-angular-start:config');
    expect(names).toContain('tanstack:router-generator');
    expect(names).toContain('tanstack-angular-start:route-tree-client-post');
    expect(
      names.some((name) => name.startsWith('tanstack-router:code-splitter:')),
    ).toBe(true);

    const clientRouteTreePostPlugin = plugins.find(
      (plugin) =>
        plugin.name === 'tanstack-angular-start:route-tree-client-post',
    );
    expect(clientRouteTreePostPlugin?.enforce).toBe('post');

    const serverFnPlugins = plugins.filter((plugin) =>
      plugin.name.startsWith('tanstack-start-core::server-fn:'),
    );
    expect(serverFnPlugins.length).toBeGreaterThanOrEqual(2);
    for (const plugin of serverFnPlugins) {
      expect(plugin.enforce).toBe('post');
    }

    const codeSplitterPlugins = plugins.filter((plugin) =>
      plugin.name.startsWith('tanstack-router:code-splitter:'),
    );
    expect(codeSplitterPlugins.length).toBeGreaterThanOrEqual(2);
    for (const plugin of codeSplitterPlugins) {
      expect(plugin.enforce).toBe('post');
    }

    const configPlugin = plugins.find(
      (plugin) => plugin.name === 'tanstack-angular-start:config',
    );
    const configResult =
      typeof configPlugin?.config === 'function'
        ? configPlugin.config({}, { command: 'build', mode: 'production' })
        : undefined;
    const aliases = (
      configResult as { resolve?: { alias?: Array<{ find: RegExp }> } }
    )?.resolve?.alias;
    expect(
      aliases?.some((entry) => entry.find.test('@tanstack/angular-start')),
    ).toBe(true);
    expect(
      aliases?.some((entry) =>
        entry.find.test('@tanstack/angular-start/server-rpc'),
      ),
    ).toBe(true);
  });

  it("generates routeTree.gen.ts targeting @analogjs/tanstack-angular-router for target: 'angular'", async () => {
    const workDir = mkdtempSync(join(tmpdir(), 'tsr-angular-gen-'));
    try {
      const routesDir = join(workDir, 'src', 'routes');
      const generatedRouteTree = join(workDir, 'src', 'routeTree.gen.ts');
      mkdirSync(routesDir, { recursive: true });

      writeFileSync(
        join(routesDir, '__root.ts'),
        `import { createRootRoute } from '@analogjs/tanstack-angular-router';\nexport const Route = createRootRoute({});\n`,
      );
      writeFileSync(
        join(routesDir, 'index.ts'),
        `import { createFileRoute } from '@analogjs/tanstack-angular-router';\nexport const Route = createFileRoute('/')({});\n`,
      );
      writeFileSync(
        join(routesDir, 'posts.$postId.ts'),
        `import { createFileRoute } from '@analogjs/tanstack-angular-router';\nexport const Route = createFileRoute('/posts/$postId')({});\n`,
      );

      // Verify pre-existing targets still validate cleanly alongside angular
      expect(getConfig({ target: 'react' }, workDir).target).toBe('react');
      expect(getConfig({ target: 'solid' }, workDir).target).toBe('solid');
      expect(getConfig({ target: 'vue' }, workDir).target).toBe('vue');

      const config = getConfig(
        {
          target: 'angular' as never,
          routesDirectory: routesDir,
          generatedRouteTree,
          tmpDir: join(workDir, '.tanstack', 'tmp'),
          disableLogging: true,
        },
        workDir,
      );

      const generator = new Generator({ config, root: workDir });
      await generator.run();

      const output = readFileSync(generatedRouteTree, 'utf-8');
      expect(output).toContain(
        "declare module '@analogjs/tanstack-angular-router'",
      );
      expect(output).toContain("'/posts/$postId':");
      expect(output).toContain('export const routeTree');
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it('preserves react, solid, and vue template resolution and transforms angular routes without @tanstack/angular-router imports', async () => {
    const workDir = mkdtempSync(join(tmpdir(), 'tsr-targets-gen-'));
    try {
      for (const [target, expectedPkg] of [
        ['react', '@tanstack/react-router'],
        ['solid', '@tanstack/solid-router'],
        ['vue', '@tanstack/vue-router'],
      ] as const) {
        const targetDir = join(workDir, target);
        const routesDir = join(targetDir, 'src', 'routes');
        const generatedRouteTree = join(targetDir, 'src', 'routeTree.gen.ts');
        mkdirSync(routesDir, { recursive: true });
        writeFileSync(
          join(routesDir, '__root.ts'),
          `import { createRootRoute } from '${expectedPkg}';\nexport const Route = createRootRoute({});\n`,
        );
        writeFileSync(
          join(routesDir, 'index.ts'),
          `import { createFileRoute } from '${expectedPkg}';\nexport const Route = createFileRoute('/')({});\n`,
        );

        const config = getConfig(
          {
            target,
            routesDirectory: routesDir,
            generatedRouteTree,
            tmpDir: join(targetDir, '.tanstack', 'tmp'),
            disableLogging: true,
          },
          targetDir,
        );
        await new Generator({ config, root: targetDir }).run();

        const output = readFileSync(generatedRouteTree, 'utf-8');
        expect(output).toContain(`declare module '${expectedPkg}'`);
      }

      // Exercise transform() and template scaffolding for target: 'angular'
      const angularDir = join(workDir, 'angular');
      const routesDir = join(angularDir, 'src', 'routes');
      const generatedRouteTree = join(angularDir, 'src', 'routeTree.gen.ts');
      mkdirSync(routesDir, { recursive: true });
      writeFileSync(
        join(routesDir, '__root.ts'),
        `import { createRootRoute } from '@analogjs/tanstack-angular-router';\nexport const Route = createRootRoute({});\n`,
      );
      // Route file with stale route path forces transform() to rewrite it
      const renamedRoute = join(routesDir, 'about.ts');
      writeFileSync(
        renamedRoute,
        `import { createFileRoute } from '@analogjs/tanstack-angular-router';\nexport const Route = createFileRoute('/old-path')({});\n`,
      );

      const config = getConfig(
        {
          target: 'angular' as never,
          routesDirectory: routesDir,
          generatedRouteTree,
          tmpDir: join(angularDir, '.tanstack', 'tmp'),
          disableLogging: true,
        },
        angularDir,
      );
      await new Generator({ config, root: angularDir }).run();

      const transformed = readFileSync(renamedRoute, 'utf-8');
      expect(transformed).toContain("createFileRoute('/about')");
      expect(transformed).toContain('@analogjs/tanstack-angular-router');
      expect(transformed).not.toContain('@tanstack/angular-router');
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it("code-splits Angular createFileRoute modules using @analogjs/tanstack-angular-router's lazyRouteComponent", () => {
    const context = createRouterPluginContext();
    const routeFile = '/virtual-app/src/routes/posts.ts';
    context.routesByFile.set(routeFile, { routeId: '/posts' } as never);

    const splitterPlugins = flattenPlugins(
      tanStackRouterCodeSplitter(
        () => ({
          target: 'angular' as never,
          autoCodeSplitting: true,
        }),
        context,
      ) as unknown as Array<PluginOption>,
    );

    const refPlugin = splitterPlugins.find(
      (p) => p.name === 'tanstack-router:code-splitter:compile-reference-file',
    );
    expect(refPlugin).toBeDefined();

    const configResolved =
      typeof refPlugin!.configResolved === 'function'
        ? refPlugin!.configResolved
        : refPlugin!.configResolved?.handler;
    configResolved?.call(
      {} as never,
      {
        command: 'build',
        root: '/virtual-app',
        plugins: [],
      } as never,
    );

    const transformHandler =
      typeof refPlugin!.transform === 'function'
        ? refPlugin!.transform
        : refPlugin!.transform?.handler;

    const source = `
import { createFileRoute } from '@analogjs/tanstack-angular-router';
class PostsComponent {}
export const Route = createFileRoute('/posts')({
  loader: () => [],
  component: () => PostsComponent,
});
`;
    const result = transformHandler?.call({} as never, source, routeFile) as {
      code: string;
    } | null;

    expect(result).not.toBeNull();
    expect(result!.code).toContain(
      "import { lazyRouteComponent } from '@analogjs/tanstack-angular-router'",
    );
    expect(result!.code).toContain('tsr-split=component');
    expect(result!.code).toContain('lazyRouteComponent(');
  });
});
