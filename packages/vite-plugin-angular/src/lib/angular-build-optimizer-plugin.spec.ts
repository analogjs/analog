import { afterEach, describe, it, expect } from 'vitest';
import { rolldown } from 'rolldown';
import { resolveConfig, type Plugin, type UserConfig } from 'vite';
import {
  buildOptimizerPlugin,
  extractInlineSourceMap,
} from './angular-build-optimizer-plugin';

function createPlugin(): Plugin {
  return buildOptimizerPlugin({
    jit: false,
  });
}

describe('buildOptimizerPlugin apply()', () => {
  const originalNodeEnv = process.env['NODE_ENV'];
  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
  });

  function apply(command: 'build' | 'serve'): boolean {
    const fn = createPlugin().apply as (
      c: UserConfig,
      env: { command: 'build' | 'serve' },
    ) => boolean;
    return fn({}, { command });
  }

  it('applies during build', () => {
    process.env['NODE_ENV'] = 'development';
    expect(apply('build')).toBe(true);
  });

  it('applies in a serve-style pipeline under production NODE_ENV (#2438)', () => {
    // Astro's Cloudflare integration transforms SSR modules through a
    // serve-style `workerd` runner during `astro build` (which sets a
    // production NODE_ENV). The linker must run there.
    process.env['NODE_ENV'] = 'production';
    expect(apply('serve')).toBe(true);
  });

  it('stays off for a regular development serve (unchanged behavior)', () => {
    process.env['NODE_ENV'] = 'development';
    expect(apply('serve')).toBe(false);
  });
});

