import { rolldown } from 'rolldown';
import type { Plugin } from 'vite';
import { describe, expect, it } from 'vitest';
import { jitPlugin } from './angular-jit-plugin.js';
import { compilationApiPlugin } from './compilation-api/compilation-api-plugin.js';
import { componentStylesPlugin } from './component-styles-plugin.js';
import { encapsulationPlugin } from './encapsulation-plugin.js';
import { fastCompilePlugin } from './fast-compile-plugin.js';
import { liveReloadPlugin } from './live-reload-plugin.js';
import { ngpCompilePlugin } from './ngp-compile-plugin.js';
import { ngtscCompilePlugin } from './ngtsc-compile-plugin.js';
import { cssExtensionStyleResolverPlugin } from './utils/css-extension-resolver.js';
import { virtualModulesPlugin } from './virtual-modules-plugin.js';

type IdFilterValue =
  | string
  | RegExp
  | readonly (string | RegExp)[]
  | {
      include?: string | RegExp | readonly (string | RegExp)[];
      exclude?: string | RegExp | readonly (string | RegExp)[];
    };

function toPatternList(
  value: string | RegExp | readonly (string | RegExp)[] | undefined,
): readonly (string | RegExp)[] | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'string' || value instanceof RegExp ? [value] : value;
}

function matchesPattern(pattern: string | RegExp, id: string): boolean {
  if (pattern instanceof RegExp) {
    pattern.lastIndex = 0;
    return pattern.test(id);
  }
  return id.includes(pattern);
}

function matchesIdFilter(
  filter: IdFilterValue | undefined,
  id: string,
): boolean {
  if (!filter) return true;
  if (
    typeof filter === 'string' ||
    filter instanceof RegExp ||
    Array.isArray(filter)
  ) {
    const include = toPatternList(
      filter as string | RegExp | (string | RegExp)[],
    );
    return include!.some((p) => matchesPattern(p, id));
  }
  const { include, exclude } = filter as {
    include?: string | RegExp | readonly (string | RegExp)[];
    exclude?: string | RegExp | readonly (string | RegExp)[];
  };
  const excludeList = toPatternList(exclude);
  if (excludeList?.some((p) => matchesPattern(p, id))) {
    return false;
  }
  const includeList = toPatternList(include);
  if (includeList && includeList.length > 0) {
    return includeList.some((p) => matchesPattern(p, id));
  }
  return true;
}

function getHookIdFilter(
  plugin: Plugin,
  hook: 'resolveId' | 'load' | 'transform',
): IdFilterValue | undefined {
  const hookObj = plugin[hook] as
    | { filter?: { id?: IdFilterValue } }
    | undefined;
  return hookObj?.filter?.id;
}

