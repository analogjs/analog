import {
  mkdtempSync,
  realpathSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createServer,
  normalizePath,
  type Connect,
  type ViteDevServer,
} from 'vite';

import {
  createAngularBuildContext,
  createAngularHmrStore,
  resolveHmrRootDirs,
} from './angular-build-context.js';
import { composeAngularPlugins } from './compose-angular-plugins.js';
import {
  liveReloadPlugin,
  type ComponentUpdates,
} from './live-reload-plugin.js';

/**
 * The URL of the loopback address a server bound. Vite may bind `localhost`
 * to ::1, which `fetch('http://localhost:…')` misses by connecting to
 * 127.0.0.1. Not for a wildcard bind (`::`, `0.0.0.0`), which is no address
 * to connect to.
 */
function originOf(addr: AddressInfo): string {
  const host = addr.family === 'IPv6' ? `[${addr.address}]` : addr.address;
  return `http://${host}:${addr.port}`;
}

function createMockResponse() {
  const headers = new Map<string, string>();
  let body: string | undefined;
  const res = {
    statusCode: 200,
    writableEnded: false,
    setHeader(name: string, value: string) {
      headers.set(name.toLowerCase(), value);
    },
    end(chunk?: string) {
      body = chunk ?? '';
      this.writableEnded = true;
    },
  };
  return {
    res,
    headers,
    getBody: () => body,
  };
}

function mountMiddleware(
  updates: ComponentUpdates,
  options: {
    moduleGraph?: Map<string, { lastInvalidationTimestamp: number }>;
    proxy?: ViteDevServer['config']['server']['proxy'];
  } = {},
): Connect.HandleFunction {
  const plugin = liveReloadPlugin(updates);
  let middleware: Connect.HandleFunction | undefined;
  const server = {
    config: {
      server: {
        hmr: true,
        proxy: options.proxy,
      },
    },
    moduleGraph: {
      getModuleById(id: string) {
        return options.moduleGraph?.get(id);
      },
    },
    middlewares: {
      use(fn: Connect.HandleFunction) {
        middleware = fn;
      },
    },
  } as unknown as ViteDevServer;

  (plugin.configureServer as (s: ViteDevServer) => void)(server);
  if (!middleware) {
    throw new Error('Expected liveReloadPlugin to register middleware');
  }
  return middleware;
}