describe('buildOptimizerPlugin config()', () => {
  const originalNodeEnv = process.env['NODE_ENV'];
  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
  });

  it('should not set defines for an explicit development mode build under production NODE_ENV (#2462)', () => {
    // `storybook build` sets NODE_ENV=production at CLI entry; an explicit
    // `mode: 'development'` opts the build into Angular's development
    // compilation so the debug API (e.g. `window.ng.getComponent`) survives.
    process.env['NODE_ENV'] = 'production';
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({ mode: 'development' });

    expect(config.define).toEqual({});
  });

  it('should set defines under production NODE_ENV without an explicit mode', () => {
    process.env['NODE_ENV'] = 'production';
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({});

    expect(config.define).toEqual(
      expect.objectContaining({ ngDevMode: 'false' }),
    );
  });

  it('does not re-enable Vite TypeScript transforms', () => {
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({ mode: 'production' });

    expect(config).not.toHaveProperty('oxc');
    expect(config).not.toHaveProperty('esbuild');
  });

  it('should set ngServerMode to true for production SSR builds', () => {
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({ mode: 'production', build: { ssr: true } });

    expect(config.define).toEqual(
      expect.objectContaining({ ngServerMode: 'true' }),
    );
  });

  it('should set ngServerMode to false for production client builds', () => {
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({ mode: 'production', build: { ssr: false } });

    expect(config.define).toEqual(
      expect.objectContaining({ ngServerMode: 'false' }),
    );
  });

  it('should set ngServerMode to true for a production server environment', () => {
    const plugin = createPlugin() as Plugin & {
      config: (c: UserConfig) => UserConfig;
      configEnvironment: {
        handler: (name: string, c: unknown) => UserConfig | undefined;
      };
    };
    plugin.config({ mode: 'production' });

    expect(
      plugin.configEnvironment.handler('ssr', { consumer: 'server' }),
    ).toEqual({
      define: { ngServerMode: 'true' },
    });
    expect(
      plugin.configEnvironment.handler('client', { consumer: 'client' }),
    ).toBeUndefined();
  });

  it('should treat an environment without a consumer as Vite does', () => {
    const plugin = createPlugin() as Plugin & {
      config: (c: UserConfig) => UserConfig;
      configEnvironment: {
        handler: (name: string, c: unknown) => UserConfig | undefined;
      };
    };
    plugin.config({ mode: 'production' });

    expect(plugin.configEnvironment.handler('ssr', {})).toEqual({
      define: { ngServerMode: 'true' },
    });
    expect(plugin.configEnvironment.handler('client', {})).toBeUndefined();
  });

  it("should respect a consumer set by a later plugin's configEnvironment", async () => {
    const config = await resolveConfig(
      {
        configFile: false,
        mode: 'production',
        environments: { edge: {}, worker: {} },
        plugins: [
          createPlugin(),
          {
            name: 'later',
            configEnvironment: (name) =>
              name === 'edge' ? { consumer: 'client' } : undefined,
          },
        ],
      },
      'build',
    );

    expect(config.environments['edge'].define?.['ngServerMode']).toBe('false');
    expect(config.environments['worker'].define?.['ngServerMode']).toBe('true');
  });

  it('should leave environment defines alone outside production', () => {
    const plugin = createPlugin() as Plugin & {
      config: (c: UserConfig) => UserConfig;
      configEnvironment: {
        handler: (name: string, c: unknown) => UserConfig | undefined;
      };
    };
    plugin.config({ mode: 'development' });

    expect(
      plugin.configEnvironment.handler('ssr', { consumer: 'server' }),
    ).toBeUndefined();
  });

  it('should set ngServerMode to false when build.ssr is undefined', () => {
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({ mode: 'production' });

    expect(config.define).toEqual(
      expect.objectContaining({ ngServerMode: 'false' }),
    );
  });

  it('should not set defines in non-production mode', () => {
    const plugin = createPlugin();
    const config = (
      plugin as Plugin & { config: (c: UserConfig) => UserConfig }
    ).config({ mode: 'development' });

    expect(config.define).toEqual({});
  });

  it('falls back to env.mode when userConfig.mode is undefined under NODE_ENV=development (#2962)', async () => {
    process.env['NODE_ENV'] = 'development';
    const config = await resolveConfig(
      {
        configFile: false,
        environments: { ssr: {} },
        plugins: [createPlugin()],
      },
      'build',
      'production',
    );

    expect(config.define).toEqual(
      expect.objectContaining({
        ngJitMode: 'false',
        ngI18nClosureMode: 'false',
        ngDevMode: 'false',
        ngServerMode: 'false',
      }),
    );
    expect(config.environments['ssr'].define?.['ngServerMode']).toBe('true');
  });

  it('preserves explicit userConfig.mode precedence over env.mode (#2962)', () => {
    process.env['NODE_ENV'] = 'production';
    const plugin = createPlugin() as Plugin & {
      config: (
        c: UserConfig,
        env: { command: 'build' | 'serve'; mode: string },
      ) => UserConfig;
    };

    const explicitDev = plugin.config(
      { mode: 'development' },
      { command: 'build', mode: 'production' },
    );
    expect(explicitDev.define).toEqual({});

    const envDev = plugin.config({}, { command: 'build', mode: 'development' });
    expect(envDev.define).toEqual({});
  });
});

describe('buildOptimizerPlugin transform filter', () => {
  function filterId(): RegExp {
    return (createPlugin().transform as any).filter.id as RegExp;
  }

  it('matches Angular fesm modules carrying a `?v=<hash>` query (#2438)', () => {
    // Regression: Cloudflare's `workerd` runner (Astro's Cloudflare
    // integration) references optimized deps with a query suffix. A
    // `$`-anchored extension match skipped these, so the linker never ran and
    // the partially-compiled package fell back to the JIT compiler at runtime.
    const re = filterId();
    expect(re.test('/x/fesm2022/_platform_location-chunk.mjs?v=a786a9ff')).toBe(
      true,
    );
    expect(re.test('/x/fesm2022/common.mjs?v=abc123')).toBe(true);
    expect(re.test('/x/foo.js?v=1')).toBe(true);
    expect(re.test('/x/foo.cjs?v=1')).toBe(true);
  });

  it('still matches plain .js/.cjs/.mjs/.ts/.cts/.mts and rejects non-JS/TS ids', () => {
    const re = filterId();
    expect(re.test('/x/foo.js')).toBe(true);
    expect(re.test('/x/foo.cjs')).toBe(true);
    expect(re.test('/x/foo.mjs')).toBe(true);
    expect(re.test('/x/foo.ts')).toBe(true);
    expect(re.test('/x/foo.cts')).toBe(true);
    expect(re.test('/x/foo.mts')).toBe(true);
    expect(re.test('/x/foo.json')).toBe(false);
    expect(re.test('/x/foo.css?v=1')).toBe(false);
  });
});

