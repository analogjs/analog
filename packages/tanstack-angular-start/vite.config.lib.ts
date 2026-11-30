import path, { join, resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { defineConfig, normalizePath, type Plugin } from 'vite';
import {
  oxcDtsPlugin,
  readDistPackageJson,
} from '../../tools/build/shared-plugins.ts';

const pkgDir = resolve(import.meta.dirname);

function copyPackageJsonPlugin(): Plugin {
  return {
    name: 'copy-package-json',
    writeBundle(options) {
      const outDir = options.dir!;
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'package.json'), readDistPackageJson(pkgDir));
    },
  };
}

export default defineConfig({
  plugins: [oxcDtsPlugin(pkgDir), copyPackageJsonPlugin()],
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    emptyOutDir: false,
    lib: {
      entry: {
        'src/index': resolve(pkgDir, 'src/index.ts'),
        'src/client': resolve(pkgDir, 'src/client.ts'),
        'src/server': resolve(pkgDir, 'src/server.ts'),
        'src/client-rpc': resolve(pkgDir, 'src/client-rpc.ts'),
        'src/server-rpc': resolve(pkgDir, 'src/server-rpc.ts'),
        'src/ssr-rpc': resolve(pkgDir, 'src/ssr-rpc.ts'),
        'src/server-only': resolve(pkgDir, 'src/server-only.ts'),
        'src/client-only': resolve(pkgDir, 'src/client-only.ts'),
        'src/plugin/vite': resolve(pkgDir, 'src/plugin/vite.ts'),
        'src/default-entry/client': resolve(
          pkgDir,
          'src/default-entry/client.ts',
        ),
        'src/default-entry/server': resolve(
          pkgDir,
          'src/default-entry/server.ts',
        ),
        'src/default-entry/start': resolve(
          pkgDir,
          'src/default-entry/start.ts',
        ),
      },
      formats: ['es' as const],
    },
    outDir: resolve(pkgDir, 'dist'),
    rolldownOptions: {
      external: (id: string) =>
        !id.startsWith('.') && !id.startsWith('\0') && !path.isAbsolute(id),
      output: {
        preserveModules: true,
        preserveModulesRoot: normalizePath(import.meta.dirname),
        entryFileNames: '[name].js',
      },
    },
  },
});
