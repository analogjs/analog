import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import angular from '@analogjs/vite-plugin-angular';

const tsconfig =
  process.env['ANALOG_BUILD_LIB_TSCONFIG'] ??
  resolve(import.meta.dirname, 'tsconfig.lib.prod.json');

export default defineConfig({
  plugins: [
    angular({
      tsconfig,
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    emptyOutDir: false,
    lib: {
      entry: {
        'analogjs-tanstack-angular-start-server': resolve(
          import.meta.dirname,
          'src/index.ts',
        ),
      },
      formats: ['es'],
    },
    outDir: resolve(import.meta.dirname, 'dist'),
    rolldownOptions: {
      external: [
        /^@angular\/.*/,
        /^@analogjs\/.*/,
        /^@tanstack\/.*/,
        /^tanstack-angular-router.*/,
        /^rxjs/,
        /^node:/,
        'tslib',
      ],
      output: {
        chunkFileNames: 'fesm2022/[name].mjs',
        entryFileNames: 'fesm2022/[name].mjs',
      },
    },
  },
});