describe('buildOptimizerPlugin InjectionToken pure annotations', () => {
  const originalNodeEnv = process.env['NODE_ENV'];
  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
  });

  function configure(
    mode: 'production' | 'development',
    sourcemap = false,
  ): Plugin {
    process.env['NODE_ENV'] = mode;
    const plugin = createPlugin();
    (plugin as Plugin & { config: (c: UserConfig) => UserConfig }).config({
      mode,
    });
    (plugin.configResolved as any).call({}, { build: { sourcemap } });
    return plugin;
  }

  async function transform(
    plugin: Plugin,
    code: string,
    id: string,
  ): Promise<{ code: string; map?: unknown } | null | undefined> {
    return (plugin.transform as any).handler.call({}, code, id);
  }

  it('annotates top-level and static-field @angular/core InjectionToken instantiations in production', async () => {
    const plugin = configure('production', true);
    const code = [
      `import { InjectionToken, InjectionToken as AliasedToken } from '@angular/core';`,
      `import * as i0 from '@angular/core';`,
      `export const A = new InjectionToken('a', { factory: () => new ServiceA() });`,
      `export const B = new AliasedToken('b');`,
      `export const C = new i0.InjectionToken('c');`,
      `export const D = new i0['InjectionToken']('d');`,
      `export class Holder { static readonly TOKEN = new InjectionToken('e'); }`,
    ].join('\n');

    const result = await transform(plugin, code, '/x/tokens.ts');

    expect(result?.code).toContain(
      `export const A = /*@__PURE__*/ new InjectionToken('a', { factory: () => new ServiceA() });`,
    );
    expect(result?.code).toContain(
      `export const B = /*@__PURE__*/ new AliasedToken('b');`,
    );
    expect(result?.code).toContain(
      `export const C = /*@__PURE__*/ new i0.InjectionToken('c');`,
    );
    expect(result?.code).toContain(
      `export const D = /*@__PURE__*/ new i0['InjectionToken']('d');`,
    );
    expect(result?.code).toContain(
      `static readonly TOKEN = /*@__PURE__*/ new InjectionToken('e');`,
    );
    expect(result?.map).toMatchObject({ version: 3 });
  });

  it('also annotates non-fesm20 JS modules and strips vendor sourceMappingURL when sourcemaps are disabled', async () => {
    const plugin = configure('production', false);
    const code = [
      `import { InjectionToken } from '@angular/core';`,
      `export const LIB_TOKEN = new InjectionToken('lib');`,
      `//# sourceMappingURL=lib.mjs.map`,
    ].join('\n');

    const result = await transform(
      plugin,
      code,
      '/x/node_modules/lib/index.mjs',
    );

    expect(result?.code).toContain(
      `export const LIB_TOKEN = /*@__PURE__*/ new InjectionToken('lib');`,
    );
    expect(result?.code).not.toContain('sourceMappingURL');
    expect(result?.map).toEqual({ mappings: '' });
  });

  it('links partial declarations in a package that is not in the Angular Package Format', async () => {
    const plugin = configure('production', false);
    const code = [
      `import * as i0 from '@angular/core';`,
      `export class LibDirective {}`,
      `LibDirective.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: '12.0.0', version: '21.0.0', ngImport: i0, type: LibDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });`,
      `LibDirective.ɵdir = i0.ɵɵngDeclareDirective({ minVersion: '14.0.0', version: '21.0.0', type: LibDirective, isStandalone: true, selector: '[lib]', ngImport: i0 });`,
    ].join('\n');

    const result = await transform(
      plugin,
      code,
      '/x/node_modules/lib/dist/directive.js',
    );
    await (plugin.closeBundle as any).call({});

    // Left as they are, these need the JIT compiler in the browser.
    expect(result?.code).not.toContain('ɵɵngDeclare');
    expect(result?.code).toContain('ɵɵdefineDirective');
  });

  it('keeps a decorator call in a linked module outside the Angular Package Format', async () => {
    const plugin = configure('production', false);
    const code = [
      `import { __decorate } from 'tslib';`,
      `import * as i0 from '@angular/core';`,
      `import { register } from './registry.js';`,
      `export class LibDirective {}`,
      `LibDirective.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: '12.0.0', version: '21.0.0', ngImport: i0, type: LibDirective, deps: [], target: i0.ɵɵFactoryTarget.Directive });`,
      `LibDirective.ɵdir = i0.ɵɵngDeclareDirective({ minVersion: '14.0.0', version: '21.0.0', type: LibDirective, isStandalone: true, selector: '[lib]', ngImport: i0 });`,
      `let Registered = class Registered {};`,
      `Registered = __decorate([register('lib')], Registered);`,
      `export { Registered };`,
    ].join('\n');

    const result = await transform(
      plugin,
      code,
      '/x/node_modules/lib/dist/directive.js',
    );
    await (plugin.closeBundle as any).call({});

    expect(result?.code).not.toContain('ɵɵngDeclare');
    // The linked class can still be dropped when nothing imports it.
    expect(result?.code).toMatch(
      /LibDirective = \/\*#__PURE__\*\/ \(\(\) => \{/,
    );
    // The decorator call is the class's registration: it must run.
    expect(result?.code).not.toMatch(
      /Registered = \/\*#__PURE__\*\/ \(\(\) => \{/,
    );
    expect(result?.code).toContain(
      `Registered = __decorate([register('lib')], Registered);`,
    );
  });

  it('skips non-angular, already-pure, function-scoped, shadowed, dev-mode, and non-code query modules', async () => {
    const prodPlugin = configure('production', false);

    const nonAngular = [
      `import { InjectionToken } from './local-token';`,
      `export const T = new InjectionToken('local');`,
    ].join('\n');
    expect(await transform(prodPlugin, nonAngular, '/x/a.ts')).toBeNull();

    const skippedCases = [
      `import { InjectionToken } from '@angular/core';`,
      `export const ALREADY_AT = /* @__PURE__ */ new InjectionToken('a');`,
      `export const ALREADY_HASH = /*#__PURE__*/ new InjectionToken('b');`,
      `export function make() { return new InjectionToken('c'); }`,
      `{ const InjectionToken = class {}; new InjectionToken(); }`,
      `switch (x) { case 1: const InjectionToken = class {}; new InjectionToken(); break; }`,
      `for (const InjectionToken of classes) new InjectionToken();`,
    ].join('\n');
    expect(await transform(prodPlugin, skippedCases, '/x/b.ts')).toBeNull();

    const validToken = `import { InjectionToken } from '@angular/core';\nexport const T = new InjectionToken('t');`;
    expect(await transform(prodPlugin, validToken, '/x/c.ts?raw')).toBeNull();

    const devPlugin = configure('development', false);
    expect(await transform(devPlugin, validToken, '/x/c.ts')).toBeNull();
  });

  it('allows Rolldown to tree-shake unused InjectionToken declarations and their factory dependencies', async () => {
    const plugin = configure('production', false);
    const transformHook = plugin.transform as {
      order?: 'pre' | 'post';
      filter: { id: RegExp };
      handler: (
        code: string,
        id: string,
      ) => Promise<{ code: string; map?: any } | null | undefined>;
    };

    const bundle = await rolldown({
      input: '/app/main.ts',
      external: ['@angular/core'],
      plugins: [
        {
          name: 'fixture',
          resolveId(id) {
            if (id === '/app/main.ts' || id === './tokens.ts') {
              return id === './tokens.ts' ? '/app/tokens.ts' : id;
            }
            return null;
          },
          load(id) {
            if (id === '/app/main.ts') {
              return {
                code: `import { USED } from './tokens.ts';\nconsole.log(USED);`,
                moduleType: 'js',
              };
            }
            if (id === '/app/tokens.ts') {
              return {
                code: [
                  `import { InjectionToken } from '@angular/core';`,
                  `export class UnusedFactoryService { marker = 'UNUSED_SERVICE_MARKER'; }`,
                  `export const UNUSED_TOKEN = new InjectionToken('UNUSED_TOKEN_MARKER', {`,
                  `  factory: () => new UnusedFactoryService(),`,
                  `});`,
                  `export const USED = 'USED_VALUE_MARKER';`,
                ].join('\n'),
                moduleType: 'js',
              };
            }
            return null;
          },
        },
        {
          name: plugin.name,
          transform: {
            order: transformHook.order,
            filter: transformHook.filter,
            handler(code, id) {
              return transformHook.handler.call(this as any, code, id);
            },
          },
        },
      ],
    });

    const { output } = await bundle.generate({ format: 'esm' });
    const bundledCode = output[0].code;

    expect(bundledCode).toContain('USED_VALUE_MARKER');
    expect(bundledCode).not.toContain('UNUSED_TOKEN_MARKER');
    expect(bundledCode).not.toContain('UNUSED_SERVICE_MARKER');
  });
});

