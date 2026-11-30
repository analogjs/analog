/// <reference types="vitest" />

import angular from '@analogjs/vite-plugin-angular';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@analogjs/tanstack-angular-start/plugin/vite';
import { nitro } from 'nitro/vite';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { getWorkspaceDependencyExcludes } from '../../tools/vite/get-workspace-dependency-excludes.js';

export default defineConfig(({ mode }) => {
  const isTest = mode === 'test' || !!process.env['VITEST'];

  return {
    root: import.meta.dirname,
    publicDir: 'src/public',
    build: {
      reportCompressedSize: true,
      target: ['es2020'],
    },
    optimizeDeps: {
      // Keep workspace Angular libraries on the source-transform path so Vite
      // compiles external templates/styles instead of prebundling them.
      exclude: getWorkspaceDependencyExcludes(import.meta.dirname),
    },
    plugins: [
      tailwindcss(),
      ...(!isTest
        ? [
            tanstackStart({
              srcDirectory: 'src',
            }),
          ]
        : []),
      angular(),
      ...(!isTest
        ? [
            nitro({
              serverDir: 'src/server',
              output: {
                dir: resolve(
                  import.meta.dirname,
                  '../../dist/apps/tanstack-router-app',
                ),
              },
            }),
          ]
        : []),
    ],
    test: {
      reporters: ['default'],
      coverage: {
        reportsDirectory: '../../coverage/apps/tanstack-router-app',
        provider: 'v8',
      },
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['**/*.spec.ts'],
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