describe('Vite / Rolldown hook filters', () => {
  describe('virtualModulesPlugin', () => {
    const plugin = virtualModulesPlugin({ jit: true });
    const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');
    const loadFilter = getHookIdFilter(plugin, 'load');

    it('matches all supported virtual, jit, html?raw, and style?inline ids in resolveId', () => {
      expect(resolveIdFilter).toBeDefined();

      for (const id of [
        'virtual:@analogjs/vite-plugin-angular:raw:L3NyYy9hcHAuaHRtbA',
        'angular:jit:template:file;./app.component.html',
        'angular:jit:style:file;./app.component.scss',
        './app.component.html?raw',
        '/src/app/app.component.html?raw',
        'C:\\workspace\\src\\app.component.html?raw',
        './app.component.html?t=123&raw',
        './app.component.html?raw=1&t=123',
        './app.component.css?inline',
        './app.component.scss?inline',
        './app.component.sass?inline',
        './app.component.less?inline',
        'C:/workspace/src/app.component.scss?inline',
      ]) {
        expect({ id, matched: matchesIdFilter(resolveIdFilter, id) }).toEqual({
          id,
          matched: true,
        });
      }

      for (const id of [
        '/src/app/app.component.ts',
        '/src/app/app.component.html',
        '/src/app/app.component.html?rawish',
        '/src/app/app.component.css',
        '/src/app/app.component.css?inline&extra=1',
        'node_modules/@angular/core/fesm2022/core.mjs',
      ]) {
        expect({ id, matched: matchesIdFilter(resolveIdFilter, id) }).toEqual({
          id,
          matched: false,
        });
      }
    });

    it('matches virtual raw ids (with or without \\0) and style?inline ids in load', () => {
      expect(loadFilter).toBeDefined();

      for (const id of [
        '\0virtual:@analogjs/vite-plugin-angular:raw:L3NyYy9hcHAuaHRtbA',
        'virtual:@analogjs/vite-plugin-angular:raw:L3NyYy9hcHAuaHRtbA',
        '/src/app/app.component.css?inline',
        '/src/app/app.component.scss?inline',
        'C:\\workspace\\src\\app.component.less?inline',
      ]) {
        expect({ id, matched: matchesIdFilter(loadFilter, id) }).toEqual({
          id,
          matched: true,
        });
      }

      for (const id of [
        './app.component.html?raw',
        'angular:jit:template:file;./app.component.html',
        '/src/app/app.component.ts',
        '/src/app/app.component.css',
      ]) {
        expect({ id, matched: matchesIdFilter(loadFilter, id) }).toEqual({
          id,
          matched: false,
        });
      }
    });
  });

  describe('ngpCompilePlugin', () => {
    it('filters resolveId, load, and transform and widens transform filter on registerSourceFormat', () => {
      const plugin = ngpCompilePlugin({ jit: false });
      const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');
      const loadFilter = getHookIdFilter(plugin, 'load');
      const transformFilter = getHookIdFilter(plugin, 'transform');

      expect(resolveIdFilter).toBeDefined();
      expect(loadFilter).toBeDefined();
      expect(transformFilter).toBeDefined();

      expect(
        matchesIdFilter(resolveIdFilter, '/@analog/ngp-overlay-clear.js'),
      ).toBe(true);
      expect(matchesIdFilter(resolveIdFilter, '/src/app.ts')).toBe(false);
      expect(
        matchesIdFilter(loadFilter, '\0/@analog/ngp-overlay-clear.js'),
      ).toBe(true);
      expect(matchesIdFilter(loadFilter, '/src/app.ts')).toBe(false);

      // Default transform filter: TS files only, excluding node_modules/raw/type=script/@ng/component
      expect(matchesIdFilter(transformFilter, '/src/app.component.ts')).toBe(
        true,
      );
      expect(matchesIdFilter(transformFilter, 'C:\\src\\app.mts')).toBe(true);
      expect(matchesIdFilter(transformFilter, '/src/app.cts?t=123')).toBe(true);

      expect(matchesIdFilter(transformFilter, '/src/app.js')).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.html')).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.css')).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.tsx')).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.tsrx')).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.ts?raw')).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.ts?t=1&raw')).toBe(
        false,
      );
      expect(
        matchesIdFilter(transformFilter, '/node_modules/pkg/index.ts'),
      ).toBe(false);
      expect(matchesIdFilter(transformFilter, '/src/app.ts?type=script')).toBe(
        false,
      );
      expect(matchesIdFilter(transformFilter, '/@ng/component?c=app.ts')).toBe(
        false,
      );

      // Registering a custom source format widens transform filter so custom extensions pass
      plugin.api.ngp.registerSourceFormat({
        name: 'tsrx',
        include: '**/*.tsrx',
        test: (file: string) => file.endsWith('.tsrx'),
        toScanSource: (code: string) => code,
        lower: async (code: string) => ({
          code,
          mapToSource: () => ({}),
          toSourceLocation: () => null,
        }),
      });

      const widenedFilter = getHookIdFilter(plugin, 'transform');
      expect(matchesIdFilter(widenedFilter, '/src/app.tsrx')).toBe(true);
      expect(matchesIdFilter(widenedFilter, 'C:\\src\\app.tsrx')).toBe(true);
      expect(matchesIdFilter(widenedFilter, '/src/app.ts')).toBe(true);
      // Exclusions still apply after widening
      expect(matchesIdFilter(widenedFilter, '/node_modules/pkg/app.tsrx')).toBe(
        false,
      );
      expect(matchesIdFilter(widenedFilter, '/src/app.tsrx?raw')).toBe(false);
      expect(matchesIdFilter(widenedFilter, '/src/app.tsrx?type=script')).toBe(
        false,
      );
      expect(matchesIdFilter(widenedFilter, '/@ng/component?c=app.tsrx')).toBe(
        false,
      );
    });
  });

  describe('cssExtensionStyleResolverPlugin', () => {
    const plugin = cssExtensionStyleResolverPlugin();
    const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');

    it('matches bare .css specifiers with optional queries and rejects non-bare or non-css ids', () => {
      expect(resolveIdFilter).toBeDefined();

      for (const id of [
        '@angular/material/prebuilt-themes/azure-blue.css',
        'some-pkg/theme.css',
        'some-pkg/theme.css?inline',
        'some-pkg/theme.css?module',
      ]) {
        expect({ id, matched: matchesIdFilter(resolveIdFilter, id) }).toEqual({
          id,
          matched: true,
        });
      }

      for (const id of [
        './styles.css',
        '../styles.css',
        '/src/styles.css',
        'C:/src/styles.css',
        '\0virtual.css',
        'data:text/css,body{}.css',
        'virtual:styles.css',
        'tailwindcss-primeui',
        '@angular/core',
        'some-pkg/theme.scss',
        'some-pkg/theme.css.js',
      ]) {
        expect({ id, matched: matchesIdFilter(resolveIdFilter, id) }).toEqual({
          id,
          matched: false,
        });
      }
    });
  });

  describe('componentStylesPlugin and encapsulationPlugin', () => {
    const stylesPlugin = componentStylesPlugin();
    const encapPlugin = encapsulationPlugin();
    const filters = [
      getHookIdFilter(stylesPlugin, 'resolveId'),
      getHookIdFilter(stylesPlugin, 'load'),
      getHookIdFilter(encapPlugin, 'transform'),
    ];

    it('matches ?ngcomp stylesheet ids across query variants and rejects unrelated ids', () => {
      for (const filter of filters) {
        expect(filter).toBeDefined();

        for (const id of [
          '/abc123.css?ngcomp=ng-c1&e=0',
          '/abc123.css?direct&ngcomp=ng-c1&e=0',
          '/abc123.css?ngcomp&e=2',
          '/abc123.css?e=0&ngcomp',
          'C:\\app\\abc123.scss?direct&ngcomp=ng-c1%5E1&e=0',
        ]) {
          expect({ id, matched: matchesIdFilter(filter, id) }).toEqual({
            id,
            matched: true,
          });
        }

        for (const id of [
          '/abc123.css',
          '/abc123.css?direct',
          '/abc123.css?ngcompat=1',
          '/abc123.css?x=ngcomp',
          '/src/app.component.ts',
        ]) {
          expect({ id, matched: matchesIdFilter(filter, id) }).toEqual({
            id,
            matched: false,
          });
        }
      }
    });
  });

  describe('compiler plugins resolveId and load filters', () => {
    it('fastCompilePlugin filters to virtual module ids', () => {
      const plugin = fastCompilePlugin();
      const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');
      const loadFilter = getHookIdFilter(plugin, 'load');

      expect(matchesIdFilter(resolveIdFilter, './app.html?raw')).toBe(true);
      expect(matchesIdFilter(resolveIdFilter, './app.scss?inline')).toBe(true);
      expect(matchesIdFilter(resolveIdFilter, '/src/app.ts')).toBe(false);
      expect(matchesIdFilter(resolveIdFilter, '/a.css?ngcomp=ng-c1&e=0')).toBe(
        false,
      );

      expect(
        matchesIdFilter(
          loadFilter,
          '\0virtual:@analogjs/vite-plugin-angular:raw:abc',
        ),
      ).toBe(true);
      expect(matchesIdFilter(loadFilter, '/src/app.ts')).toBe(false);
    });

    it('ngtscCompilePlugin and compilationApiPlugin filter to virtual and component style ids', () => {
      for (const plugin of [ngtscCompilePlugin(), compilationApiPlugin()]) {
        const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');
        const loadFilter = getHookIdFilter(plugin, 'load');

        expect(matchesIdFilter(resolveIdFilter, './app.html?raw')).toBe(true);
        expect(
          matchesIdFilter(resolveIdFilter, '/abc.css?direct&ngcomp=ng-c1&e=0'),
        ).toBe(true);
        expect(matchesIdFilter(resolveIdFilter, '/src/app.ts')).toBe(false);
        expect(matchesIdFilter(resolveIdFilter, '/src/styles.css')).toBe(false);

        expect(
          matchesIdFilter(
            loadFilter,
            '\0virtual:@analogjs/vite-plugin-angular:raw:abc',
          ),
        ).toBe(true);
        expect(matchesIdFilter(loadFilter, '/abc.css?ngcomp=ng-c1&e=0')).toBe(
          true,
        );
        expect(matchesIdFilter(loadFilter, '/src/app.ts')).toBe(false);
      }
    });
  });

  describe('liveReloadPlugin and jitPlugin', () => {
    it('liveReloadPlugin filters to /@ng/component ids', () => {
      const plugin = liveReloadPlugin();
      const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');
      const loadFilter = getHookIdFilter(plugin, 'load');

      expect(
        matchesIdFilter(
          resolveIdFilter,
          'file:///@ng/component?c=src/app.ts@App',
        ),
      ).toBe(true);
      expect(
        matchesIdFilter(resolveIdFilter, '/@ng/component?c=src/app.ts@App'),
      ).toBe(false);
      expect(matchesIdFilter(resolveIdFilter, '/src/app.ts')).toBe(false);

      expect(
        matchesIdFilter(loadFilter, '\0file:///@ng/component?c=src/app.ts@App'),
      ).toBe(true);
      expect(matchesIdFilter(loadFilter, '/src/app.ts')).toBe(false);
    });

    it('jitPlugin filters to virtual:angular ids', () => {
      const plugin = jitPlugin();
      const resolveIdFilter = getHookIdFilter(plugin, 'resolveId');
      const loadFilter = getHookIdFilter(plugin, 'load');

      expect(
        matchesIdFilter(
          resolveIdFilter,
          'virtual:angular:jit:style:inline;abc123',
        ),
      ).toBe(true);
      expect(matchesIdFilter(resolveIdFilter, '/src/app.ts')).toBe(false);

      expect(
        matchesIdFilter(
          loadFilter,
          '\0virtual:angular:jit:style:inline;abc123',
        ),
      ).toBe(true);
      expect(matchesIdFilter(loadFilter, 'virtual:angular:other')).toBe(false);
      expect(matchesIdFilter(loadFilter, '/src/app.ts')).toBe(false);
    });
  });

  it('executes plugin hook filters natively in Rolldown without invoking non-matching modules', async () => {
    const virtualPlugin = virtualModulesPlugin({ jit: true });
    const cssPlugin = cssExtensionStyleResolverPlugin();
    const ngpPlugin = ngpCompilePlugin({ jit: false });

    const seen = {
      virtualResolve: [] as string[],
      virtualLoad: [] as string[],
      cssResolve: [] as string[],
      ngpTransform: [] as string[],
    };

    const bundle = await rolldown({
      input: 'entry.js',
      plugins: [
        {
          name: 'probe-virtual',
          resolveId: {
            filter: (virtualPlugin.resolveId as any).filter,
            handler(id) {
              seen.virtualResolve.push(id);
              if (id.endsWith('.html?raw')) {
                return '\0virtual:@analogjs/vite-plugin-angular:raw:html';
              }
              return null;
            },
          },
          load: {
            filter: (virtualPlugin.load as any).filter,
            handler(id) {
              seen.virtualLoad.push(id);
              return {
                code: 'export default "<div>ok</div>";',
                moduleType: 'js',
              };
            },
          },
        },
        {
          name: 'probe-css',
          resolveId: {
            filter: (cssPlugin.resolveId as any).filter,
            handler(id) {
              seen.cssResolve.push(id);
              return null;
            },
          },
        },
        {
          name: 'probe-ngp-transform',
          transform: {
            filter: (ngpPlugin.transform as any).filter,
            handler(code, id) {
              seen.ngpTransform.push(id);
              return { code, moduleType: 'js' };
            },
          },
        },
        {
          name: 'fixture',
          resolveId(id) {
            if (
              id === 'entry.js' ||
              id === './util.ts' ||
              id === './local.css' ||
              id === 'pkg/theme.css'
            ) {
              return id;
            }
            return null;
          },
          load(id) {
            if (id === 'entry.js') {
              return [
                'import tpl from "./app.html?raw";',
                'import u from "./util.ts";',
                'import a from "./local.css";',
                'import b from "pkg/theme.css";',
                'export { tpl, u, a, b };',
              ].join('\n');
            }
            return { code: 'export default 1;', moduleType: 'js' };
          },
        },
      ],
    });

    await bundle.generate({});

    expect(seen.virtualResolve).toEqual(['./app.html?raw']);
    expect(seen.virtualLoad).toEqual([
      '\0virtual:@analogjs/vite-plugin-angular:raw:html',
    ]);
    expect(seen.cssResolve).toEqual(['pkg/theme.css']);
    expect(seen.ngpTransform).toEqual(['./util.ts']);
  });

  it('invokes widened ngp transform filter in Rolldown after registerSourceFormat', async () => {
    const ngpPlugin = ngpCompilePlugin({ jit: false });
    ngpPlugin.api.ngp.registerSourceFormat({
      name: 'tsrx',
      include: '**/*.tsrx',
      test: (file: string) => file.endsWith('.tsrx'),
      toScanSource: (code: string) => code,
      lower: async (code: string) => ({
        code,
        mapToSource: () => ({}),
        toSourceLocation: () => null,
      }),
    });

    const transformed: string[] = [];
    const bundle = await rolldown({
      input: 'entry.js',
      plugins: [
        {
          name: 'probe-ngp-widened',
          transform: {
            filter: (ngpPlugin.transform as any).filter,
            handler(code, id) {
              transformed.push(id);
              return { code, moduleType: 'js' };
            },
          },
        },
        {
          name: 'fixture',
          resolveId(id) {
            if (
              id === 'entry.js' ||
              id === './counter.tsrx' ||
              id === './counter.tsrx?raw' ||
              id === '/node_modules/pkg/dep.tsrx'
            ) {
              return id;
            }
            return null;
          },
          load(id) {
            if (id === 'entry.js') {
              return [
                'import a from "./counter.tsrx";',
                'import b from "./counter.tsrx?raw";',
                'import c from "/node_modules/pkg/dep.tsrx";',
                'export { a, b, c };',
              ].join('\n');
            }
            return { code: 'export default 1;', moduleType: 'js' };
          },
        },
      ],
    });

    await bundle.generate({});

    expect(transformed).toContain('./counter.tsrx');
    expect(transformed).not.toContain('./counter.tsrx?raw');
    expect(transformed).not.toContain('/node_modules/pkg/dep.tsrx');
  });
});