describe('buildOptimizerPlugin vendor sourcemaps', () => {
  const originalNodeEnv = process.env['NODE_ENV'];
  afterEach(() => {
    process.env['NODE_ENV'] = originalNodeEnv;
  });

  async function transform(
    plugin: Plugin,
    code: string,
    id: string,
  ): Promise<{ code: string; map?: unknown } | null | undefined> {
    return (plugin.transform as any).handler.call({}, code, id);
  }

  function configure(
    plugin: Plugin,
    mode: 'production' | 'development',
    sourcemap: boolean | 'inline' | 'hidden',
  ): void {
    process.env['NODE_ENV'] = mode;
    (plugin as Plugin & { config: (c: UserConfig) => UserConfig }).config({
      mode,
    });
    (plugin.configResolved as any).call({}, { build: { sourcemap } });
  }

  const sourceWithMapUrl = 'const a = 1;\n//# sourceMappingURL=vendor.js.map\n';

  it('discards vendor sourcemaps without build.sourcemap in development', async () => {
    const plugin = createPlugin();
    configure(plugin, 'development', false);

    const result = await transform(plugin, sourceWithMapUrl, '/x/vendor.js');

    expect(result?.map).toEqual({ mappings: '' });
    // The `sourceMappingURL` comment is only stripped in production.
    expect(result?.code).toBe(sourceWithMapUrl);
  });

  it('discards vendor sourcemaps without build.sourcemap in production, stripping the map comment', async () => {
    const plugin = createPlugin();
    configure(plugin, 'production', false);

    const result = await transform(plugin, sourceWithMapUrl, '/x/vendor.js');

    expect(result?.map).toEqual({ mappings: '' });
    expect(result?.code).not.toContain('sourceMappingURL');
  });

  it('preserves vendor sourcemaps when build.sourcemap is enabled, keeping the map comment', async () => {
    // The prod-only `sourceMappingURL` strip would make the preserved map
    // unreachable, so it must not run once sourcemaps are requested.
    const plugin = createPlugin();
    configure(plugin, 'production', true);

    const result = await transform(plugin, sourceWithMapUrl, '/x/vendor.js');

    expect(result?.map).toBeNull();
    expect(result?.code).toBe(sourceWithMapUrl);
  });

  it('treats non-boolean build.sourcemap values as enabled', async () => {
    // `build.sourcemap` also accepts 'inline' | 'hidden'.
    const plugin = createPlugin();
    configure(plugin, 'production', 'hidden');

    const result = await transform(plugin, sourceWithMapUrl, '/x/vendor.js');

    expect(result?.map).toBeNull();
    expect(result?.code).toBe(sourceWithMapUrl);
  });
});