describe('liveReloadPlugin middleware', () => {
  const rootDir = '/workspace/host';
  const localFile = normalizePath(
    resolve(rootDir, 'src/app/local.component.ts'),
  );

  it('serves the original Vite module for a case-insensitive Angular update ID', async () => {
    const updates = createAngularHmrStore(rootDir);
    updates.getCanonicalFileName = (file) => file.toLowerCase();
    const file = normalizePath(resolve(rootDir, 'src/Pages/Home.ts'));
    updates.addClassName(file, 'HomePage');
    updates.registerComponentPath(file);
    updates.setFileEmitter((id, name) =>
      id === file && name === 'HomePage'
        ? { hmrUpdateCode: 'export default 1' }
        : undefined,
    );

    const [id] = updates.toComponentUpdateIds(file);
    expect(id).toBe('src/pages/home.ts@HomePage');
    const middleware = mountMiddleware(updates, {
      moduleGraph: new Map([[file, { lastInvalidationTimestamp: 1 }]]),
    });
    const { res, getBody } = createMockResponse();
    await middleware(
      {
        url: `/@ng/component?c=${encodeURIComponent(id)}`,
      } as Connect.IncomingMessage,
      res as any,
      vi.fn(),
    );
    expect(getBody()).toBe('export default 1');

    updates.removeComponentPath(file);
    expect(updates.resolveComponentFileId('src/pages/home.ts')).not.toBe(file);
  });

  it('keeps differently cased component files distinct on a case-sensitive host', () => {
    const updates = createAngularHmrStore(rootDir);
    updates.getCanonicalFileName = (file) => file;
    for (const path of ['src/App.ts', 'src/app.ts']) {
      updates.addClassName(normalizePath(resolve(rootDir, path)), 'App');
      updates.registerComponentPath(normalizePath(resolve(rootDir, path)));
    }
    for (const path of ['src/App.ts', 'src/app.ts']) {
      const file = normalizePath(resolve(rootDir, path));
      expect(updates.toComponentUpdateIds(file)).toEqual([`${path}@App`]);
      expect(updates.resolveComponentFileId(path)).toBe(file);
    }
  });

  it('calls next() for @ng/component requests whose file is unknown to this server', async () => {
    const updates: ComponentUpdates = {
      rootDir,
      classNames: new Map([[localFile, new Set(['LocalComponent'])]]),
      fileEmitter: vi.fn(),
    };
    const middleware = mountMiddleware(updates, {
      moduleGraph: new Map([[localFile, { lastInvalidationTimestamp: 0 }]]),
    });

    const { res } = createMockResponse();
    const next = vi.fn();
    await middleware(
      {
        url: `/remote/src/@ng/component?c=${encodeURIComponent('src/remote.component.ts@RemoteComponent')}&t=1`,
      } as Connect.IncomingMessage,
      res as any,
      next,
    );

    expect(next).toHaveBeenCalledOnce();
    expect(res.writableEnded).toBe(false);
    expect(updates.fileEmitter).not.toHaveBeenCalled();
  });

  it('calls next() when req.url matches a server.proxy rule even if the relative path collides with a host component', async () => {
    const sharedFile = normalizePath(
      resolve(rootDir, 'src/shared.component.ts'),
    );
    const fileEmitter = vi.fn(() => ({
      hmrUpdateCode: 'export default function HostShared_UpdateMetadata() {}',
    }));
    const updates: ComponentUpdates = {
      rootDir,
      classNames: new Map([[sharedFile, new Set(['SharedComponent'])]]),
      fileEmitter,
    };
    const middleware = mountMiddleware(updates, {
      moduleGraph: new Map([[sharedFile, { lastInvalidationTimestamp: 123 }]]),
      proxy: {
        '^/remote/': { target: 'http://localhost:4360', ws: true },
        '/other-remote': 'http://localhost:4361',
      },
    });

    for (const prefix of ['/remote', '/other-remote']) {
      const { res } = createMockResponse();
      const next = vi.fn();
      await middleware(
        {
          url: `${prefix}/src/@ng/component?c=${encodeURIComponent('src/shared.component.ts@SharedComponent')}&t=1`,
        } as Connect.IncomingMessage,
        res as any,
        next,
      );

      expect(next).toHaveBeenCalledOnce();
      expect(res.writableEnded).toBe(false);
    }

    expect(fileEmitter).not.toHaveBeenCalled();
  });

  it('returns an empty 200 without calling next() for known local components prior to invalidation', async () => {
    // Covers both ngtsc (classNames populated) and ngp (only moduleGraph populated on initial load).
    for (const classNames of [
      new Map([[localFile, new Set(['LocalComponent'])]]),
      new Map<string, Set<string>>(),
    ]) {
      const updates: ComponentUpdates = {
        rootDir,
        classNames,
        fileEmitter: vi.fn(),
      };
      const middleware = mountMiddleware(updates, {
        moduleGraph: new Map([[localFile, { lastInvalidationTimestamp: 0 }]]),
      });

      const { res, headers, getBody } = createMockResponse();
      const next = vi.fn();
      await middleware(
        {
          url: `/src/app/@ng/component?c=${encodeURIComponent('src/app/local.component.ts@LocalComponent')}&t=1`,
        } as Connect.IncomingMessage,
        res as any,
        next,
      );

      expect(next).not.toHaveBeenCalled();
      expect(res.statusCode).toBe(200);
      expect(headers.get('content-type')).toBe('text/javascript');
      expect(getBody()).toBe('');
      expect(updates.fileEmitter).not.toHaveBeenCalled();
    }
  });

  it('serves the matching class update for invalidated multi-component files', async () => {
    const columnsFile = normalizePath(resolve(rootDir, 'src/columns.ts'));
    const codeByClass = new Map([
      ['DateColumn', 'export default function DateColumn_UpdateMetadata() {}'],
      [
        'ResizableDateColumn',
        'export default function ResizableDateColumn_UpdateMetadata() {}',
      ],
    ]);
    const updates: ComponentUpdates = {
      rootDir,
      classNames: new Map([
        [columnsFile, new Set(['DateColumn', 'ResizableDateColumn'])],
      ]),
      fileEmitter: (file, className) =>
        file === columnsFile
          ? { hmrUpdateCode: codeByClass.get(className) }
          : undefined,
    };
    const middleware = mountMiddleware(updates, {
      moduleGraph: new Map([[columnsFile, { lastInvalidationTimestamp: 123 }]]),
    });

    for (const [className, expectedCode] of codeByClass) {
      const { res, getBody } = createMockResponse();
      const next = vi.fn();
      await middleware(
        {
          url: `/src/@ng/component?c=${encodeURIComponent(`src/columns.ts@${className}`)}&t=1`,
        } as Connect.IncomingMessage,
        res as any,
        next,
      );

      expect(next).not.toHaveBeenCalled();
      expect(res.statusCode).toBe(200);
      expect(getBody()).toBe(expectedCode);
    }
  });

  it('clears pending updates and triggers full-reload on angular:invalidate', async () => {
    const updates = createAngularHmrStore(rootDir);
    updates.addClassName(localFile, 'LocalComponent');
    updates.setPendingUpdate(
      localFile,
      'LocalComponent',
      'export default function LocalComponent_UpdateMetadata() {}',
    );

    const plugin = liveReloadPlugin(updates);
    const listeners = new Map<string, (data: any) => void>();
    const wsSend = vi.fn();
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const server = {
      config: { server: { hmr: true }, logger },
      moduleGraph: { getModuleById: vi.fn() },
      middlewares: { use: vi.fn() },
      ws: {
        on: (event: string, fn: (data: any) => void) =>
          listeners.set(event, fn),
        send: wsSend,
      },
    } as unknown as ViteDevServer;

    (plugin.configureServer as (s: ViteDevServer) => void)(server);

    expect(updates.hasPendingUpdate(localFile, 'LocalComponent')).toBe(true);
    const invalidateHandler = listeners.get('angular:invalidate');
    expect(invalidateHandler).toBeTypeOf('function');

    invalidateHandler!({
      id: encodeURIComponent('src/app/local.component.ts@LocalComponent'),
      message: 'Failed to recreate view',
      error: true,
    });

    expect(updates.hasPendingUpdate(localFile, 'LocalComponent')).toBe(false);
    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to recreate view'),
    );
    expect(wsSend).toHaveBeenCalledWith({
      type: 'full-reload',
      path: '*',
    });
  });

  it('clears pending updates on transformIndexHtml document reload', () => {
    const updates = createAngularHmrStore(rootDir);
    updates.setPendingUpdate(
      localFile,
      'LocalComponent',
      'export default function LocalComponent_UpdateMetadata() {}',
    );
    const plugin = liveReloadPlugin(updates);

    expect(updates.hasPendingUpdate(localFile, 'LocalComponent')).toBe(true);
    (plugin.transformIndexHtml as () => unknown)();
    expect(updates.hasPendingUpdate(localFile, 'LocalComponent')).toBe(false);
  });

  it('defines ngHmrMode in serve config unless disabled or user-configured', () => {
    const plugin = liveReloadPlugin();
    const configHook = plugin.config as (
      config: Record<string, unknown>,
    ) => unknown;

    expect(configHook({})).toEqual({ define: { ngHmrMode: 'true' } });
    expect(configHook({ server: { hmr: false } })).toBeUndefined();
    expect(configHook({ define: { ngHmrMode: 'false' } })).toBeUndefined();
  });

  it('parses component update ids containing @ in directory names', async () => {
    const scopedFile = normalizePath(
      resolve(rootDir, 'packages/@scope/ui/src/btn.ts'),
    );
    const updates = createAngularHmrStore(rootDir);
    updates.addClassName(scopedFile, 'BtnComponent');
    updates.setFileEmitter((file, className) =>
      file === scopedFile && className === 'BtnComponent'
        ? {
            hmrUpdateCode:
              'export default function BtnComponent_UpdateMetadata() {}',
          }
        : undefined,
    );

    const componentId = 'packages/@scope/ui/src/btn.ts@BtnComponent';
    const middleware = mountMiddleware(updates, {
      moduleGraph: new Map([[scopedFile, { lastInvalidationTimestamp: 1 }]]),
    });
    const { res, getBody } = createMockResponse();
    const next = vi.fn();
    await middleware(
      {
        url: `/@ng/component?c=${encodeURIComponent(componentId)}&t=1`,
      } as Connect.IncomingMessage,
      res as any,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(getBody()).toBe(
      'export default function BtnComponent_UpdateMetadata() {}',
    );

    const plugin = liveReloadPlugin(updates);
    const ssrCode = await (plugin.load as any).handler(
      `\0file:///@ng/component?c=${encodeURIComponent(componentId)}&t=1`,
      { ssr: true },
    );
    expect(ssrCode).toBe(
      'export default function BtnComponent_UpdateMetadata() {}',
    );
  });

  it('falls back to canonical absolute path for files outside rootDir or starting with ..', () => {
    const updates = createAngularHmrStore('/Workspace/App');
    updates.getCanonicalFileName = (file) => file.toLowerCase();

    const outsideFile = normalizePath(resolve('/Workspace/External/Badge.ts'));
    updates.addClassName(outsideFile, 'BadgeComponent');
    updates.registerComponentPath(outsideFile);

    expect(updates.toComponentUpdateIds(outsideFile)).toEqual([
      `${outsideFile.toLowerCase()}@BadgeComponent`,
    ]);
    expect(
      updates.resolveComponentFileId(
        outsideFile.toLowerCase(),
        'BadgeComponent',
      ),
    ).toBe(outsideFile);

    const dotDotPrefixed = normalizePath(
      resolve('/Workspace/App/..foo/Bar.ts'),
    );
    updates.addClassName(dotDotPrefixed, 'BarComponent');
    updates.registerComponentPath(dotDotPrefixed);
    expect(updates.toComponentUpdateIds(dotDotPrefixed)).toEqual([
      `${dotDotPrefixed.toLowerCase()}@BarComponent`,
    ]);
  });

  it('resolves multiple rootDirs, disambiguates by className, and normalizes Windows separators', async () => {
    const appRoot = '/workspace/apps/my-app';
    const sharedRoot = '/workspace/libs/shared';
    const fallbackRoot = '/workspace';

    expect(
      resolveHmrRootDirs(
        { rootDirs: [appRoot, sharedRoot], rootDir: fallbackRoot },
        appRoot,
      ),
    ).toEqual([
      normalizePath(resolve(appRoot)),
      normalizePath(resolve(sharedRoot)),
    ]);
    expect(resolveHmrRootDirs({ rootDir: fallbackRoot }, appRoot)).toEqual([
      normalizePath(resolve(fallbackRoot)),
    ]);
    expect(resolveHmrRootDirs({}, appRoot)).toEqual([
      normalizePath(resolve(appRoot)),
    ]);

    const appButton = normalizePath(resolve(appRoot, 'src/Button.ts'));
    const sharedButton = normalizePath(resolve(sharedRoot, 'src/Button.ts'));
    const hmr = createAngularHmrStore(appRoot);
    hmr.getCanonicalFileName = (file) => file.toLowerCase();
    hmr.setRootDirs([appRoot, sharedRoot]);
    hmr.addClassName(appButton, 'AppButton');
    hmr.addClassName(sharedButton, 'SharedButton');
    hmr.registerComponentPath(appButton);
    hmr.registerComponentPath(sharedButton);
    hmr.setFileEmitter((file, className) =>
      file === sharedButton && className === 'SharedButton'
        ? {
            hmrUpdateCode:
              'export default function SharedButton_UpdateMetadata() {}',
          }
        : undefined,
    );

    expect(hmr.toComponentUpdateIds(appButton)).toEqual([
      'src/button.ts@AppButton',
    ]);
    expect(hmr.toComponentUpdateIds(sharedButton)).toEqual([
      'src/button.ts@SharedButton',
    ]);
    expect(hmr.resolveComponentFileId('src/button.ts', 'AppButton')).toBe(
      appButton,
    );
    expect(hmr.resolveComponentFileId('src/button.ts', 'SharedButton')).toBe(
      sharedButton,
    );
    expect(hmr.toComponentUpdateIds(sharedButton)[0]).not.toContain('\\');

    const middleware = mountMiddleware(hmr, {
      moduleGraph: new Map([
        [appButton, { lastInvalidationTimestamp: 1 }],
        [sharedButton, { lastInvalidationTimestamp: 1 }],
      ]),
    });
    const { res, getBody } = createMockResponse();
    await middleware(
      {
        url: `/@ng/component?c=${encodeURIComponent('src/button.ts@SharedButton')}&t=1`,
      } as Connect.IncomingMessage,
      res as any,
      vi.fn(),
    );
    expect(getBody()).toBe(
      'export default function SharedButton_UpdateMetadata() {}',
    );
  });
});

