import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { normalizePath } from 'vite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createReplacementShim,
  normalizeNgpFileReplacements,
  toRelativeImportSpecifier,
} from './ngp-file-replacements.js';

describe('toRelativeImportSpecifier', () => {
  it('maps TypeScript extensions to JS equivalents for same-dir and cross-dir paths', () => {
    expect(
      toRelativeImportSpecifier(
        '/workspace/src/environments/environment.ts',
        '/workspace/src/environments/environment.prod.ts',
      ),
    ).toBe('./environment.prod.js');

    expect(
      toRelativeImportSpecifier(
        '/workspace/src/environments/environment.ts',
        '/workspace/src/alt-prod/env.mts',
      ),
    ).toBe('../alt-prod/env.mjs');

    expect(
      toRelativeImportSpecifier(
        '/workspace/src/environments/environment.ts',
        '/workspace/src/alt-prod/env.cts',
      ),
    ).toBe('../alt-prod/env.cjs');

    expect(
      toRelativeImportSpecifier(
        '/workspace/src/environments/environment.ts',
        '/workspace/src/environments/environment.prod.js',
      ),
    ).toBe('./environment.prod.js');
  });
});

describe('createReplacementShim', () => {
  const replacePath = '/workspace/src/environments/environment.ts';
  const withPath = '/workspace/src/environments/environment.prod.ts';

  it('re-exports named exports', () => {
    expect(
      createReplacementShim(
        replacePath,
        withPath,
        'export const environment = { production: true };\n',
      ),
    ).toBe('export * from "./environment.prod.js";\n');
  });

  it('re-exports value default exports across declaration forms', () => {
    for (const source of [
      'export default { production: true };\n',
      'export default class ProdEnv {}\n',
      'export default abstract class BaseProdEnv {}\n',
      'const env = { production: true };\nexport { env as default };\n',
      "export { default } from './other.js';\n",
      "export * as default from './other.js';\n",
      "export * as 'default' from './other.js';\n",
      'interface Env { prod: boolean }\nconst Env = { prod: true };\nexport default Env;\n',
      'interface fn { tag: string }\ndeclare function fn(): number;\nexport default fn;\n',
    ]) {
      expect(createReplacementShim(replacePath, withPath, source)).toBe(
        'export * from "./environment.prod.js";\nexport { default } from "./environment.prod.js";\n',
      );
    }
  });

  it('re-exports type-only default exports with `export type`', () => {
    for (const source of [
      'export default interface Env { production: boolean }\n',
      'type Env = { production: boolean };\nexport default Env;\n',
      'type Env = { production: boolean };\nexport type { Env as default };\n',
      'type Env = { production: boolean };\nexport { type Env as default };\n',
      "export type { default } from './other.js';\n",
      "export type * as default from './other.js';\n",
    ]) {
      expect(createReplacementShim(replacePath, withPath, source)).toBe(
        'export * from "./environment.prod.js";\nexport type { default } from "./environment.prod.js";\n',
      );
    }
  });

  it('emits a side-effect import for non-module scripts', () => {
    expect(
      createReplacementShim(
        replacePath,
        withPath,
        "console.log('prod init');\n",
      ),
    ).toBe('import "./environment.prod.js";\n');
  });

  it('emits export * for side-effect-only ES modules', () => {
    expect(
      createReplacementShim(replacePath, withPath, "import 'zone.js';\n"),
    ).toBe('export * from "./environment.prod.js";\n');
  });

  it('emits CommonJS export = forwarding for TS export assignments', () => {
    expect(
      createReplacementShim(
        replacePath,
        withPath,
        'const env = { production: true };\nexport = env;\n',
      ),
    ).toBe('import _r = require("./environment.prod.js");\nexport = _r;\n');
  });
});

