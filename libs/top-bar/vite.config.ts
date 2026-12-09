/// <reference types="vitest" />

import { resolve } from 'node:path';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const tsconfig =
    process.env['ANALOG_BUILD_LIB_TSCONFIG'] ??
    (command === 'build'
      ? `${__dirname}/tsconfig.lib.json`
      : `${__dirname}/tsconfig.spec.json`);

  return {
    root: __dirname,
    cacheDir: '../../node_modules/.vite/libs/top-bar',
    plugins: [
      angular({ jit: false, tsconfig }),
      viteStaticCopy({
        targets: [{ src: ['*.md', 'package.json'], dest: '.' }],
      }),
    ],
    resolve: {
      mainFields: ['module'],
      ...(command === 'build'
        ? {}
        : {
            alias: {
              '@analogjs/router/signals': resolve(
                __dirname,
                '../../packages/router/dist/fesm2022/analogjs-router-signals.mjs',
              ),
            },
          }),
    },
    build: {
      target: ['esnext'],
      sourcemap: true,
      lib: {
        entry: 'src/index.ts',
        fileName: 'fesm2022/top-bar',
        formats: ['es'],
      },
      rollupOptions: {
        external: [/^@angular\/.*/, /^@analogjs\/.*/, 'rxjs', 'rxjs/operators'],
        output: {
          preserveModules: false,
        },
      },
      cssCodeSplit: false,
      cssMinify: true,
      minify: false,
    },
    test: {
      reporters: ['default'],
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['**/*.spec.ts'],
      cacheDir: '../../node_modules/.vitest',
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
