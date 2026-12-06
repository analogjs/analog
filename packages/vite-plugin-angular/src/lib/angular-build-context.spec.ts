import { resolve } from 'node:path';
import { normalizePath } from 'vite';
import { describe, expect, it } from 'vitest';

import { createAngularHmrStore } from './angular-build-context.js';

describe('createAngularHmrStore component update ids', () => {
  const rootDir = '/workspace/host';
  const appFile = normalizePath(resolve(rootDir, 'src/App.ts'));

  it('lowercases the relative path on case-insensitive file systems', () => {
    // The Angular compiler canonicalizes the id baked into the component
    // through getCanonicalFileName(), which lowercases on case-insensitive
    // file systems, so the update id has to match that form.
    const hmr = createAngularHmrStore(rootDir, false);
    hmr.addClassName(appFile, 'App');

    expect(hmr.toComponentUpdateId(appFile)).toBe('src/app.ts@App');
    expect(hmr.toComponentUpdateIds(appFile)).toEqual(['src/app.ts@App']);
  });

  it('preserves İ like the compiler canonicalization on case-insensitive file systems', () => {
    // TypeScript's toFileNameLowerCase keeps İ (U+0130) as is, while plain
    // toLowerCase() turns it into i plus a combining dot, which would not
    // match the id baked into the compiled component.
    const hmr = createAngularHmrStore(rootDir, false);
    const dottedFile = normalizePath(resolve(rootDir, 'src/İ.ts'));
    hmr.addClassName(dottedFile, 'App');

    expect(hmr.toComponentUpdateId(dottedFile)).toBe('src/İ.ts@App');
    expect(hmr.toComponentUpdateIds(dottedFile)).toEqual(['src/İ.ts@App']);
    expect(hmr.resolveComponentFileId('src/İ.ts', 'App')).toBe(dottedFile);
  });

  it('maps a canonical id back to the real file on case-insensitive file systems', () => {
    const hmr = createAngularHmrStore(rootDir, false);
    hmr.addClassName(appFile, 'App');

    expect(hmr.resolveComponentFileId('src/app.ts', 'App')).toBe(appFile);
    expect(hmr.resolveComponentFileId('src/unknown.ts', 'Unknown')).toBe(
      normalizePath(resolve(rootDir, 'src/unknown.ts')),
    );
  });

  it('does not accept a stale exact key for a different class on case-insensitive file systems', () => {
    // After a case-only rename that also renames the class, the old
    // lowercase key can still be registered with the old class name. The
    // requested class has to decide which file the id resolves to.
    const hmr = createAngularHmrStore(rootDir, false);
    const staleFile = normalizePath(resolve(rootDir, 'src/app.ts'));
    hmr.addClassName(staleFile, 'OldApp');
    hmr.addClassName(appFile, 'App');

    expect(hmr.resolveComponentFileId('src/app.ts', 'App')).toBe(appFile);
    expect(hmr.resolveComponentFileId('src/app.ts', 'OldApp')).toBe(staleFile);
    expect(hmr.resolveComponentFileId('src/app.ts')).toBe(staleFile);
  });

  it('keeps the original case on case-sensitive file systems', () => {
    const hmr = createAngularHmrStore(rootDir, true);
    hmr.addClassName(appFile, 'App');

    expect(hmr.toComponentUpdateId(appFile)).toBe('src/App.ts@App');
    expect(hmr.toComponentUpdateIds(appFile)).toEqual(['src/App.ts@App']);
    expect(hmr.resolveComponentFileId('src/App.ts', 'App')).toBe(appFile);
  });
});
