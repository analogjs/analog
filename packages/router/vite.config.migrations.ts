import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    emptyOutDir: false,
    lib: {
      entry: {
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
      external: ['typescript'],
      output: {
        entryFileNames: '[name].js',
      },
    },
  },
});
