import { describe, expect, it, vi } from 'vitest';

import type * as ts from 'typescript';
import { augmentHostWithResources } from './host.js';
import { AnalogStylesheetRegistry } from './stylesheet-registry.js';

describe('augmentHostWithResources', () => {
  it('preprocesses external stylesheets before Vite transforms them', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn().mockResolvedValue({ code: '.demo{color:red}' });
    const stylePreprocessor = vi.fn(
      (code: string, filename: string) => `/* ${filename} */\n${code}`,
    );

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
      stylePreprocessor,
    });

    const result = await (host as any).transformResource(
      '.demo { color: red; }',
      {
        type: 'style',
        resourceFile: '/project/src/app/demo.component.css',
        containingFile: '/project/src/app/demo.component.ts',
      },
    );

    expect(stylePreprocessor).toHaveBeenCalledWith(
      '.demo { color: red; }',
      '/project/src/app/demo.component.css',
      {
        filename: '/project/src/app/demo.component.css',
        containingFile: '/project/src/app/demo.component.ts',
        resourceFile: '/project/src/app/demo.component.css',
        className: undefined,
        order: undefined,
        inline: false,
      },
    );
    expect(transform).toHaveBeenCalledWith(
      '/* /project/src/app/demo.component.css */\n.demo { color: red; }',
      '/project/src/app/demo.component.css?direct',
    );
    expect(result).toEqual({ content: '.demo{color:red}' });
  });

  it('warns when a stylesheet cannot be processed', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn().mockRejectedValue(new Error('Unknown utility'));
    const logger = { warn: vi.fn() };

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
      logger: logger as any,
    });

    const result = await (host as any).transformResource('.a {}', {
      type: 'style',
      resourceFile: '/project/src/app/demo.component.css',
      containingFile: '/project/src/app/demo.component.ts',
    });

    expect(result).toBeNull();
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringMatching(/demo\.component\.css.*Unknown utility/s),
      expect.anything(),
    );
  });

  it('fails the build when a stylesheet cannot be processed', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn().mockRejectedValue(new Error('Unknown utility'));

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
      isBuild: true,
    });

    await expect(
      (host as any).transformResource('.a {}', {
        type: 'style',
        resourceFile: '/project/src/app/demo.component.css',
        containingFile: '/project/src/app/demo.component.ts',
      }),
    ).rejects.toThrow(/demo\.component\.css.*Unknown utility/s);
  });

  it('falls back to the containing file for inline style filenames', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi
      .fn()
      .mockResolvedValue({ code: '.demo{display:grid}' });
    const stylePreprocessor = vi.fn(
      (code: string, filename: string) => `/* ${filename} */\n${code}`,
    );

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
      stylePreprocessor,
    });

    await (host as any).transformResource('.demo { display: grid; }', {
      type: 'style',
      containingFile: '/project/src/app/demo.component.ts',
    });

    expect(stylePreprocessor).toHaveBeenCalledWith(
      '.demo { display: grid; }',
      '/project/src/app/demo.component.ts.inline-0.css',
      {
        filename: '/project/src/app/demo.component.ts.inline-0.css',
        containingFile: '/project/src/app/demo.component.ts',
        resourceFile: undefined,
        className: undefined,
        order: undefined,
        inline: true,
      },
    );
    expect(transform).toHaveBeenCalledWith(
      '/* /project/src/app/demo.component.ts.inline-0.css */\n.demo { display: grid; }',
      '/project/src/app/demo.component.ts.inline-0.css?direct',
    );
  });

  it('preserves ancestor directories containing .ts in inline style filenames', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi
      .fn()
      .mockResolvedValue({ code: '.demo{display:grid}' });
    const stylePreprocessor = vi.fn(
      (code: string, filename: string) => `/* ${filename} */\n${code}`,
    );

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'scss',
      stylePreprocessor,
    });

    await (host as any).transformResource('.demo { display: grid; }', {
      type: 'style',
      containingFile: '/work/my.tsapp/src/demo.component.ts',
      className: 'DemoComponent',
      order: 1,
    });

    const expectedFilename =
      '/work/my.tsapp/src/demo.component.ts.DemoComponent-1.scss';
    expect(stylePreprocessor).toHaveBeenCalledWith(
      '.demo { display: grid; }',
      expectedFilename,
      {
        filename: expectedFilename,
        containingFile: '/work/my.tsapp/src/demo.component.ts',
        resourceFile: undefined,
        className: 'DemoComponent',
        order: 1,
        inline: true,
      },
    );
    expect(transform).toHaveBeenCalledWith(
      `/* ${expectedFilename} */\n.demo { display: grid; }`,
      `${expectedFilename}?direct`,
    );
  });

  it('preprocesses inline styles stored in the stylesheet registry', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn();
    const stylesheetRegistry = new AnalogStylesheetRegistry();
    const stylePreprocessor = vi.fn(
      (code: string, filename: string) => `/* ${filename} */\n${code}`,
    );

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
      stylesheetRegistry,
      stylePreprocessor,
    });

    const result = await (host as any).transformResource(
      '.demo { color: red; }',
      {
        type: 'style',
        containingFile: '/project/src/app/demo.component.ts',
        className: 'DemoComponent',
        order: 0,
      },
    );

    expect(stylePreprocessor).toHaveBeenCalledWith(
      '.demo { color: red; }',
      '/project/src/app/demo.component.ts.DemoComponent-0.css',
      {
        filename: '/project/src/app/demo.component.ts.DemoComponent-0.css',
        containingFile: '/project/src/app/demo.component.ts',
        resourceFile: undefined,
        className: 'DemoComponent',
        order: 0,
        inline: true,
      },
    );
    expect(transform).not.toHaveBeenCalled();
    expect(stylesheetRegistry.getServedContent(result.content)).toBe(
      '/* /project/src/app/demo.component.ts.DemoComponent-0.css */\n.demo { color: red; }',
    );
  });

  it('stores stylesheet dependencies and diagnostics from structured results', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn();
    const stylesheetRegistry = new AnalogStylesheetRegistry();
    const stylePreprocessor = vi.fn(() => ({
      code: '.demo { color: red; }',
      dependencies: [{ id: 'virtual:brandos/tailwind.css', kind: 'bridge' }],
      diagnostics: [
        {
          severity: 'warning',
          code: 'selector-contract-drift',
          message: 'Theme selector drift detected.',
        },
      ],
      tags: ['tailwind'],
    }));

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
      stylesheetRegistry,
      stylePreprocessor,
    });

    await (host as any).transformResource('.demo { color: red; }', {
      type: 'style',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      resourceFile: '/project/src/app/demo.component.css',
    });

    expect(
      stylesheetRegistry.getDependenciesForSource(
        '/project/src/app/demo.component.css',
      ),
    ).toEqual([{ id: 'virtual:brandos/tailwind.css', kind: 'bridge' }]);
    expect(
      stylesheetRegistry.getDiagnosticsForSource(
        '/project/src/app/demo.component.css',
      ),
    ).toEqual([
      {
        severity: 'warning',
        code: 'selector-contract-drift',
        message: 'Theme selector drift detected.',
      },
    ]);
    expect(
      stylesheetRegistry.getTagsForSource(
        '/project/src/app/demo.component.css',
      ),
    ).toEqual(['tailwind']);
  });

  it('returns null when eager stylesheet transform fails', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn().mockRejectedValue(new Error('boom'));

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'css',
    });

    await expect(
      (host as any).transformResource('.demo { color: red; }', {
        type: 'style',
        resourceFile: '/project/src/app/demo.component.css',
        containingFile: '/project/src/app/demo.component.ts',
      }),
    ).resolves.toBeNull();
  });

  it.each(['.css', '.scss', '.sass', '.less'])(
    'registers %s external stylesheets in the stylesheet registry',
    (ext) => {
      const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
      const stylesheetRegistry = new AnalogStylesheetRegistry();

      augmentHostWithResources(host, vi.fn() as any, {
        inlineStylesExtension: 'css',
        stylesheetRegistry,
      });

      const resolved = (host as any).resourceNameToFileName(
        `./demo.component${ext}`,
        '/project/src/app/demo.component.ts',
      );

      expect(resolved).toBe(`/project/src/app/demo.component${ext}`);
      expect(stylesheetRegistry.externalCount).toBe(1);
    },
  );

  it('reports transitive style dependencies from eager stylesheet transforms', async () => {
    const host = { readFile: vi.fn() } as unknown as ts.CompilerHost;
    const transform = vi.fn().mockResolvedValue({
      code: 'p { color: red; }',
      deps: new Set(['/project/src/styles/_vars.scss']),
    });
    const onStyleDependencies = vi.fn();

    augmentHostWithResources(host, transform as any, {
      inlineStylesExtension: 'scss',
      onStyleDependencies,
    });

    await (host as any).transformResource("@use '../styles/vars';", {
      type: 'style',
      resourceFile: '/project/src/app/demo.component.scss',
      containingFile: '/project/src/app/demo.component.ts',
    });

    expect(onStyleDependencies).toHaveBeenCalledWith(
      '/project/src/app/demo.component.ts',
      new Set(['/project/src/styles/_vars.scss']),
    );
  });
});
