/// <reference types="vitest" />

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pkg = JSON.parse(
  readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf8'),
) as { name: string; exports: Record<string, unknown> };

// Self-imports inside packages/router resolve against source package.json
// (`./src/*.ts`) via Node's package self-referencing rule. Alias them to the
// built FESM entries so tests exercising AOT-compiled directives load dist/.
const builtRouterAliases = Object.entries(pkg.exports)
  .filter(([, target]) => typeof target === 'string' && target.endsWith('.ts'))
  .map(([subpath]) => {
    const specifier =
      subpath === '.' ? pkg.name : `${pkg.name}/${subpath.slice(2)}`;
    const bundleName =
      subpath === '.'
        ? 'analogjs-router'
        : `analogjs-router-${subpath.slice(2).replaceAll('/', '-')}`;
    return {
      find: new RegExp(`^${specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
      replacement: resolve(
        import.meta.dirname,
        `dist/fesm2022/${bundleName}.mjs`,
      ),
    };
  });

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  return {
    root: import.meta.dirname,
    cacheDir: `../../node_modules/.vitest`,
    resolve: {
      tsconfigPaths: true,
      alias: builtRouterAliases,
    },
    test: {
      reporters: ['default'],
      globals: true,
      environment: 'jsdom',
      setupFiles: ['src/test-setup.ts'],
      include: ['**/*.spec.ts'],
      server: {
        deps: {
          // Published router code uses Vite's import.meta.env during navigation.
          inline: ['@analogjs/router'],
        },
      },
    },
    define: {
      'import.meta.vitest': mode !== 'production',
    },
  };
});