describe('normalizeNgpFileReplacements', () => {
  let tempDir: string | undefined;

  afterEach(() => {
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = undefined;
    }
  });

  it('skips SSR-only, non-TS, self-replacement, and shadowed duplicate entries', () => {
    tempDir = mkdtempSync(join(tmpdir(), 'analog-ngp-fr-'));
    const root = realpathSync.native(tempDir);
    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, 'src/env.ts'), '');
    writeFileSync(join(root, 'src/env.prod.ts'), '');
    writeFileSync(join(root, 'src/env.alt.ts'), '');
    writeFileSync(join(root, 'src/ssr.ts'), '');
    writeFileSync(join(root, 'src/ssr.server.ts'), '');
    mkdirSync(join(root, 'project.ts/src'), { recursive: true });
    writeFileSync(join(root, 'src/config.ts'), '');
    writeFileSync(join(root, 'src/config-embedded.ts'), '');
    writeFileSync(join(root, 'src/config-dir.ts'), '');
    writeFileSync(join(root, 'src/config.json'), '{}');
    writeFileSync(join(root, 'src/config.prod.json'), '{}');
    writeFileSync(join(root, 'src/config.prod.ts.json'), '{}');
    writeFileSync(join(root, 'project.ts/src/config.json'), '{}');

    const result = normalizeNgpFileReplacements(
      [
        { replace: 'src/env.ts', with: 'src/env.prod.ts' },
        { replace: 'src/env.ts', with: 'src/env.alt.ts' },
        { replace: 'src/ssr.ts', ssr: 'src/ssr.server.ts' },
        { replace: 'src/ssr.ts', with: 'src/env.prod.ts' },
        { replace: 'src/config.json', with: 'src/config.prod.json' },
        { replace: 'src/config.ts', with: 'src/config.prod.json' },
        { replace: 'src/config-embedded.ts', with: 'src/config.prod.ts.json' },
        {
          replace: 'src/config-dir.ts',
          with: 'project.ts/src/config.json',
        },
        { replace: 'src/env.prod.ts', with: 'src/env.prod.ts' },
      ],
      root,
      false,
    );

    expect(result).toEqual([
      {
        replacePath: normalizePath(resolve(root, 'src/env.ts')),
        withPath: normalizePath(resolve(root, 'src/env.prod.ts')),
        analyzerReplacePath: normalizePath(resolve(root, 'src/env.ts')),
        analyzerWithPath: normalizePath(resolve(root, 'src/env.prod.ts')),
      },
    ]);
  });

  it('respects preserveSymlinks while keeping canonical analyzer paths', () => {
    tempDir = mkdtempSync(join(tmpdir(), 'analog-ngp-fr-symlink-'));
    const realRoot = join(tempDir, 'real');
    const linkedRoot = join(tempDir, 'linked');
    mkdirSync(join(realRoot, 'src'), { recursive: true });
    writeFileSync(join(realRoot, 'src/env.ts'), '');
    writeFileSync(join(realRoot, 'src/env.prod.ts'), '');
    symlinkSync(realRoot, linkedRoot, 'junction');

    const realResolvedRoot = realpathSync.native(realRoot);
    const replacements = [{ replace: 'src/env.ts', with: 'src/env.prod.ts' }];

    expect(
      normalizeNgpFileReplacements(replacements, linkedRoot, false),
    ).toEqual([
      {
        replacePath: normalizePath(join(realResolvedRoot, 'src/env.ts')),
        withPath: normalizePath(join(realResolvedRoot, 'src/env.prod.ts')),
        analyzerReplacePath: normalizePath(
          join(realResolvedRoot, 'src/env.ts'),
        ),
        analyzerWithPath: normalizePath(
          join(realResolvedRoot, 'src/env.prod.ts'),
        ),
      },
    ]);

    expect(
      normalizeNgpFileReplacements(replacements, linkedRoot, true),
    ).toEqual([
      {
        replacePath: normalizePath(join(linkedRoot, 'src/env.ts')),
        withPath: normalizePath(join(linkedRoot, 'src/env.prod.ts')),
        analyzerReplacePath: normalizePath(
          join(realResolvedRoot, 'src/env.ts'),
        ),
        analyzerWithPath: normalizePath(
          join(realResolvedRoot, 'src/env.prod.ts'),
        ),
      },
    ]);
  });
});
