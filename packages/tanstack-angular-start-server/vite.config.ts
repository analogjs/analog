/// <reference types="vitest" />

import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  return {
    root: import.meta.dirname,
    cacheDir: `../../node_modules/.vite/tanstack-angular-start-server`,
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [angular()],
    test: {
      reporters: ['default'],
      globals: true,
      environment: 'node',
      setupFiles: ['tests/test-setup.ts'],
      include: ['**/*.spec.ts'],
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
