import { resolve } from 'node:path';
import { defineConfig } from 'vite';
// Keep the npm-scope import so Nx can enforce project boundaries on this
// build-time dependency; `build-lib.mts` runs Vite from the workspace so the
// package still resolves correctly on Windows.
import angular from '@analogjs/vite-plugin-angular';

const tsconfig =
  process.env['ANALOG_BUILD_LIB_TSCONFIG'] ??
  resolve(import.meta.dirname, 'tsconfig.lib.prod.json');

export default defineConfig({
  plugins: [
    angular({
      tsconfig,
    }),
    {
      name: 'preserve-ng-dev-mode',
      // Keep `ngDevMode` guards intact in the published FESM library so
      // consumer apps get dev-mode warnings in dev/tests and strip them in prod.
      configResolved(config) {
        if (config.define && 'ngDevMode' in config.define) {
          delete config.define['ngDevMode'];
        }
      },
    },
  ],
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    emptyOutDir: false,
    lib: {
      entry: {
        'analogjs-router': resolve(import.meta.dirname, 'src/index.ts'),
        'analogjs-router-content': resolve(
          import.meta.dirname,
          'content/src/index.ts',
        ),
        'analogjs-router-content-signals': resolve(
          import.meta.dirname,
          'content/signals/src/index.ts',
        ),
        'analogjs-router-i18n': resolve(
          import.meta.dirname,
          'i18n/src/index.ts',
        ),
        'analogjs-router-tanstack-query': resolve(
          import.meta.dirname,
          'tanstack-query/src/index.ts',
        ),
        'analogjs-router-tanstack-query-signals': resolve(
          import.meta.dirname,
          'tanstack-query/signals/src/index.ts',
        ),
        'analogjs-router-tanstack-query-server': resolve(
          import.meta.dirname,
          'tanstack-query/server/src/index.ts',
        ),
        'analogjs-router-server': resolve(
          import.meta.dirname,
          'server/src/index.ts',
        ),
        'analogjs-router-server-actions': resolve(
          import.meta.dirname,
          'server/actions/src/index.ts',
        ),
        'analogjs-router-signals': resolve(
          import.meta.dirname,
          'signals/src/index.ts',
        ),
        'analogjs-router-tokens': resolve(
          import.meta.dirname,
          'tokens/src/index.ts',
        ),
        // Loaded by `ng update` from migrations/migration.json.
        'migrations/remove-request-context-interceptor/remove-request-context-interceptor':
          resolve(
            import.meta.dirname,
            'migrations/remove-request-context-interceptor/remove-request-context-interceptor.ts',
          ),
        'migrations/migrate-deprecated-router-apis/migrate-deprecated-router-apis':
          resolve(
            import.meta.dirname,
            'migrations/migrate-deprecated-router-apis/migrate-deprecated-router-apis.ts',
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
        /^rxjs/,
        'tslib',
        'typescript',
        'h3',
        /^nitro\/.*/,
        // Server entries reach for Node builtins. Bundling them lets Vite
        // swap in its browser stubs, so `node:async_hooks` resolved to an
        // object with no `AsyncLocalStorage` and SSR failed at first render.
        /^node:/,
      ],
      output: {
        chunkFileNames: 'fesm2022/[name].mjs',
        entryFileNames: (chunk) =>
          chunk.name.startsWith('migrations/')
            ? '[name].js'
            : 'fesm2022/[name].mjs',
        codeSplitting: {
          groups: [
            {
              name: 'tokens',
              test: /tokens\/src\//,
            },
            {
              name: 'route-table',
              test: /src\/lib\/route-table/,
            },
            {
              name: 'server-fn-client',
              test: /src\/lib\/server-fn\/inject-server-fn/,
            },
            {
              name: 'request-context',
              test: /src\/lib\/(?:request-context|cookie-interceptor|cache-key)/,
            },
          ],
        },
      },
    },
  },
});
