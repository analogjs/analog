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
  replaceFiles,
  type FileReplacement,
} from './file-replacements.plugin.js';

const workspaceRoot = resolve('/workspace');

async function resolveWith(
  replacements: FileReplacement[],
  resolvedPath: string,
  environment = 'client',
  root = workspaceRoot,
  preserveSymlinks = false,
) {
  const plugin = replaceFiles(replacements, root);
  if (!plugin) {
    throw new Error('expected a plugin');
  }
  const configResolved = plugin.configResolved as (config: unknown) => void;
  configResolved({ resolve: { preserveSymlinks } });
  const resolveId = plugin.resolveId as (
    ...args: unknown[]
  ) => Promise<{ id: string } | null>;

  return resolveId.call(
    {
      environment: { name: environment },
      resolve: async () => ({ id: normalizePath(resolvedPath) }),
    },
    './env',
    undefined,
    {},
  );
}

describe('replaceFiles', () => {
  const replacements = [
    { replace: 'app/src/env.ts', with: 'app/src/env.prod.ts' },
  ];

  it('replaces the file at the workspace-relative path', async () => {
    await expect(
      resolveWith(replacements, resolve(workspaceRoot, 'app/src/env.ts')),
    ).resolves.toEqual({ id: resolve(workspaceRoot, 'app/src/env.prod.ts') });
  });

  it('does not replace another file that shares the path suffix', async () => {
    await expect(
      resolveWith(replacements, resolve(workspaceRoot, 'myapp/src/env.ts')),
    ).resolves.toBeNull();
  });

  it('does not replace another SSR file that shares the path suffix', async () => {
    await expect(
      resolveWith(
        [{ replace: 'app/src/env.ts', ssr: 'app/src/env.server.ts' }],
        resolve(workspaceRoot, 'myapp/src/env.ts'),
        'ssr',
      ),
    ).resolves.toBeNull();
  });

  it('matches an absolute replace path', async () => {
    const replace = resolve(workspaceRoot, 'app/src/env.ts');

    await expect(
      resolveWith([{ replace, with: 'app/src/env.prod.ts' }], replace),
    ).resolves.toEqual({ id: resolve(workspaceRoot, 'app/src/env.prod.ts') });
  });

  describe('with a symlinked workspaceRoot', () => {
    let tempDir: string | undefined;

    afterEach(() => {
      if (tempDir) {
        rmSync(tempDir, { recursive: true, force: true });
        tempDir = undefined;
      }
    });

    function createLinkedWorkspace() {
      tempDir = mkdtempSync(join(tmpdir(), 'analog-file-replacements-'));
      const realRoot = join(tempDir, 'real');
      const linkedRoot = join(tempDir, 'linked');
      mkdirSync(join(realRoot, 'app/src'), { recursive: true });
      writeFileSync(join(realRoot, 'app/src/env.ts'), '');
      symlinkSync(realRoot, linkedRoot, 'junction');

      return { realRoot: realpathSync.native(realRoot), linkedRoot };
    }

    it('matches the real path that Vite resolves to', async () => {
      const { realRoot, linkedRoot } = createLinkedWorkspace();

      await expect(
        resolveWith(
          replacements,
          join(realRoot, 'app/src/env.ts'),
          'client',
          linkedRoot,
        ),
      ).resolves.toEqual({ id: resolve(linkedRoot, 'app/src/env.prod.ts') });
    });

    it('matches the symlinked path when preserveSymlinks is set', async () => {
      const { linkedRoot } = createLinkedWorkspace();

      await expect(
        resolveWith(
          replacements,
          join(linkedRoot, 'app/src/env.ts'),
          'client',
          linkedRoot,
          true,
        ),
      ).resolves.toEqual({ id: resolve(linkedRoot, 'app/src/env.prod.ts') });
    });
  });
});
