import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createServer, normalizePath, resolveConfig } from 'vite';

import { angular } from '../angular-vite-plugin.js';
import {
  loadAngularVirtualModule,
  resolveAngularVirtualId,
  virtualModulesPlugin,
} from '../virtual-modules-plugin.js';
import {
  VIRTUAL_RAW_PREFIX,
  parseVirtualRawId,
  toVirtualRawId,
} from './virtual-ids.js';
import {
  loadVirtualRawModule,
  registerVirtualRawPath,
  resolveAllowedVirtualRawPath,
  rewriteHtmlRawImport,
} from './virtual-resources.js';

const tempDirs: string[] = [];

function createFixture(): {
  workDir: string;
  root: string;
  outsideDir: string;
  envFile: string;
  outsideFile: string;
  outsideHtml: string;
  templateFile: string;
  componentFile: string;
} {
  const workDir = mkdtempSync(join(tmpdir(), 'analog-virtual-raw-sec-'));
  tempDirs.push(workDir);

  const root = join(workDir, 'app');
  const outsideDir = join(workDir, 'outside');
  mkdirSync(join(root, 'src'), { recursive: true });
  mkdirSync(outsideDir, { recursive: true });

  const envFile = normalizePath(join(root, '.env'));
  const outsideFile = normalizePath(join(outsideDir, 'secret.txt'));
  const outsideHtml = normalizePath(join(outsideDir, 'secret.html'));
  const templateFile = normalizePath(join(root, 'src', 'app.component.html'));
  const componentFile = normalizePath(join(root, 'src', 'app.component.ts'));

  writeFileSync(envFile, 'SECRET_KEY=in-root-env\n', 'utf-8');
  writeFileSync(outsideFile, 'OUTSIDE_SECRET=outside-root\n', 'utf-8');
  writeFileSync(outsideHtml, '<h1>OUTSIDE_HTML</h1>\n', 'utf-8');
  writeFileSync(templateFile, '<h1>Hello</h1>\n', 'utf-8');
  writeFileSync(componentFile, 'export class AppComponent {}\n', 'utf-8');

  return {
    workDir,
    root: normalizePath(root),
    outsideDir: normalizePath(outsideDir),
    envFile,
    outsideFile,
    outsideHtml,
    templateFile,
    componentFile,
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('virtual raw module access control', () => {
  it('refuses un-emitted virtual raw ids in both resolveId and load', async () => {
    const { root, envFile, outsideFile, templateFile } = createFixture();
    const resolvedConfig = await resolveConfig(
      { configFile: false, root },
      'serve',
    );
    const allowedVirtualRawPaths = new Set<string>();
    const addWatchFile = vi.fn();

    for (const target of [envFile, outsideFile, templateFile]) {
      const virtualId = toVirtualRawId(target);

      expect(
        resolveAngularVirtualId(virtualId, undefined, {
          jit: true,
          resolvedConfig,
          allowedVirtualRawPaths,
        }),
      ).toBeUndefined();

      expect(
        await loadAngularVirtualModule(
          { addWatchFile },
          virtualId,
          resolvedConfig,
          allowedVirtualRawPaths,
        ),
      ).toBeUndefined();

      expect(
        await loadAngularVirtualModule(
          { addWatchFile },
          `\0${virtualId}`,
          resolvedConfig,
          allowedVirtualRawPaths,
        ),
      ).toBeUndefined();
    }

    expect(addWatchFile).not.toHaveBeenCalled();
  });

  it('resolves and loads virtual raw ids emitted by the plugin', async () => {
    const { root, templateFile, componentFile } = createFixture();
    const resolvedConfig = await resolveConfig(
      { configFile: false, root },
      'serve',
    );
    const allowedVirtualRawPaths = new Set<string>();
    const addWatchFile = vi.fn();

    const emittedId = resolveAngularVirtualId(
      'angular:jit:template:file;./app.component.html',
      componentFile,
      { jit: true, resolvedConfig, allowedVirtualRawPaths },
    );

    expect(emittedId).toBe(toVirtualRawId(templateFile));

    const resolvedId = resolveAngularVirtualId(emittedId!, undefined, {
      jit: true,
      resolvedConfig,
      allowedVirtualRawPaths,
    });
    expect(resolvedId).toBe(`\0${emittedId}`);

    const loaded = await loadAngularVirtualModule(
      { addWatchFile },
      resolvedId!,
      resolvedConfig,
      allowedVirtualRawPaths,
    );
    expect(loaded).toBe(`export default ${JSON.stringify('<h1>Hello</h1>\n')}`);
    expect(addWatchFile).toHaveBeenCalledWith(templateFile);
  });

  it('enforces Vite server.fs allow/deny rules in dev even if a path is in the allowlist', async () => {
    const { root, envFile, outsideFile, outsideHtml, componentFile } =
      createFixture();
    const resolvedConfig = await resolveConfig(
      { configFile: false, root },
      'serve',
    );
    const allowedPaths = new Set<string>();
    const addWatchFile = vi.fn();

    // Registration refuses .env and files outside server.fs.allow in dev
    expect(
      registerVirtualRawPath(allowedPaths, envFile, resolvedConfig),
    ).toBeUndefined();
    expect(
      registerVirtualRawPath(allowedPaths, outsideFile, resolvedConfig),
    ).toBeUndefined();
    expect(
      rewriteHtmlRawImport(
        '../../outside/secret.html?raw',
        componentFile,
        allowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
    expect(allowedPaths.size).toBe(0);

    // Defense-in-depth: even if pre-populated, load/resolve refuse denied paths in dev
    allowedPaths.add(envFile);
    allowedPaths.add(outsideHtml);

    expect(
      resolveAllowedVirtualRawPath(
        toVirtualRawId(envFile),
        allowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
    expect(
      await loadVirtualRawModule(
        { addWatchFile },
        `\0${toVirtualRawId(outsideHtml)}`,
        allowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
    expect(addWatchFile).not.toHaveBeenCalled();
  });

  it('allows registered paths outside Vite root during production builds', async () => {
    const { root, outsideHtml } = createFixture();
    const buildConfig = await resolveConfig(
      { configFile: false, root },
      'build',
    );
    const allowedPaths = new Set<string>();
    const addWatchFile = vi.fn();

    const emittedId = registerVirtualRawPath(
      allowedPaths,
      outsideHtml,
      buildConfig,
    );
    expect(emittedId).toBe(toVirtualRawId(outsideHtml));

    const loaded = await loadVirtualRawModule(
      { addWatchFile },
      `\0${emittedId}`,
      allowedPaths,
      buildConfig,
    );
    expect(loaded).toBe(
      `export default ${JSON.stringify('<h1>OUTSIDE_HTML</h1>\n')}`,
    );
  });

  it('supports Vitest fsModuleCache restarts while still blocking server.fs denied paths', async () => {
    const { root, templateFile, envFile, outsideFile } = createFixture();
    const resolvedConfig = await resolveConfig(
      { configFile: false, root },
      'serve',
    );
    (resolvedConfig as unknown as { test: { fsModuleCache: boolean } }).test = {
      fsModuleCache: true,
    };

    const emptyAllowedPaths = new Set<string>();
    const addWatchFile = vi.fn();

    // Legitimate template inside root works even with an empty in-memory set
    const loaded = await loadVirtualRawModule(
      { addWatchFile },
      `\0${toVirtualRawId(templateFile)}`,
      emptyAllowedPaths,
      resolvedConfig,
    );
    expect(loaded).toBe(`export default ${JSON.stringify('<h1>Hello</h1>\n')}`);

    // Denied paths are still blocked
    expect(
      await loadVirtualRawModule(
        { addWatchFile },
        `\0${toVirtualRawId(envFile)}`,
        emptyAllowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
    expect(
      await loadVirtualRawModule(
        { addWatchFile },
        `\0${toVirtualRawId(outsideFile)}`,
        emptyAllowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
  });

  it('rejects .html?raw requests without an importer or with non-.html pathnames', async () => {
    const { root, envFile, outsideHtml, componentFile } = createFixture();
    const resolvedConfig = await resolveConfig(
      { configFile: false, root },
      'serve',
    );
    const allowedPaths = new Set<string>();

    // No importer (direct HTTP request)
    expect(
      rewriteHtmlRawImport(
        `${outsideHtml}?raw`,
        undefined,
        allowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();

    // Query injection: pathname is not .html
    expect(
      rewriteHtmlRawImport(
        `${envFile}?.html?raw`,
        componentFile,
        allowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
    expect(
      rewriteHtmlRawImport(
        '/etc/passwd?.html?raw',
        componentFile,
        allowedPaths,
        resolvedConfig,
      ),
    ).toBeUndefined();
    expect(allowedPaths.size).toBe(0);
  });

  it('rejects malformed, relative, unnormalized, or tampered virtual raw ids', () => {
    const { templateFile } = createFixture();
    const validId = toVirtualRawId(templateFile);

    expect(parseVirtualRawId(validId)).toBe(templateFile);
    expect(parseVirtualRawId(`\0${validId}`)).toBe(templateFile);

    expect(parseVirtualRawId(VIRTUAL_RAW_PREFIX)).toBeUndefined();
    expect(
      parseVirtualRawId(`${VIRTUAL_RAW_PREFIX}test-raw-id`),
    ).toBeUndefined();
    expect(
      parseVirtualRawId(toVirtualRawId('relative/app.html')),
    ).toBeUndefined();
    expect(
      parseVirtualRawId(toVirtualRawId(`${templateFile}\0.html`)),
    ).toBeUndefined();
    expect(
      parseVirtualRawId(
        toVirtualRawId(`${templateFile}/../app.component.html`),
      ),
    ).toBeUndefined();
    expect(parseVirtualRawId(`${validId}?foo=bar`)).toBeUndefined();
    expect(parseVirtualRawId(`${validId}=`)).toBeUndefined();
  });

  it('evicts unlinked template files from the virtual raw allowlist', async () => {
    const { root, templateFile, componentFile } = createFixture();
    const resolvedConfig = await resolveConfig(
      { configFile: false, root },
      'serve',
    );
    const plugin = virtualModulesPlugin({ jit: true });
    (plugin.configResolved as (config: typeof resolvedConfig) => void)(
      resolvedConfig,
    );

    const listeners = new Map<string, (...args: unknown[]) => void>();
    (plugin.configureServer as (server: unknown) => void)({
      watcher: {
        on: (event: string, fn: (...args: unknown[]) => void) =>
          listeners.set(event, fn),
        off: (event: string) => listeners.delete(event),
      },
      httpServer: {
        once: vi.fn(),
      },
    });

    const resolveIdHook = plugin.resolveId as any;
    const resolveId = (
      typeof resolveIdHook === 'function'
        ? resolveIdHook
        : resolveIdHook.handler
    ) as (id: string, importer?: string) => string | undefined;

    const emittedId = resolveId('./app.component.html?raw', componentFile);
    expect(emittedId).toBe(toVirtualRawId(templateFile));
    expect(resolveId(emittedId!)).toBe(`\0${emittedId}`);

    listeners.get('unlink')?.(templateFile);

    expect(resolveId(emittedId!)).toBeUndefined();
  });

  it('blocks arbitrary file reads over HTTP on a real Vite dev server', async () => {
    const { root, envFile, outsideFile, outsideHtml } = createFixture();
    writeFileSync(
      join(root, 'index.html'),
      '<!doctype html><html><body><script type="module" src="/src/main.ts"></script></body></html>\n',
      'utf-8',
    );
    writeFileSync(
      join(root, 'tsconfig.app.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'ES2022',
          moduleResolution: 'bundler',
        },
        files: ['src/main.ts'],
      }),
      'utf-8',
    );
    writeFileSync(
      join(root, 'src', 'main.ts'),
      'import tpl from "./app.component.html?raw";\nexport const html = tpl;\n',
      'utf-8',
    );

    const server = await createServer({
      configFile: false,
      root,
      server: { host: '127.0.0.1', port: 0 },
      plugins: [angular({ tsconfig: join(root, 'tsconfig.app.json') })],
      logLevel: 'silent',
    });

    try {
      await server.listen();
      const address = server.httpServer?.address();
      if (!address || typeof address === 'string') {
        throw new Error('Expected TCP dev server address');
      }
      const base = `http://127.0.0.1:${address.port}`;
      const pfx = `${base}/@id/${VIRTUAL_RAW_PREFIX}`;
      const x00Pfx = `${base}/@id/__x00__${VIRTUAL_RAW_PREFIX}`;
      const b64 = (s: string) => Buffer.from(s, 'utf-8').toString('base64url');

      const blockedUrls = [
        `${pfx}${b64(envFile)}`,
        `${pfx}${b64(outsideFile)}`,
        `${x00Pfx}${b64(envFile)}`,
        `${x00Pfx}${b64(outsideFile)}`,
        `${base}/@id/${envFile}?.html?raw`,
        `${base}/@id/${outsideHtml}?raw&import`,
      ];

      for (const url of blockedUrls) {
        const res = await fetch(url);
        const body = await res.text();
        expect(body).not.toContain('SECRET_KEY');
        expect(body).not.toContain('OUTSIDE_SECRET');
        expect(body).not.toContain('OUTSIDE_HTML');
      }

      // Legitimate template import through main.ts still works
      const mainRes = await fetch(`${base}/src/main.ts`);
      expect(mainRes.status).toBe(200);
      const mainBody = await mainRes.text();
      const match = mainBody.match(
        /\/@id\/virtual:@analogjs\/vite-plugin-angular:raw:[A-Za-z0-9_-]+/,
      );
      expect(match).not.toBeNull();

      const tplRes = await fetch(`${base}${match![0]}`);
      expect(tplRes.status).toBe(200);
      expect(await tplRes.text()).toContain('<h1>Hello</h1>');
    } finally {
      await server.close();
    }
  });
});
