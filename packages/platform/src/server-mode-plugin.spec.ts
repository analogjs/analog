import { resolve } from 'node:path';
import { normalizePath } from 'vite';
import { describe, expect, it } from 'vitest';
import { SERVER_MODE_ID, serverModePlugin } from './server-mode-plugin.js';

describe('serverModePlugin', () => {
  const [plugin] = serverModePlugin();
  const resolveIdHook = plugin.resolveId as {
    filter: { id: RegExp };
    handler: (id: string) => string | undefined;
  };
  const loadHook = plugin.load as {
    filter: { id: RegExp };
    handler: (id: string) => string | undefined;
  };
  const resolveId = resolveIdHook.handler;
  const load = loadHook.handler;

  it('serves a module that sets ngServerMode before app modules evaluate', () => {
    expect(resolveIdHook.filter.id.test(SERVER_MODE_ID)).toBe(true);
    const resolved = resolveId(SERVER_MODE_ID);

    expect(resolved).toBe(`\0${SERVER_MODE_ID}`);
    expect(loadHook.filter.id.test(resolved!)).toBe(true);
    expect(load(resolved!)).toContain('globalThis.ngServerMode = true;');
  });

  it('ignores other ids', () => {
    expect(resolveIdHook.filter.id.test('/src/main.server.ts')).toBe(false);
    expect(resolveIdHook.filter.id.test(`\0${SERVER_MODE_ID}`)).toBe(false);
    expect(loadHook.filter.id.test(SERVER_MODE_ID)).toBe(false);
    expect(loadHook.filter.id.test('/src/main.server.ts')).toBe(false);
    expect(resolveId('/src/main.server.ts')).toBeUndefined();
    expect(load('/src/main.server.ts')).toBeUndefined();
  });

  describe('SSR entry', () => {
    function setup(entryServer?: string, root = '/app') {
      const [entryPlugin] = serverModePlugin(entryServer);
      const transformHook = entryPlugin.transform as {
        filter: { id: RegExp };
        handler: (code: string, id: string, options?: { ssr?: boolean }) => any;
      };
      const initialFilter = transformHook.filter.id;
      (entryPlugin.configResolved as any)({ root });
      const resolvedEntry = normalizePath(
        resolve(root, entryServer ?? 'src/main.server.ts'),
      );
      return {
        initialFilter,
        resolvedFilter: transformHook.filter.id,
        resolvedEntry,
        transform: (code: string, id: string, ssr: boolean) =>
          transformHook.handler(code, id, { ssr }),
      };
    }

    it('imports the server mode module first', () => {
      const { initialFilter, resolvedFilter, resolvedEntry, transform } =
        setup();

      expect(initialFilter.test(resolvedEntry)).toBe(true);
      expect(resolvedFilter.test(resolvedEntry)).toBe(true);
      expect(resolvedFilter.test(resolvedEntry.replace(/\//g, '\\'))).toBe(
        true,
      );
      expect(resolvedFilter.test('/other/src/main.server.ts')).toBe(false);
      expect(resolvedFilter.test(`${resolvedEntry}?v=1`)).toBe(false);
      expect(transform('export default {};', resolvedEntry, true).code).toBe(
        `import "${SERVER_MODE_ID}";\nexport default {};`,
      );
    });

    it('leaves other modules and the client build alone', () => {
      const { initialFilter, resolvedFilter, resolvedEntry, transform } = setup(
        'src/main-custom.server.ts',
      );
      const defaultEntry = normalizePath(resolve('/app', 'src/main.server.ts'));

      expect(initialFilter.test(resolvedEntry)).toBe(true);
      expect(initialFilter.test(defaultEntry)).toBe(false);
      expect(resolvedFilter.test(resolvedEntry)).toBe(true);
      expect(resolvedFilter.test(defaultEntry)).toBe(false);
      expect(transform('', defaultEntry, true)).toBeUndefined();
      expect(transform('', resolvedEntry, false)).toBeUndefined();
    });

    it('escapes regex metacharacters in custom entryServer paths', () => {
      const { resolvedFilter, resolvedEntry, transform } = setup(
        'src/(ssr)/[entry]+.server.ts',
      );

      expect(resolvedFilter.test(resolvedEntry)).toBe(true);
      expect(resolvedFilter.test('/app/src/ssr/entry.server.ts')).toBe(false);
      expect(transform('export default {};', resolvedEntry, true).code).toBe(
        `import "${SERVER_MODE_ID}";\nexport default {};`,
      );
    });
  });
});
