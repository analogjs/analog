import {
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { contentPlugin } from './content-plugin.js';
import { discoverFileRoutes } from './discover-file-routes.js';
import { discoverLibraryRoutes } from './discover-library-routes.js';
import { getMatchingContentFilesWithFrontMatter } from './nitro/get-content-files.js';
import { getPageEndpoints } from './get-page-endpoints.js';
import { getServerFnHandlers } from './nitro/get-server-fn-handlers.js';
import { routerPlugin } from './router-plugin.js';
import { typedRoutes } from './typed-routes-plugin.js';

function writeFile(filePath: string, content = ''): void {
  mkdirSync(join(filePath, '..'), { recursive: true });
  writeFileSync(filePath, content);
}

describe('discoverFileRoutes', () => {
  const roots: string[] = [];

  afterEach(() => {
    roots
      .splice(0)
      .forEach((root) => rmSync(root, { recursive: true, force: true }));
  });

  function createWorkspace(): string {
    const dir = mkdtempSync(join(tmpdir(), 'analog-discover-routes-'));
    roots.push(dir);
    return dir;
  }

  function runTypedRoutesBuild(
    root: string,
    workspaceRoot: string,
    options: {
      additionalPagesDirs?: string[];
      additionalContentDirs?: string[];
    } = {},
  ) {
    const plugin = typedRoutes({ workspaceRoot, ...options });
    const hook = plugin.config;
    if (typeof hook === 'function') {
      hook.call(
        {} as never,
        { root },
        { command: 'build', mode: 'production' },
      );
    }
  }

  it('treats parentheses in app and additional directory names literally', () => {
    const workspaceRoot = createWorkspace();
    const root = join(workspaceRoot, 'app(qa)');
    writeFile(join(root, 'src/app/pages/[id].page.ts'));
    writeFile(join(root, 'src/app/pages/about.md'));
    writeFile(join(root, 'src/content/help.md'));
    writeFile(join(workspaceRoot, 'appqa/src/app/pages/leaked.page.ts'));
    writeFile(join(workspaceRoot, 'shared(qa)/src/pages/view.page.tsrx'));
    writeFile(join(workspaceRoot, 'shared(qa)/src/content/faq.md'));

    const { routes } = discoverFileRoutes({
      additionalContentDirs: ['shared(qa)/src/content'],
      additionalPagesDirs: ['shared(qa)/src/pages'],
      root,
      workspaceRoot,
    });

    expect(routes.map((route) => route.fullPath).sort()).toEqual([
      '/[id]',
      '/about',
      '/faq',
      '/help',
      '/view',
    ]);
  });

  it('populates runtime imports from directories with parentheses', () => {
    const workspaceRoot = createWorkspace();
    const root = join(workspaceRoot, 'app(qa)');
    writeFile(join(root, 'src/app/pages/[id].page.ts'));
    writeFile(join(root, 'src/app/pages/[id].server.ts'));
    writeFile(join(root, 'src/content/about.md'));
    writeFile(join(workspaceRoot, 'appqa/src/app/pages/leaked.page.ts'));
    writeFile(join(workspaceRoot, 'shared(qa)/pages/view.page.tsrx'));
    writeFile(join(workspaceRoot, 'shared(qa)/content/help.md'));

    const options = {
      additionalContentDirs: ['/shared(qa)/content'],
      additionalPagesDirs: ['/shared(qa)/pages'],
      workspaceRoot,
    };
    const plugins = [...routerPlugin(options), ...contentPlugin({}, options)];
    const transform = (name: string, code: string): string => {
      const plugin = plugins.find((plugin) => plugin.name === name);
      if (!plugin) {
        throw new Error(`Missing plugin ${name}`);
      }
      if (typeof plugin.config === 'function') {
        plugin.config.call(
          {} as never,
          { root },
          { command: 'build', mode: 'production' },
        );
      }
      const hook = plugin.transform as {
        handler(code: string): { code: string };
      };
      return hook.handler(code).code;
    };

    const routes = transform(
      'analog-glob-routes',
      'const ANALOG_ROUTE_FILES = {}; const ANALOG_CONTENT_ROUTE_FILES = {};',
    );
    expect(routes).toContain('/src/app/pages/[id].page.ts');
    expect(routes).toContain('/shared(qa)/pages/view.page.tsrx');
    expect(routes).toContain('about.md?analog-content-file');
    expect(routes).toContain('help.md?analog-content-file');
    expect(routes).not.toContain('leaked.page.ts');
    const endpoints = transform(
      'analog-glob-endpoints',
      'const ANALOG_PAGE_ENDPOINTS = {};',
    );
    expect(endpoints).toContain('[id].server.ts');
    const content = transform(
      'analog-content-glob-routes',
      'const ANALOG_CONTENT_FILE_LIST = {};',
    );
    expect(content).toContain('about.md?analog-content-list');
    expect(content).toContain('help.md?analog-content-list');
  });

  it('discovers server modules and prerendered content in directories with parentheses', () => {
    const workspaceRoot = createWorkspace();
    const rootDir = 'app(qa)';
    const root = join(workspaceRoot, rootDir);
    const additionalDirs = ['/shared(qa)/pages'];
    const args = {
      additionalPagesDirs: additionalDirs,
      additionalServerFnDirs: additionalDirs,
      rootDir,
      sourceRoot: 'src',
      workspaceRoot,
    };
    writeFile(
      join(workspaceRoot, 'shared(qa)/pages/other.server.ts'),
      'export const get = serverFn(() => 2);',
    );
    writeFile(
      join(root, 'src/app/pages/[id].server.ts'),
      'export const get = serverFn(() => 1);',
    );
    writeFile(join(root, 'src/content/docs(v2)/about.md'), '# About');

    const endpoints = getPageEndpoints(args);
    expect(endpoints.map(({ route }) => route).sort()).toEqual([
      '/pages/:id',
      '/pages/other',
    ]);
    expect(getServerFnHandlers(args).map(({ file }) => file)).toEqual(
      endpoints.map(({ file }) => file).sort(),
    );
    expect(
      getMatchingContentFilesWithFrontMatter(
        workspaceRoot,
        rootDir,
        'src/content/docs(v2)',
      ).map(({ name }) => name),
    ).toEqual(['about']);
    expect(
      getMatchingContentFilesWithFrontMatter(
        workspaceRoot,
        rootDir,
        'src/content/*',
      ).map(({ name }) => name),
    ).toEqual(['about']);
  });

  it('prefers app-local routes over additional dirs with matching substrings and agrees with typedRoutes', () => {
    const workspaceRoot = createWorkspace();
    const appRoot = join(workspaceRoot, 'app');

    writeFile(
      join(appRoot, 'src/app/pages/info.page.ts'),
      "throw new Error('page executed');\n",
    );
    writeFile(
      join(workspaceRoot, 'libs/shared/src/app/pages/info.page.ts'),
      "throw new Error('page executed');\n",
    );

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
      /* noop */
    });
    const result = discoverFileRoutes({
      root: appRoot,
      workspaceRoot,
      additionalPagesDirs: ['libs/shared/src/app/pages'],
    });
    expect(warnSpy).not.toHaveBeenCalled();

    expect(result.routes).toEqual([
      {
        id: '/info',
        fullPath: '/info',
        sourceFile: '/src/app/pages/info.page.ts',
        kind: 'page',
        params: [],
        isIndex: false,
        isGroup: false,
        layouts: [],
      },
    ]);
    expect(result.collisions).toEqual([
      {
        fullPath: '/info',
        keptFile: '/src/app/pages/info.page.ts',
        droppedFile: '/libs/shared/src/app/pages/info.page.ts',
        samePriority: false,
      },
    ]);

    // The typed route generator accepts the same fixture as a non-equal-priority override.
    expect(() =>
      runTypedRoutesBuild(appRoot, workspaceRoot, {
        additionalPagesDirs: ['libs/shared/src/app/pages'],
      }),
    ).not.toThrow();

    warnSpy.mockRestore();
  });

  it('surfaces equal-priority collisions that match typedRoutes build failures', () => {
    const workspaceRoot = createWorkspace();
    const appRoot = join(workspaceRoot, 'app');

    writeFile(
      join(workspaceRoot, 'libs/a/src/pages/info.page.ts'),
      "throw new Error('page executed');\n",
    );
    writeFile(
      join(workspaceRoot, 'libs/b/src/pages/info.page.ts'),
      "throw new Error('page executed');\n",
    );

    const additionalPagesDirs = ['libs/a/src/pages', 'libs/b/src/pages'];
    const result = discoverFileRoutes({
      root: appRoot,
      workspaceRoot,
      additionalPagesDirs,
    });

    expect(result.routes).toHaveLength(1);
    expect(result.collisions).toEqual([
      {
        fullPath: '/info',
        keptFile: '/libs/a/src/pages/info.page.ts',
        droppedFile: '/libs/b/src/pages/info.page.ts',
        samePriority: true,
      },
    ]);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
      /* noop */
    });
    expect(() =>
      runTypedRoutesBuild(appRoot, workspaceRoot, { additionalPagesDirs }),
    ).toThrow('Route collisions detected');
    warnSpy.mockRestore();
  });

  it('observes added, renamed, and deleted throwing pages on fresh calls without executing them', () => {
    const workspaceRoot = createWorkspace();
    const appRoot = join(workspaceRoot, 'app');
    const firstFile = join(appRoot, 'src/app/pages/index.page.ts');

    writeFile(firstFile, "throw new Error('page executed');\n");
    expect(
      discoverFileRoutes({ root: appRoot, workspaceRoot }).routes.map(
        (route) => [route.fullPath, route.sourceFile],
      ),
    ).toEqual([['/', '/src/app/pages/index.page.ts']]);

    const addedFile = join(appRoot, 'src/app/pages/articles/[slug].page.ts');
    writeFile(addedFile, "throw new Error('page executed');\n");
    expect(
      discoverFileRoutes({ root: appRoot, workspaceRoot }).routes.map(
        (route) => [route.fullPath, route.sourceFile],
      ),
    ).toEqual([
      ['/', '/src/app/pages/index.page.ts'],
      ['/articles/[slug]', '/src/app/pages/articles/[slug].page.ts'],
    ]);

    const renamedFile = join(appRoot, 'src/app/pages/posts/[slug].page.ts');
    mkdirSync(join(renamedFile, '..'), { recursive: true });
    renameSync(addedFile, renamedFile);
    expect(
      discoverFileRoutes({ root: appRoot, workspaceRoot }).routes.map(
        (route) => [route.fullPath, route.sourceFile],
      ),
    ).toEqual([
      ['/', '/src/app/pages/index.page.ts'],
      ['/posts/[slug]', '/src/app/pages/posts/[slug].page.ts'],
    ]);

    rmSync(renamedFile);
    expect(
      discoverFileRoutes({ root: appRoot, workspaceRoot }).routes.map(
        (route) => [route.fullPath, route.sourceFile],
      ),
    ).toEqual([['/', '/src/app/pages/index.page.ts']]);
  });

  it('allows valid layout and index pairs to share a URL without collisions', () => {
    const workspaceRoot = createWorkspace();
    const appRoot = join(workspaceRoot, 'app');

    writeFile(
      join(appRoot, 'src/app/pages/docs.page.ts'),
      "throw new Error('layout executed');\n",
    );
    writeFile(
      join(appRoot, 'src/app/pages/docs/index.page.ts'),
      "throw new Error('index executed');\n",
    );
    writeFile(
      join(appRoot, 'src/app/pages/guides.page.ts'),
      "throw new Error('layout executed');\n",
    );
    writeFile(join(appRoot, 'src/app/pages/guides/index.md'), '# Guides\n');

    const result = discoverFileRoutes({ root: appRoot, workspaceRoot });

    expect(result.collisions).toEqual([]);
    expect(
      result.routes.map((route) => ({
        id: route.id,
        fullPath: route.fullPath,
        sourceFile: route.sourceFile,
        kind: route.kind,
        isIndex: route.isIndex,
        layouts: route.layouts,
      })),
    ).toEqual([
      {
        id: '/docs',
        fullPath: '/docs',
        sourceFile: '/src/app/pages/docs.page.ts',
        kind: 'page',
        isIndex: false,
        layouts: [],
      },
      {
        id: '/docs/index',
        fullPath: '/docs',
        sourceFile: '/src/app/pages/docs/index.page.ts',
        kind: 'page',
        isIndex: true,
        layouts: ['/src/app/pages/docs.page.ts'],
      },
      {
        id: '/guides',
        fullPath: '/guides',
        sourceFile: '/src/app/pages/guides.page.ts',
        kind: 'page',
        isIndex: false,
        layouts: [],
      },
      {
        id: '/guides/index',
        fullPath: '/guides',
        sourceFile: '/src/app/pages/guides/index.md',
        kind: 'content',
        isIndex: true,
        layouts: ['/src/app/pages/guides.page.ts'],
      },
    ]);
  });

  it('discovers markdown, grouped, tsrx, and workspace library routes while excluding server/api files', () => {
    const workspaceRoot = createWorkspace();
    const appRoot = join(workspaceRoot, 'apps/web');

    writeFile(join(appRoot, 'src/app/pages/(admin).page.ts'));
    writeFile(join(appRoot, 'src/app/pages/(admin)/dashboard.page.ts'));
    writeFile(join(appRoot, 'src/app/pages/(user)/dashboard.page.ts'));
    writeFile(join(appRoot, 'src/app/pages/tsrx-view.page.tsrx'));
    writeFile(join(appRoot, 'src/app/pages/tsrx-view.server.ts'));
    writeFile(join(appRoot, 'src/content/blog/hello.md'), '# Hello');
    writeFile(join(appRoot, 'src/server/routes/api/health.ts'));
    writeFile(join(workspaceRoot, 'libs/shared/src/pages/lib.[id].page.ts'));
    writeFile(join(workspaceRoot, 'libs/shared/src/content/faq.md'), '# FAQ');
    writeFile(join(workspaceRoot, 'libs/shared/src/api/internal.ts'));

    const libs = discoverLibraryRoutes(workspaceRoot);
    const result = discoverFileRoutes({
      root: 'apps/web',
      workspaceRoot: `${workspaceRoot}/`,
      ...libs,
    });

    expect(result.collisions).toEqual([]);
    expect(
      result.routes.map((route) => ({
        id: route.id,
        fullPath: route.fullPath,
        sourceFile: route.sourceFile,
        kind: route.kind,
        params: route.params,
        isGroup: route.isGroup,
        layouts: route.layouts,
      })),
    ).toEqual([
      {
        id: '/(admin)',
        fullPath: '/',
        sourceFile: '/src/app/pages/(admin).page.ts',
        kind: 'page',
        params: [],
        isGroup: true,
        layouts: [],
      },
      {
        id: '/blog/hello',
        fullPath: '/blog/hello',
        sourceFile: '/src/content/blog/hello.md',
        kind: 'content',
        params: [],
        isGroup: false,
        layouts: [],
      },
      {
        id: '/(admin)/dashboard',
        fullPath: '/dashboard',
        sourceFile: '/src/app/pages/(admin)/dashboard.page.ts',
        kind: 'page',
        params: [],
        isGroup: false,
        layouts: ['/src/app/pages/(admin).page.ts'],
      },
      {
        id: '/(user)/dashboard',
        fullPath: '/dashboard',
        sourceFile: '/src/app/pages/(user)/dashboard.page.ts',
        kind: 'page',
        params: [],
        isGroup: false,
        layouts: [],
      },
      {
        id: '/faq',
        fullPath: '/faq',
        sourceFile: '/libs/shared/src/content/faq.md',
        kind: 'content',
        params: [],
        isGroup: false,
        layouts: [],
      },
      {
        id: '/tsrx-view',
        fullPath: '/tsrx-view',
        sourceFile: '/src/app/pages/tsrx-view.page.tsrx',
        kind: 'page',
        params: [],
        isGroup: false,
        layouts: [],
      },
      {
        id: '/lib/[id]',
        fullPath: '/lib/[id]',
        sourceFile: '/libs/shared/src/pages/lib.[id].page.ts',
        kind: 'page',
        params: [{ name: 'id', type: 'dynamic' }],
        isGroup: false,
        layouts: [],
      },
    ]);

    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.routes)).toBe(true);
    expect(Object.isFrozen(result.collisions)).toBe(true);
  });
});