describe('extractInlineSourceMap', () => {
  it('extracts base64 encoded sourcemap and removes sourceMappingURL comment', () => {
    const mapObj = {
      version: 3,
      file: 'test.js',
      sourceRoot: '',
      sources: ['test.ts', 'utils.ts'],
      sourcesContent: [
        `import { formatGreeting } from './utils';

export class Greeter {
  private prefix = 'Hello';

  constructor(public suffix: string = '!') {}

  greet(name: string): string {
    const greeting = formatGreeting(this.prefix, name, this.suffix);
    console.log(greeting);
    return greeting;
  }
}
`,
        `export function formatGreeting(prefix: string, name: string, suffix: string): string {
  return \`\${prefix}, \${name}\${suffix}\`;
}
`,
      ],
      names: [
        'Greeter',
        'prefix',
        'suffix',
        'greet',
        'name',
        'greeting',
        'formatGreeting',
        'console',
        'log',
      ],
      mappings:
        'AAAA,OAAO,EAAE,cAAc,EAAE,MAAM,SAAS,CAAC;AAEzC,OAAM,MAAO,OAAO;IAClB,OAAA,MAAe,GAAA,KAAO,CAAC;IAEvB,YAAA,OAAA,MAAc,GAAA,GAAG,CAAA,CAAE;IAEnB,KAAK,CAAC,IAAY;QAChB,MAAM,QAAQ,GAAG,cAAc,CAAC,IAAI,CAAC,MAAM,EAAE,IAAI,EAAE,IAAI,CAAC,MAAM,CAAC,CAAC;QAChE,OAAO,CAAC,GAAG,CAAC,QAAQ,CAAC,CAAC;QACtB,OAAO,QAAQ,CAAC;IAClB,CAAC;CACF',
      ignoreList: [],
    };
    const base64Map = Buffer.from(JSON.stringify(mapObj)).toString('base64');
    const sourceCode = `import { formatGreeting } from './utils';
export class Greeter {
  constructor(suffix = '!') {
    this.suffix = suffix;
    this.prefix = 'Hello';
  }
  greet(name) {
    const greeting = formatGreeting(this.prefix, name, this.suffix);
    console.log(greeting);
    return greeting;
  }
}`;
    const code = `${sourceCode}\n//# sourceMappingURL=data:application/json;base64,${base64Map}`;

    const result = extractInlineSourceMap(code, '/x/test.js');

    expect(result.code).toBe(sourceCode);
    expect(JSON.parse(result.map)).toEqual(mapObj);
  });

  it('supports charset parameter in data URI', () => {
    const mapObj = {
      version: 3,
      file: 'test.js',
      sources: ['test.ts'],
      sourcesContent: ['export const message = "hello world";\n'],
      names: ['message'],
      mappings: 'AAAA,OAAO,MAAMA,OAAO,GAAG,aAAa,CAAC',
    };
    const base64Map = Buffer.from(JSON.stringify(mapObj)).toString('base64');
    const sourceCode = 'export const message = "hello world";';
    const code = `${sourceCode}\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,${base64Map}`;

    const result = extractInlineSourceMap(code, '/x/test.js');

    expect(result.code).toBe(sourceCode);
    expect(JSON.parse(result.map)).toEqual(mapObj);
  });

  it('returns null map if no inline sourcemap is present', () => {
    const result = extractInlineSourceMap('console.log("test");', '/x/test.js');
    expect(result).toEqual({
      code: 'console.log("test");',
      map: null,
    });
  });

  it('extracts a multi-megabyte inline sourcemap (#2669)', () => {
    const mapObj = {
      version: 3,
      sources: ['compiler.ts'],
      sourcesContent: ['x'.repeat(4 * 1024 * 1024)],
      names: [],
      mappings: 'AAAA',
    };
    const base64Map = Buffer.from(JSON.stringify(mapObj)).toString('base64');
    const sourceCode = 'export const compiler = true;';
    const code = `${sourceCode}\n//# sourceMappingURL=data:application/json;base64,${base64Map}`;

    const result = extractInlineSourceMap(code, '/x/compiler.mjs');

    expect(result.code).toBe(sourceCode);
    expect(JSON.parse(result.map)).toEqual(mapObj);
  });

  it('ignores trailing whitespace after the sourceMappingURL comment', () => {
    const base64Map = Buffer.from('{"version":3}').toString('base64');
    const sourceCode = 'export const a = 1;';
    const code = `${sourceCode}\n//# sourceMappingURL=data:application/json;base64,${base64Map} \r\n`;

    const result = extractInlineSourceMap(code, '/x/test.js');

    expect(result).toEqual({ code: sourceCode, map: '{"version":3}' });
  });

  it.each([
    ['LF', '\n'],
    ['CRLF', '\r\n'],
    ['CR', '\r'],
    ['LS', '\u2028'],
    ['PS', '\u2029'],
  ])(
    'keeps code that follows the sourceMappingURL comment after %s',
    (_name, lineTerminator) => {
      const base64Map = Buffer.from('{"version":3}').toString('base64');
      const code = `export const a = 1;\n//# sourceMappingURL=data:application/json;base64,${base64Map}${lineTerminator}console.log(a);`;

      const result = extractInlineSourceMap(code, '/x/test.js');

      expect(result).toEqual({ code, map: null });
    },
  );

  it('keeps a sourceMappingURL that is part of a string literal', () => {
    const base64Map = Buffer.from('{"version":3}').toString('base64');
    const code = `export const url = "//# sourceMappingURL=data:application/json;base64,${base64Map}";`;

    const result = extractInlineSourceMap(code, '/x/test.js');

    expect(result).toEqual({ code, map: null });
  });
});

