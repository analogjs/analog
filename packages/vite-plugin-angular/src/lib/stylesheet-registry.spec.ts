import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizePath } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  loadComponentStyle,
  resolveComponentStyleId,
} from './angular-build-context.js';
import {
  AnalogStylesheetRegistry,
  getInlineStylesheetPath,
  preprocessStylesheet,
  preprocessStylesheetResult,
  registerStylesheetContent,
  rewriteRelativeCssImports,
} from './stylesheet-registry.js';
import { refreshStylesheetRegistryForFile } from './utils/compilation-shared.js';

describe('stylesheet-registry', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    while (tempDirs.length > 0) {
      rmSync(tempDirs.pop()!, { recursive: true, force: true });
    }
  });
  it('applies the style preprocessor when provided', () => {
    const stylePreprocessor = vi.fn((code: string, filename: string) => {
      return `/* ${filename} */\n${code}`;
    });

    expect(
      preprocessStylesheet(
        '.demo { color: red; }',
        '/project/src/app/demo.component.css',
        stylePreprocessor,
        {
          filename: '/project/src/app/demo.component.css',
          inline: false,
        },
      ),
    ).toBe('/* /project/src/app/demo.component.css */\n.demo { color: red; }');
  });

  it('rewrites relative css imports to absolute paths', () => {
    expect(
      rewriteRelativeCssImports(
        '@import "./submenu/submenu.component.css";\n.demo { color: red; }',
        '/project/src/app/header.component.css',
      ),
    ).toBe(
      '@import "/project/src/app/submenu/submenu.component.css";\n.demo { color: red; }',
    );
  });

  it('rewrites relative css imports in url(...) form to absolute paths', () => {
    expect(
      rewriteRelativeCssImports(
        '@import url("./submenu/submenu.component.css");\n.demo { color: red; }',
        '/project/src/app/header.component.css',
      ),
    ).toBe(
      '@import url("/project/src/app/submenu/submenu.component.css");\n.demo { color: red; }',
    );
  });

  it('registers stylesheet content under the generated id and resource aliases', () => {
    const registry = new AnalogStylesheetRegistry();

    const stylesheetId = registerStylesheetContent(registry, {
      code: '.demo { color: red; }',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: 'css',
      resourceFile: '/project/src/app/demo.component.css',
    });

    expect(stylesheetId).toMatch(/^[a-f0-9]+\.css$/);
    expect(registry.getServedSourcePath(stylesheetId)).toBe(
      '/project/src/app/demo.component.css',
    );
    expect(registry.getServedContent(stylesheetId)).toBe(
      '.demo { color: red; }',
    );
    expect(
      registry.getServedContent('/project/src/app/demo.component.css'),
    ).toBe('.demo { color: red; }');
    expect(
      registry.getServedContent('project/src/app/demo.component.css'),
    ).toBe('.demo { color: red; }');
    expect(registry.getServedContent('demo.component.css')).toBeUndefined();
  });

  it('registers inline stylesheet content under a stable synthetic source path', () => {
    const registry = new AnalogStylesheetRegistry();

    const stylesheetId = registerStylesheetContent(registry, {
      code: '.demo { color: red; }',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });

    expect(stylesheetId).toMatch(/^[a-f0-9]+\.css$/);
    expect(registry.getServedSourcePath(stylesheetId)).toBe(
      '/project/src/app/demo.component.ts.DemoComponent-0.css',
    );
    expect(
      registry.getServedContent(
        '/project/src/app/demo.component.ts.DemoComponent-0.css',
      ),
    ).toBe('.demo { color: red; }');
    expect(
      registry.getServedContent('/project/src/app/demo.component.css'),
    ).toBeUndefined();
  });

  it('lists the inline stylesheet sources owned by a component file', () => {
    const registry = new AnalogStylesheetRegistry();
    const containingFile = '/project/src/app/demo.component.ts';
    for (const order of [0, 1]) {
      registerStylesheetContent(registry, {
        code: `.demo-${order} { color: red; }`,
        containingFile,
        className: 'DemoComponent',
        order,
        inlineStylesExtension: 'css',
      });
    }
    registerStylesheetContent(registry, {
      code: '.external { color: red; }',
      containingFile,
      className: 'DemoComponent',
      order: 2,
      inlineStylesExtension: 'css',
      resourceFile: '/project/src/app/demo.component.css',
    });

    expect(registry.getSourcesForOwner(`${containingFile}?t=1`)).toEqual([
      '/project/src/app/demo.component.ts.DemoComponent-0.css',
      '/project/src/app/demo.component.ts.DemoComponent-1.css',
    ]);
    expect(
      registry.getSourcesForOwner('/project/src/app/other.component.ts'),
    ).toEqual([]);
  });

  it.each(['external-first', 'inline-first'] as const)(
    'keeps inline and same-named external stylesheets isolated (%s) and across HMR refreshes',
    (registrationOrder) => {
      const tempDir = mkdtempSync(join(tmpdir(), 'analog-stylesheet-iso-'));
      tempDirs.push(tempDir);

      const containingFile = normalizePath(join(tempDir, 'demo.component.ts'));
      const externalFile = normalizePath(join(tempDir, 'demo.component.css'));
      writeFileSync(externalFile, '.external { color: green; }', 'utf-8');

      const registry = new AnalogStylesheetRegistry();
      const registerExternal = () =>
        registerStylesheetContent(registry, {
          code: '.external { color: red; }',
          containingFile,
          className: 'DemoComponent',
          order: 1,
          inlineStylesExtension: 'css',
          resourceFile: externalFile,
        });
      const registerInline = () =>
        registerStylesheetContent(registry, {
          code: '.inline { color: blue; }',
          containingFile,
          className: 'DemoComponent',
          order: 0,
          inlineStylesExtension: 'css',
        });

      let externalId: string;
      let inlineId: string;
      if (registrationOrder === 'external-first') {
        externalId = registerExternal();
        inlineId = registerInline();
      } else {
        inlineId = registerInline();
        externalId = registerExternal();
      }

      const expectedInlineSource = `${containingFile}.DemoComponent-0.css`;
      expect(registry.getServedSourcePath(externalId)).toBe(externalFile);
      expect(registry.getServedSourcePath(inlineId)).toBe(expectedInlineSource);
      expect(registry.getPublicIdsForSource(externalFile)).toEqual([
        externalId,
      ]);
      expect(registry.getPublicIdsForSource(expectedInlineSource)).toEqual([
        inlineId,
      ]);

      const resolvedExternal = resolveComponentStyleId(
        `/${externalId}?direct&ngcomp=ng-c1&e=0`,
        registry,
      );
      const resolvedInline = resolveComponentStyleId(
        `/${inlineId}?direct&ngcomp=ng-c1&e=0`,
        registry,
      );
      expect(resolvedExternal).toBe(`${externalFile}?direct&ngcomp=ng-c1&e=0`);
      expect(resolvedInline).toBe(
        `${expectedInlineSource}?direct&ngcomp=ng-c1&e=0`,
      );
      expect(loadComponentStyle(resolvedExternal!, registry)).toBe(
        '.external { color: red; }',
      );
      expect(loadComponentStyle(resolvedInline!, registry)).toBe(
        '.inline { color: blue; }',
      );

      refreshStylesheetRegistryForFile(externalFile, registry);

      expect(registry.getServedContent(externalId)).toBe(
        '.external { color: green; }',
      );
      expect(registry.getServedContent(externalFile)).toBe(
        '.external { color: green; }',
      );
      expect(registry.getServedContent(inlineId)).toBe(
        '.inline { color: blue; }',
      );
      expect(loadComponentStyle(resolvedInline!, registry)).toBe(
        '.inline { color: blue; }',
      );
    },
  );

  it('gives multiple inline styles in the same component distinct synthetic paths', () => {
    const registry = new AnalogStylesheetRegistry();

    const firstId = registerStylesheetContent(registry, {
      code: '.first { color: red; }',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });
    const secondId = registerStylesheetContent(registry, {
      code: '.second { color: blue; }',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 1,
      inlineStylesExtension: 'css',
    });

    const firstResolved = resolveComponentStyleId(
      `/${firstId}?direct&ngcomp=ng-c1&e=0`,
      registry,
    );
    const secondResolved = resolveComponentStyleId(
      `/${secondId}?direct&ngcomp=ng-c1&e=0`,
      registry,
    );

    expect(firstResolved).toBe(
      '/project/src/app/demo.component.ts.DemoComponent-0.css?direct&ngcomp=ng-c1&e=0',
    );
    expect(secondResolved).toBe(
      '/project/src/app/demo.component.ts.DemoComponent-1.css?direct&ngcomp=ng-c1&e=0',
    );
    expect(loadComponentStyle(firstResolved!, registry)).toBe(
      '.first { color: red; }',
    );
    expect(loadComponentStyle(secondResolved!, registry)).toBe(
      '.second { color: blue; }',
    );
  });

  it('serves empty inline and external component styles instead of treating them as missing', () => {
    const registry = new AnalogStylesheetRegistry();

    const inlineId = registerStylesheetContent(registry, {
      code: '',
      containingFile: '/project/src/app/app.ts',
      className: 'App',
      order: 0,
      inlineStylesExtension: 'css',
    });
    const externalFile = '/project/src/app/empty.component.css';
    const externalId = registerStylesheetContent(registry, {
      code: '',
      containingFile: '/project/src/app/empty.component.ts',
      resourceFile: externalFile,
      className: 'EmptyComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });

    const resolvedInline = resolveComponentStyleId(
      `/${inlineId}?ngcomp=ng-c1&e=0`,
      registry,
    );
    const resolvedExternal = resolveComponentStyleId(
      `/${externalId}?direct&ngcomp=ng-c2&e=0`,
      registry,
    );

    expect(resolvedInline).toBe(
      '/project/src/app/app.ts.App-0.css?ngcomp=ng-c1&e=0',
    );
    expect(loadComponentStyle(resolvedInline!, registry)).toBe('');
    expect(loadComponentStyle(resolvedExternal!, registry)).toBe('');
    expect(registry.getRequestIdsForSource(externalFile)).toEqual([
      'project/src/app/empty.component.css?direct&ngcomp=ng-c2&e=0',
      'project/src/app/empty.component.css?ngcomp=ng-c2&e=0',
    ]);
    expect(
      loadComponentStyle('/missing-hash.css?ngcomp=ng-c3&e=0', registry),
    ).toBeUndefined();
  });

  it('gives multiple inline-styled components in one file distinct synthetic paths and handles empty className', () => {
    const registry = new AnalogStylesheetRegistry();

    const firstId = registerStylesheetContent(registry, {
      code: '.one { color: red; }',
      containingFile: '/project/src/app/shared.components.ts',
      className: 'FirstComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });
    const secondId = registerStylesheetContent(registry, {
      code: '.two { color: blue; }',
      containingFile: '/project/src/app/shared.components.ts',
      className: 'SecondComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });
    const fallbackId = registerStylesheetContent(registry, {
      code: '.anon { color: green; }',
      containingFile: '/project/src/app/shared.components.ts',
      className: '',
      order: 0,
      inlineStylesExtension: 'css',
    });

    expect(registry.getServedSourcePath(firstId)).toBe(
      '/project/src/app/shared.components.ts.FirstComponent-0.css',
    );
    expect(registry.getServedSourcePath(secondId)).toBe(
      '/project/src/app/shared.components.ts.SecondComponent-0.css',
    );
    expect(registry.getServedSourcePath(fallbackId)).toBe(
      '/project/src/app/shared.components.ts.inline-0.css',
    );
    expect(
      registry.getServedContent(
        '/project/src/app/shared.components.ts.FirstComponent-0.css',
      ),
    ).toBe('.one { color: red; }');
    expect(
      registry.getServedContent(
        '/project/src/app/shared.components.ts.SecondComponent-0.css',
      ),
    ).toBe('.two { color: blue; }');
    expect(
      registry.getServedContent(
        '/project/src/app/shared.components.ts.inline-0.css',
      ),
    ).toBe('.anon { color: green; }');
  });

  it('preserves ancestor directories containing .ts and normalizes leading dots in inline extensions', () => {
    const registry = new AnalogStylesheetRegistry();

    const stylesheetId = registerStylesheetContent(registry, {
      code: '.demo { color: red; }',
      containingFile: '/work/my.tsapp/src/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: '.scss',
    });

    expect(stylesheetId).toMatch(/^[a-f0-9]+\.scss$/);
    expect(registry.getServedSourcePath(stylesheetId)).toBe(
      '/work/my.tsapp/src/demo.component.ts.DemoComponent-0.scss',
    );
    expect(
      getInlineStylesheetPath({
        containingFile: '/work/my.tsapp/src/demo.component.ts',
        className: null,
        inlineStylesExtension: '',
      }),
    ).toBe('/work/my.tsapp/src/demo.component.ts.inline-0.css');
  });

  it('resolves and loads inline stylesheets for Unicode component class names', () => {
    const registry = new AnalogStylesheetRegistry();

    const inlineId = registerStylesheetContent(registry, {
      code: '.unicode { color: purple; }',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DémoComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });

    const resolved = resolveComponentStyleId(
      `/${inlineId}?direct&ngcomp=ng-c1&e=0`,
      registry,
    );
    expect(resolved).toBe(
      '/project/src/app/demo.component.ts.D%C3%A9moComponent-0.css?direct&ngcomp=ng-c1&e=0',
    );
    expect(loadComponentStyle(resolved!, registry)).toBe(
      '.unicode { color: purple; }',
    );
  });

  it('resolves and loads drive-qualified Windows stylesheet paths', () => {
    const registry = new AnalogStylesheetRegistry();
    const containingFile = 'C:/work/app/src/demo.component.ts';
    const externalFile = 'C:/work/app/src/demo.component.css';

    const externalId = registerStylesheetContent(registry, {
      code: '.external { color: red; }',
      containingFile,
      className: 'DemoComponent',
      order: 1,
      inlineStylesExtension: 'css',
      resourceFile: externalFile,
    });
    const inlineId = registerStylesheetContent(registry, {
      code: '.inline { color: blue; }',
      containingFile,
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });

    const resolvedExternal = resolveComponentStyleId(
      `/${externalId}?direct&ngcomp=ng-c1&e=0`,
      registry,
    );
    const resolvedInline = resolveComponentStyleId(
      `/${inlineId}?direct&ngcomp=ng-c1&e=0`,
      registry,
    );

    expect(resolvedExternal).toBe(`${externalFile}?direct&ngcomp=ng-c1&e=0`);
    expect(resolvedInline).toBe(
      `${containingFile}.DemoComponent-0.css?direct&ngcomp=ng-c1&e=0`,
    );
    expect(loadComponentStyle(resolvedExternal!, registry)).toBe(
      '.external { color: red; }',
    );
    expect(loadComponentStyle(resolvedInline!, registry)).toBe(
      '.inline { color: blue; }',
    );
  });

  it('keeps structured transform metadata on the source stylesheet', () => {
    const registry = new AnalogStylesheetRegistry();

    const stylesheetId = registerStylesheetContent(registry, {
      code: '.demo { color: red; }',
      dependencies: [
        { id: 'virtual:brandos/tailwind.css', kind: 'bridge' },
        { id: '/tokens/brand.json', kind: 'token' },
      ],
      diagnostics: [
        {
          severity: 'warning',
          code: 'selector-contract-drift',
          message: 'PrimeNG dark selector does not match the shared contract.',
        },
      ],
      tags: ['tailwind', 'primeng'],
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: 'css',
      resourceFile: '/project/src/app/demo.component.css',
    });

    expect(stylesheetId).toMatch(/^[a-f0-9]+\.css$/);
    expect(
      registry.getDependenciesForSource('/project/src/app/demo.component.css'),
    ).toEqual([
      { id: 'virtual:brandos/tailwind.css', kind: 'bridge' },
      { id: '/tokens/brand.json', kind: 'token' },
    ]);
    expect(
      registry.getDiagnosticsForSource('/project/src/app/demo.component.css'),
    ).toEqual([
      {
        severity: 'warning',
        code: 'selector-contract-drift',
        message: 'PrimeNG dark selector does not match the shared contract.',
      },
    ]);
    expect(
      registry.getTagsForSource('/project/src/app/demo.component.css'),
    ).toEqual(['tailwind', 'primeng']);
  });

  it('tracks active request ids for a source stylesheet', () => {
    const registry = new AnalogStylesheetRegistry();

    registry.registerExternalRequest(
      'abc123.css',
      '/project/src/app/demo.component.css',
    );
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: '/project/src/app/demo.component.css',
      normalizedCode: '.demo { color: red; }',
    });
    registry.registerActiveRequest('abc123.css?ngcomp=ng-c1&e=0');

    expect(
      registry.getPublicIdsForSource('/project/src/app/demo.component.css'),
    ).toEqual(['abc123.css']);
    expect(
      registry.getRequestIdsForSource('/project/src/app/demo.component.css'),
    ).toEqual(['abc123.css?ngcomp=ng-c1&e=0']);
  });

  it('tracks active request ids when the served request path starts with a slash', () => {
    const registry = new AnalogStylesheetRegistry();

    registry.registerExternalRequest(
      'abc123.css',
      '/project/src/app/demo.component.css',
    );
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: '/project/src/app/demo.component.css',
      normalizedCode: '.demo { color: red; }',
    });
    registry.registerActiveRequest('/abc123.css?ngcomp=ng-c1&e=0');

    expect(
      registry.getRequestIdsForSource('/project/src/app/demo.component.css'),
    ).toEqual(['abc123.css?ngcomp=ng-c1&e=0']);
  });

  it('canonicalizes timestamped request ids for active wrapper modules', () => {
    const registry = new AnalogStylesheetRegistry();

    registry.registerExternalRequest(
      'abc123.css',
      '/project/src/app/demo.component.css',
    );
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: '/project/src/app/demo.component.css',
      normalizedCode: '.demo { color: red; }',
    });

    registry.registerActiveRequest('/abc123.css?ngcomp=ng-c1&e=0&t=123');
    registry.registerActiveRequest('abc123.css?ngcomp=ng-c1&e=0&t=456');

    expect(
      registry.getRequestIdsForSource('/project/src/app/demo.component.css'),
    ).toEqual(['abc123.css?ngcomp=ng-c1&e=0']);
  });

  it('serves the same stylesheet content for timestamped direct and wrapper requests', () => {
    const registry = new AnalogStylesheetRegistry();

    registry.registerExternalRequest(
      'abc123.css',
      '/project/src/app/demo.component.css',
    );
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: '/project/src/app/demo.component.css',
      normalizedCode: '.demo { color: red; }',
    });

    expect(
      registry.getServedContent('/abc123.css?ngcomp=ng-c1&e=0&t=123'),
    ).toBe('.demo { color: red; }');
    expect(
      registry.getServedContent('/abc123.css?direct&ngcomp=ng-c1&e=0&t=123'),
    ).toBe('.demo { color: red; }');
  });

  it('preserves bare direct query flags and eagerly tracks the paired wrapper request', () => {
    const registry = new AnalogStylesheetRegistry();

    registry.registerExternalRequest(
      'abc123.css',
      '/project/src/app/demo.component.css',
    );
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: '/project/src/app/demo.component.css',
      normalizedCode: '.demo { color: red; }',
    });

    registry.registerActiveRequest('/abc123.css?direct&ngcomp=ng-c1&e=0&t=123');

    expect(
      registry.getRequestIdsForSource('/project/src/app/demo.component.css'),
    ).toEqual([
      'abc123.css?direct&ngcomp=ng-c1&e=0',
      'abc123.css?ngcomp=ng-c1&e=0',
    ]);
  });

  it('eagerly tracks the paired wrapper request for a direct request without a component id', () => {
    const registry = new AnalogStylesheetRegistry();

    registry.registerExternalRequest(
      'abc123.css',
      '/project/src/app/demo.component.css',
    );
    registry.registerServedStylesheet({
      publicId: 'abc123.css',
      sourcePath: '/project/src/app/demo.component.css',
      normalizedCode: '.demo { color: red; }',
    });

    registry.registerActiveRequest('/abc123.css?direct&ngcomp&e=2&t=123');

    expect(
      registry.getRequestIdsForSource('/project/src/app/demo.component.css'),
    ).toEqual(['abc123.css?direct&ngcomp&e=2', 'abc123.css?ngcomp&e=2']);
  });

  it('returns structured transform results from preprocessors', () => {
    const result = preprocessStylesheetResult(
      '.demo { color: red; }',
      '/project/src/app/demo.component.css',
      () => ({
        code: '.demo { color: blue; }',
        dependencies: ['virtual:brandos/tailwind.css'],
        diagnostics: [
          {
            severity: 'warning',
            code: 'tailwind-reference',
            message: 'Injected @reference for shared Tailwind bridge.',
          },
        ],
        tags: ['tailwind'],
      }),
      {
        filename: '/project/src/app/demo.component.css',
        inline: false,
      },
    );

    expect(result).toEqual({
      code: '.demo { color: blue; }',
      dependencies: [{ id: 'virtual:brandos/tailwind.css' }],
      diagnostics: [
        {
          severity: 'warning',
          code: 'tailwind-reference',
          message: 'Injected @reference for shared Tailwind bridge.',
        },
      ],
      tags: ['tailwind'],
    });
  });

  it('evicts all records for a deleted stylesheet without touching other sources', () => {
    const registry = new AnalogStylesheetRegistry();
    const deletedSource = '/project/src/app/deleted.component.css';
    const keptSource = '/project/src/app/kept.component.css';

    registry.registerExternalRequest('del123.css', deletedSource);
    registry.registerServedStylesheet(
      {
        publicId: 'del123.css',
        sourcePath: deletedSource,
        normalizedCode: '.del { color: red; }',
      },
      [deletedSource],
    );
    registry.registerActiveRequest('/del123.css?direct&ngcomp=ng-c1&e=0');

    registry.registerExternalRequest('keep456.css', keptSource);
    registry.registerServedStylesheet(
      {
        publicId: 'keep456.css',
        sourcePath: keptSource,
        normalizedCode: '.keep { color: blue; }',
      },
      [keptSource],
    );
    registry.registerActiveRequest('/keep456.css?direct&ngcomp=ng-c2&e=0');

    registry.removeSource(deletedSource);

    expect(registry.getServedContent('del123.css')).toBeUndefined();
    expect(registry.getServedContent(deletedSource)).toBeUndefined();
    expect(registry.resolveExternalSource('del123.css')).toBeUndefined();
    expect(registry.getRequestIdsForSource(deletedSource)).toEqual([]);

    expect(registry.getServedContent('keep456.css')).toBe(
      '.keep { color: blue; }',
    );
    expect(registry.resolveExternalSource('keep456.css')).toBe(keptSource);
    expect(registry.getRequestIdsForSource(keptSource)).toEqual([
      'keep456.css?direct&ngcomp=ng-c2&e=0',
      'keep456.css?ngcomp=ng-c2&e=0',
    ]);
  });

  it('preserves active records and aliases when unlinking an old stylesheet that shared the same publicId', () => {
    const registry = new AnalogStylesheetRegistry();
    const oldSource = '/project/src/app/a.css';
    const activeSource = '/project/src/app/b.css';
    const sharedPublicId = 'samehash.css';

    registry.registerServedStylesheet(
      {
        publicId: sharedPublicId,
        sourcePath: oldSource,
        normalizedCode: '.btn { color: red; }',
      },
      [oldSource],
    );
    registry.registerServedStylesheet(
      {
        publicId: sharedPublicId,
        sourcePath: activeSource,
        normalizedCode: '.btn { color: red; }',
      },
      [activeSource],
    );

    registry.removeSource(oldSource);

    expect(registry.getServedContent(oldSource)).toBeUndefined();
    expect(registry.getServedContent(sharedPublicId)).toBe(
      '.btn { color: red; }',
    );
    expect(registry.getServedContent(activeSource)).toBe(
      '.btn { color: red; }',
    );
  });

  it('retires obsolete inline stylesheet hashes on re-registration and evicts them when the owner component is unlinked', () => {
    const registry = new AnalogStylesheetRegistry();
    const componentFile = '/project/src/app/card.component.ts';

    const firstId = registerStylesheetContent(registry, {
      code: '.card { color: red; }',
      containingFile: componentFile,
      className: 'CardComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });
    const secondId = registerStylesheetContent(registry, {
      code: '.card { color: blue; }',
      containingFile: componentFile,
      className: 'CardComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });

    expect(firstId).not.toBe(secondId);
    expect(registry.getServedContent(firstId)).toBeUndefined();
    expect(registry.getServedContent(secondId)).toBe('.card { color: blue; }');

    registry.removeSource(componentFile);
    expect(registry.getServedContent(secondId)).toBeUndefined();
    expect(registry.servedCount).toBe(0);
  });
});