describe('liveReload compiler integration', () => {
  const originalNodeEnv = process.env['NODE_ENV'];
  const originalVitest = process.env['VITEST'];
  const originalCwd = process.cwd();
  const tempDirs: string[] = [];
  const servers: ViteDevServer[] = [];

  afterEach(async () => {
    while (servers.length > 0) {
      await servers.pop()!.close();
    }
    process.chdir(originalCwd);
    if (originalNodeEnv === undefined) {
      delete process.env['NODE_ENV'];
    } else {
      process.env['NODE_ENV'] = originalNodeEnv;
    }
    if (originalVitest === undefined) {
      delete process.env['VITEST'];
    } else {
      process.env['VITEST'] = originalVitest;
    }
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });

  function createFixture(files: Record<string, string>): string {
    const dir = mkdtempSync(
      join(realpathSync(tmpdir()), 'analog-live-reload-it-'),
    );
    tempDirs.push(dir);
    symlinkSync(
      resolve(import.meta.dirname, '../../../../node_modules'),
      join(dir, 'node_modules'),
      'junction',
    );
    mkdirSync(join(dir, 'src'), { recursive: true });
    writeFileSync(
      join(dir, 'tsconfig.app.json'),
      JSON.stringify({
        compilerOptions: {
          rootDir: '.',
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
          experimentalDecorators: true,
          strict: false,
          skipLibCheck: true,
          lib: ['ES2022', 'DOM'],
        },
        include: ['src/**/*.ts'],
      }),
    );
    for (const [relPath, content] of Object.entries(files)) {
      writeFileSync(join(dir, relPath), content);
    }
    return dir;
  }

  async function startServer(
    root: string,
    extra: {
      compilationBackend?: 'ngtsc' | 'compilation-api';
      base?: string;
      proxy?: ViteDevServer['config']['server']['proxy'];
      watch?: ViteDevServer['config']['server']['watch'];
    } = {},
  ): Promise<{ server: ViteDevServer; origin: string }> {
    process.env['NODE_ENV'] = 'development';
    delete process.env['VITEST'];
    process.chdir(root);

    const ctx = createAngularBuildContext({
      compilationBackend: extra.compilationBackend,
      workspaceRoot: root,
      tsconfig: join(root, 'tsconfig.app.json'),
      jit: false,
      liveReload: true,
    });
    const server = await createServer({
      root,
      cacheDir: join(root, '.vite'),
      base: extra.base,
      configFile: false,
      logLevel: 'silent',
      server: { port: 0, proxy: extra.proxy, watch: extra.watch },
      plugins: composeAngularPlugins(ctx),
    });
    await server.listen();
    servers.push(server);
    const addr = server.httpServer!.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Expected TCP server address');
    }
    return { server, origin: originOf(addr) };
  }

  it.each(['ngtsc', 'compilation-api'] as const)(
    'serves edits to App.ts using the component ID emitted by %s',
    async (compilationBackend) => {
      const source = `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-root', template: '<p>Before edit</p>' })
        export class App {}
      `;
      const root = createFixture({ 'src/App.ts': source });
      const { server, origin } = await startServer(root, {
        compilationBackend,
      });
      const compiled = await server.transformRequest('/src/App.ts');
      const id = compiled?.code.match(/src%2F[Aa]pp\.ts%40App/)?.[0];
      expect(id).toBeDefined();

      const send = vi.spyOn(server.ws, 'send');
      const file = join(root, 'src/App.ts');
      writeFileSync(file, source.replace('Before edit', 'After edit'));
      server.watcher.emit('change', file);
      await vi.waitFor(
        () => {
          expect(send).toHaveBeenCalledWith(
            'angular:component-update',
            expect.objectContaining({ id }),
          );
        },
        { timeout: 3000 },
      );

      const response = await fetch(`${origin}/src/@ng/component?c=${id}&t=1`);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('After edit');
    },
  );

  it('serves per-component HMR updates and broadcasts updates for every component in a multi-component file', async () => {
    const root = createFixture({
      'src/columns.ts': `
        import { Component, Directive } from '@angular/core';
        import { DatePipe } from '@angular/common';

        @Directive({ selector: '[acmeResizable]', standalone: true })
        export class Resizable {}

        const columnImports = [DatePipe];

        @Component({
          selector: 'acme-date-column',
          standalone: true,
          template: '<div>Date v1</div>',
          imports: columnImports,
        })
        export class DateColumn {}

        @Component({
          selector: 'acme-resizable-date-column',
          standalone: true,
          template: '<div>Resizable v1</div>',
          imports: [...columnImports, Resizable],
        })
        export class ResizableDateColumn extends DateColumn {}
      `,
      'src/trailing-class.ts': `
        import { Component } from '@angular/core';

        @Component({
          selector: 'acme-first',
          standalone: true,
          template: '<div>First v1</div>',
        })
        export class FirstComponent {}

        export class PlainHelper {
          value = 1;
        }
      `,
    });

    const { server, origin } = await startServer(root);
    const sentComponentIds = new Set<string>();
    const origSend = server.ws.send.bind(server.ws);
    server.ws.send = ((...args: Parameters<typeof server.ws.send>) => {
      if (args[0] === 'angular:component-update' && args[1]?.id) {
        sentComponentIds.add(decodeURIComponent(args[1].id));
      }
      return origSend(...args);
    }) as typeof server.ws.send;

    await server.transformRequest('/src/columns.ts');
    const columnsFile = join(root, 'src/columns.ts');
    writeFileSync(
      columnsFile,
      `
        import { Component, Directive } from '@angular/core';
        import { DatePipe } from '@angular/common';

        @Directive({ selector: '[acmeResizable]', standalone: true })
        export class Resizable {}

        const columnImports = [DatePipe];

        @Component({
          selector: 'acme-date-column',
          standalone: true,
          template: '<div>Date v2</div>',
          imports: columnImports,
        })
        export class DateColumn {}

        @Component({
          selector: 'acme-resizable-date-column',
          standalone: true,
          template: '<div>Resizable v2</div>',
          imports: [...columnImports, Resizable],
        })
        export class ResizableDateColumn extends DateColumn {}
      `,
    );
    await server.watcher.emit('change', columnsFile);
    await new Promise((r) => setTimeout(r, 350));

    expect(sentComponentIds).toContain('src/columns.ts@DateColumn');
    expect(sentComponentIds).toContain('src/columns.ts@ResizableDateColumn');

    const dateRes = await fetch(
      `${origin}/src/@ng/component?c=${encodeURIComponent('src/columns.ts@DateColumn')}&t=1`,
    );
    const dateCode = await dateRes.text();
    expect(dateRes.status).toBe(200);
    expect(dateCode).toContain('function DateColumn_UpdateMetadata');
    expect(dateCode).toContain('Date v2');
    expect(dateCode).not.toContain('ResizableDateColumn_UpdateMetadata');

    const resizableRes = await fetch(
      `${origin}/src/@ng/component?c=${encodeURIComponent('src/columns.ts@ResizableDateColumn')}&t=1`,
    );
    const resizableCode = await resizableRes.text();
    expect(resizableRes.status).toBe(200);
    expect(resizableCode).toContain(
      'function ResizableDateColumn_UpdateMetadata',
    );
    expect(resizableCode).toContain('Resizable v2');

    // Trailing non-component class must not clobber the earlier component's HMR update
    await server.transformRequest('/src/trailing-class.ts');
    const trailingFile = join(root, 'src/trailing-class.ts');
    writeFileSync(
      trailingFile,
      `
        import { Component } from '@angular/core';

        @Component({
          selector: 'acme-first',
          standalone: true,
          template: '<div>First v2</div>',
        })
        export class FirstComponent {}

        export class PlainHelper {
          value = 1;
        }
      `,
    );
    await server.watcher.emit('change', trailingFile);
    await new Promise((r) => setTimeout(r, 350));

    const trailingRes = await fetch(
      `${origin}/src/@ng/component?c=${encodeURIComponent('src/trailing-class.ts@FirstComponent')}&t=1`,
    );
    const trailingCode = await trailingRes.text();
    expect(trailingRes.status).toBe(200);
    expect(trailingCode).toContain('function FirstComponent_UpdateMetadata');
    expect(trailingCode).toContain('First v2');
  }, 60_000);

  it('proxies @ng/component requests for remote dev servers through Vite server.proxy', async () => {
    const remoteRoot = createFixture({
      'src/remote.component.ts': `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-remote', standalone: true, template: '<p>Remote v1</p>' })
        export class RemoteComponent {}
      `,
      'src/shared.component.ts': `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-remote-shared', standalone: true, template: '<p>Remote Shared v1</p>' })
        export class SharedComponent {}
      `,
    });
    const hostRoot = createFixture({
      'src/shared.component.ts': `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-host-shared', standalone: true, template: '<p>Host Shared v1</p>' })
        export class SharedComponent {}
      `,
    });

    const remote = await startServer(remoteRoot, { base: '/remote/' });
    const host = await startServer(hostRoot, {
      proxy: {
        '^/remote/': {
          target: remote.origin,
          ws: true,
        },
      },
    });

    // Load host's colliding component and invalidate it
    await host.server.transformRequest('/src/shared.component.ts');
    const hostSharedFile = join(hostRoot, 'src/shared.component.ts');
    writeFileSync(
      hostSharedFile,
      `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-host-shared', standalone: true, template: '<p>Host Shared v2</p>' })
        export class SharedComponent {}
      `,
    );
    await host.server.watcher.emit('change', hostSharedFile);

    // Load remote components through the host proxy and invalidate them on remote
    const remoteLoad = await fetch(
      `${host.origin}/remote/src/remote.component.ts`,
    );
    expect(remoteLoad.status).toBe(200);
    const remoteSharedLoad = await fetch(
      `${host.origin}/remote/src/shared.component.ts`,
    );
    expect(remoteSharedLoad.status).toBe(200);

    const remoteFile = join(remoteRoot, 'src/remote.component.ts');
    writeFileSync(
      remoteFile,
      `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-remote', standalone: true, template: '<p>Remote v2</p>' })
        export class RemoteComponent {}
      `,
    );
    const remoteSharedFile = join(remoteRoot, 'src/shared.component.ts');
    writeFileSync(
      remoteSharedFile,
      `
        import { Component } from '@angular/core';
        @Component({ selector: 'app-remote-shared', standalone: true, template: '<p>Remote Shared v2</p>' })
        export class SharedComponent {}
      `,
    );
    await remote.server.watcher.emit('change', remoteFile);
    await remote.server.watcher.emit('change', remoteSharedFile);
    await new Promise((r) => setTimeout(r, 400));

    // Unique remote component is forwarded to remote and returns its update
    const proxiedRemote = await fetch(
      `${host.origin}/remote/src/@ng/component?c=${encodeURIComponent('src/remote.component.ts@RemoteComponent')}&t=1`,
    );
    const proxiedRemoteCode = await proxiedRemote.text();
    expect(proxiedRemote.status).toBe(200);
    expect(proxiedRemoteCode).toContain(
      'function RemoteComponent_UpdateMetadata',
    );
    expect(proxiedRemoteCode).toContain('Remote v2');

    // Same relative path in host & remote still forwards to remote (not host's update)
    const proxiedShared = await fetch(
      `${host.origin}/remote/src/@ng/component?c=${encodeURIComponent('src/shared.component.ts@SharedComponent')}&t=1`,
    );
    const proxiedSharedCode = await proxiedShared.text();
    expect(proxiedShared.status).toBe(200);
    expect(proxiedSharedCode).toContain('Remote Shared v2');
    expect(proxiedSharedCode).not.toContain('Host Shared v2');
  }, 60_000);

  it.each(['ngtsc', 'compilation-api'] as const)(
    'gates %s TS logic edits to full reload, updates custom templateUrl and external CSS files, preserves stylesheet registry, and keeps initial SSR empty',
    async (compilationBackend) => {
      const root = createFixture({
        'src/app.component.ts': `
          import { Component } from '@angular/core';

          @Component({
            selector: 'app-root',
            standalone: true,
            templateUrl: './custom-view.html',
            styleUrl: './app.component.css',
            styles: ['.inline { color: blue; }'],
          })
          export class AppComponent {
            count = 1;
          }
        `,
        'src/custom-view.html': '<h1>Custom v1 {{ count }}</h1>',
        'src/app.component.css': '.title { color: red; }',
        'src/other.component.ts': `
          import { Component } from '@angular/core';

          @Component({
            selector: 'app-other',
            standalone: true,
            template: '<p>Other v1</p>',
          })
          export class OtherComponent {}
        `,
      });

      const { server, origin } = await startServer(root, {
        compilationBackend,
        watch: { ignored: ['**/*'] },
      });
      const wsEvents: Array<{
        type?: string;
        event?: string;
        id?: string;
        updates?: Array<{ type: string; path: string }>;
      }> = [];
      const origSend = server.ws.send.bind(server.ws);
      server.ws.send = ((...args: Parameters<typeof server.ws.send>) => {
        if (typeof args[0] === 'string') {
          wsEvents.push({
            event: args[0],
            id: args[1]?.id ? decodeURIComponent(args[1].id) : undefined,
          });
        } else if (args[0] && typeof args[0] === 'object') {
          wsEvents.push({
            type: args[0].type,
            updates:
              args[0].type === 'update'
                ? args[0].updates.map((u) => ({ type: u.type, path: u.path }))
                : undefined,
          });
        }
        return origSend(...args);
      }) as typeof server.ws.send;

      const waitForEvent = async (
        predicate: () => boolean,
        timeoutMs = 10_000,
      ) => {
        const deadline = Date.now() + timeoutMs;
        while (!predicate()) {
          if (Date.now() > deadline) {
            throw new Error(
              `Timed out waiting for HMR event; observed: ${JSON.stringify(wsEvents)}`,
            );
          }
          await new Promise((r) => setTimeout(r, 25));
        }
      };

      // 1. Initial load: transform components and verify SSR /@ng/component is empty
      const appTransformed = await server.transformRequest(
        '/src/app.component.ts',
      );
      await server.transformRequest('/src/other.component.ts');
      const styleIds = [
        ...(appTransformed?.code.matchAll(/["']([^"']+\.css)["']/g) ?? []),
      ].map((m) => m[1]);
      expect(styleIds.length).toBeGreaterThanOrEqual(2);
      const externalStyleUrl = styleIds[0].startsWith('/')
        ? styleIds[0]
        : `/${styleIds[0]}`;
      const inlineStyleId = styleIds[1];

      // Load the external stylesheet through Vite so the module graph tracks the live ?direct&ngcomp module
      const initialCssRes = await fetch(
        `${origin}${externalStyleUrl}?direct&ngcomp=ng-c1&e=0`,
      );
      expect(initialCssRes.status).toBe(200);
      expect(await initialCssRes.text()).toContain('color: red');

      const liveReload = server.config.plugins.find(
        (p) => p.name === 'analogjs-live-reload-plugin',
      )!;
      const loadHook = liveReload.load as any;
      const load = typeof loadHook === 'function' ? loadHook : loadHook.handler;
      const ssrInitial = load(
        `\0file:///@ng/component?c=${encodeURIComponent('src/app.component.ts@AppComponent')}&t=1`,
        { ssr: true },
      );
      expect(ssrInitial).toBe('');

      // 2. External template with non-matching filename hot-updates AppComponent without full-reload
      const templateFile = join(root, 'src/custom-view.html');
      writeFileSync(templateFile, '<h1>Custom v2 {{ count }}</h1>');
      server.watcher.emit('change', templateFile);
      await waitForEvent(() =>
        wsEvents.some(
          (e) =>
            e.event === 'angular:component-update' &&
            e.id === 'src/app.component.ts@AppComponent',
        ),
      );
      expect(wsEvents.some((e) => e.type === 'full-reload')).toBe(false);

      const templateUpdateRes = await fetch(
        `${origin}/src/@ng/component?c=${encodeURIComponent('src/app.component.ts@AppComponent')}&t=2`,
      );
      const templateUpdateCode = await templateUpdateRes.text();
      expect(templateUpdateRes.status).toBe(200);
      expect(templateUpdateCode).toContain('Custom v2');

      // 3. Full document load (transformIndexHtml) clears pending updates
      await server.transformIndexHtml('/', '<html><body></body></html>');
      const afterReloadRes = await fetch(
        `${origin}/src/@ng/component?c=${encodeURIComponent('src/app.component.ts@AppComponent')}&t=3`,
      );
      expect(await afterReloadRes.text()).toBe('');

      // 4. Editing TS class logic triggers full-reload instead of component HMR
      wsEvents.length = 0;
      const appFile = join(root, 'src/app.component.ts');
      writeFileSync(
        appFile,
        `
          import { Component } from '@angular/core';

          @Component({
            selector: 'app-root',
            standalone: true,
            templateUrl: './custom-view.html',
            styleUrl: './app.component.css',
            styles: ['.inline { color: blue; }'],
          })
          export class AppComponent {
            count = 2;
          }
        `,
      );
      server.watcher.emit('change', appFile);
      await waitForEvent(() => wsEvents.some((e) => e.type === 'full-reload'));

      expect(wsEvents.some((e) => e.event === 'angular:component-update')).toBe(
        false,
      );

      const afterLogicEditRes = await fetch(
        `${origin}/src/@ng/component?c=${encodeURIComponent('src/app.component.ts@AppComponent')}&t=4`,
      );
      expect(await afterLogicEditRes.text()).toBe('');

      // 5. Incremental TS edit on another component preserves AppComponent's stylesheet in the registry
      wsEvents.length = 0;
      const otherFile = join(root, 'src/other.component.ts');
      writeFileSync(
        otherFile,
        `
          import { Component } from '@angular/core';

          @Component({
            selector: 'app-other',
            standalone: true,
            template: '<p>Other v2</p>',
          })
          export class OtherComponent {}
        `,
      );
      server.watcher.emit('change', otherFile);
      await waitForEvent(() =>
        wsEvents.some(
          (e) =>
            e.event === 'angular:component-update' &&
            e.id === 'src/other.component.ts@OtherComponent',
        ),
      );

      const inlineStyleUrl = inlineStyleId.startsWith('/')
        ? inlineStyleId
        : `/${inlineStyleId}`;
      const styleRes = await fetch(
        `${origin}${inlineStyleUrl}?direct&ngcomp=ng-c1&e=0`,
      );
      expect(styleRes.status).toBe(200);
      expect(await styleRes.text()).toContain('color: blue');

      // 6. Editing external component stylesheet sends css-update and serves updated CSS
      wsEvents.length = 0;
      const cssFile = join(root, 'src/app.component.css');
      writeFileSync(cssFile, '.title { color: green; }');
      server.watcher.emit('change', cssFile);
      await waitForEvent(() =>
        wsEvents.some(
          (e) =>
            e.type === 'update' &&
            e.updates?.some(
              (u) => u.type === 'css-update' && u.path.includes('ngcomp=ng-c1'),
            ),
        ),
      );

      const updatedCssRes = await fetch(
        `${origin}${externalStyleUrl}?direct&ngcomp=ng-c1&e=0`,
      );
      expect(updatedCssRes.status).toBe(200);
      expect(await updatedCssRes.text()).toContain('color: green');
    },
    60_000,
  );

  it.each(['ngtsc', 'compilation-api'] as const)(
    'resolves HMR component update ids relative to tsconfig rootDir when Vite runs from a nested app folder (%s)',
    async (compilationBackend) => {
      const repoRoot = mkdtempSync(
        join(realpathSync(tmpdir()), 'analog-monorepo-hmr-'),
      );
      tempDirs.push(repoRoot);
      symlinkSync(
        resolve(import.meta.dirname, '../../../../node_modules'),
        join(repoRoot, 'node_modules'),
        'junction',
      );

      const appRoot = join(repoRoot, 'apps/my-app');
      const componentFile = join(appRoot, 'src/app/foo.component.ts');
      mkdirSync(join(appRoot, 'src/app'), { recursive: true });

      writeFileSync(
        join(repoRoot, 'tsconfig.base.json'),
        JSON.stringify({
          compilerOptions: {
            rootDir: '.',
          },
        }),
      );
      writeFileSync(
        join(appRoot, 'tsconfig.app.json'),
        JSON.stringify({
          extends: '../../tsconfig.base.json',
          compilerOptions: {
            target: 'ES2022',
            module: 'ES2022',
            moduleResolution: 'bundler',
            experimentalDecorators: true,
            strict: false,
            skipLibCheck: true,
            lib: ['ES2022', 'DOM'],
          },
          include: ['src/**/*.ts'],
        }),
      );
      writeFileSync(
        componentFile,
        `
          import { Component } from '@angular/core';
          @Component({ selector: 'app-foo', standalone: true, template: '<div>Foo v1</div>' })
          export class FooComponent {}
        `,
      );

      const { server, origin } = await startServer(appRoot, {
        compilationBackend,
      });
      const sentComponentIds = new Set<string>();
      const origSend = server.ws.send.bind(server.ws);
      server.ws.send = ((...args: Parameters<typeof server.ws.send>) => {
        if (args[0] === 'angular:component-update' && args[1]?.id) {
          sentComponentIds.add(decodeURIComponent(args[1].id));
        }
        return origSend(...args);
      }) as typeof server.ws.send;

      const initial = await server.transformRequest(
        '/src/app/foo.component.ts',
      );
      expect(initial?.code).toContain('apps/my-app/src/app/foo.component.ts');

      writeFileSync(
        componentFile,
        `
          import { Component } from '@angular/core';
          @Component({ selector: 'app-foo', standalone: true, template: '<div>Foo v2</div>' })
          export class FooComponent {}
        `,
      );
      server.watcher.emit('change', componentFile);
      await vi.waitFor(
        () => {
          expect(sentComponentIds).toContain(
            'apps/my-app/src/app/foo.component.ts@FooComponent',
          );
        },
        { timeout: 5000 },
      );

      expect(sentComponentIds).not.toContain(
        'src/app/foo.component.ts@FooComponent',
      );

      const hmrRes = await fetch(
        `${origin}/@ng/component?c=${encodeURIComponent('apps/my-app/src/app/foo.component.ts@FooComponent')}&t=1`,
      );
      const hmrCode = await hmrRes.text();
      expect(hmrRes.status).toBe(200);
      expect(hmrCode).toContain('function FooComponent_UpdateMetadata');
      expect(hmrCode).toContain('Foo v2');
    },
    60_000,
  );
});
