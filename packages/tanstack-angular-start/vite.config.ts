/// <reference types="vitest" />

import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    root: import.meta.dirname,
    cacheDir: `../../node_modules/.vite/tanstack-angular-start`,
    resolve: {
      tsconfigPaths: true,
    },
    test: {
      reporters: ['default'],
      globals: true,
      environment: 'node',
      include: ['**/*.spec.ts'],
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
