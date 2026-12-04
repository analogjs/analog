import { beforeEach, describe, expect, it, vi } from 'vitest';

let mockRolldownVersion: string | undefined;

vi.mock('vite', async () => {
  const actual = await vi.importActual<typeof import('vite')>('vite');
  return {
    ...actual,
    get rolldownVersion() {
      return mockRolldownVersion;
    },
  };
});

import { getJsTransformConfigKey, isRolldown } from './rolldown.js';

describe('rolldown utils', () => {
  beforeEach(() => {
    mockRolldownVersion = undefined;
  });

  it('detects when rolldown is enabled', () => {
    mockRolldownVersion = '1.0.0';

    expect(isRolldown()).toBe(true);
    expect(getJsTransformConfigKey()).toBe('oxc');
  });

  it('falls back to esbuild when rolldown is unavailable', () => {
    expect(isRolldown()).toBe(false);
    expect(getJsTransformConfigKey()).toBe('esbuild');
  });

  it('prefers plugin context meta when running under Vite 8 with a Vite 7 static import', () => {
    mockRolldownVersion = undefined;
    const vite8Meta = { viteVersion: '8.4.1', rolldownVersion: '1.3.4' };

    expect(isRolldown(vite8Meta)).toBe(true);
    expect(getJsTransformConfigKey(vite8Meta)).toBe('oxc');
  });

  it('prefers plugin context meta when running under Vite 7 with a Vite 8 static import', () => {
    mockRolldownVersion = '1.3.4';
    const vite7Meta = { viteVersion: '7.3.6' };

    expect(isRolldown(vite7Meta)).toBe(false);
    expect(getJsTransformConfigKey(vite7Meta)).toBe('esbuild');
  });
});