describe('buildOptimizerPlugin lifecycle & environment handling', () => {
  it('closes transformer on closeBundle in non-watch mode', async () => {
    const plugin = createPlugin();
    plugin.configResolved?.({
      command: 'build',
      build: { sourcemap: false },
    } as any);
    const ctx = { environment: { name: 'client' } };

    await (plugin.transform as any).handler.call(
      ctx,
      'console.log("hello");',
      '/x/test.js',
    );

    await expect((plugin as any).closeBundle.call(ctx)).resolves.not.toThrow();
  });

  it('maintains isolated transformers across client and ssr environments', async () => {
    const plugin = createPlugin();
    plugin.configResolved?.({
      command: 'build',
      build: { sourcemap: false },
    } as any);
    const clientCtx = { environment: { name: 'client' } };
    const ssrCtx = { environment: { name: 'ssr' } };

    await (plugin.transform as any).handler.call(
      clientCtx,
      'console.log("client");',
      '/x/test.js',
    );
    await (plugin.transform as any).handler.call(
      ssrCtx,
      'console.log("ssr");',
      '/x/test.js',
    );

    await expect(
      (plugin as any).closeBundle.call(clientCtx),
    ).resolves.not.toThrow();
    await expect(
      (plugin as any).closeBundle.call(ssrCtx),
    ).resolves.not.toThrow();
  });
});
