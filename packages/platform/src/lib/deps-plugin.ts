import { dirname, resolve } from 'node:path';
import { normalizePath, type Plugin, type UserConfig } from 'vite';
import { crawlFrameworkPkgs } from 'vitefu';

import { angularLinkerPlugin } from './nitro/angular-linker-plugin.js';
import { Options } from './options.js';
import { debugPlatform } from './utils/debug.js';
import { getJsTransformConfigKey, isRolldown } from './utils/rolldown.js';

const ANGULAR_LINKED_SSR_DEPS = [
  '@angular/compiler',
  '@angular/core',
  '@angular/platform-browser',
  '@angular/platform-server',
];

const ANGULAR_COMPILER_PLUGIN_NAMES = new Set([
  '@analogjs/vite-plugin-angular',
  '@analogjs/vite-plugin-angular-fast-compile',
  '@analogjs/vite-plugin-angular-compilation-api',
  '@analogjs/vite-plugin-angular-ngp',
]);

async function hasAngularCompilerPlugin(
  plugins: UserConfig['plugins'],
): Promise<boolean> {
  for (const entry of plugins ?? []) {
    const resolved = await entry;
    if (!resolved) {
      continue;
    }
    if (Array.isArray(resolved)) {
      if (await hasAngularCompilerPlugin(resolved)) {
        return true;
      }
    } else if (
      typeof resolved === 'object' &&
      'name' in resolved &&
      typeof resolved.name === 'string' &&
      ANGULAR_COMPILER_PLUGIN_NAMES.has(resolved.name)
    ) {
      return true;
    }
  }
  return false;
}

export function depsPlugin(options?: Options): Plugin[] {
  const workspaceRoot =
    options?.workspaceRoot ?? process.env['NX_WORKSPACE_ROOT'] ?? process.cwd();

  return [
    {
      name: 'analogjs-deps-plugin',
      async config(userConfig) {
        // Skip Vite's built-in ts/js transform so `@analogjs/vite-plugin-angular`
        // (when the user includes it) owns Angular file compilation. Without an
        // Angular compiler plugin, keep Vite's default transform enabled so
        // server routes (e.g. Nitro v3) and TypeScript files still transpile.
        // Users who run an alternative compiler, or compile non-Angular server
        // code with Vite, set the transform in their own Vite config. Theirs is
        // kept as-is: merging would concatenate these excludes into it, and an
        // exclude wins over any include they set.
        const jsTransformKey = getJsTransformConfigKey();
        // Vite 8 still converts a user's `esbuild` object to `oxc` (unless
        // `oxc` is set), but `esbuild: false` no longer has any effect there.
        const userTransform =
          userConfig?.[jsTransformKey] !== undefined ||
          (jsTransformKey === 'oxc' && !!userConfig?.esbuild);
        const hasAngularCompiler =
          !userTransform &&
          (await hasAngularCompilerPlugin(userConfig?.plugins));
        // With `server`, Vite compiles the server entry's directory instead,
        // which the Angular compiler leaves alone.
        const transform = hasAngularCompiler
          ? options?.server
            ? {
                include: [
                  `${normalizePath(
                    resolve(
                      userConfig?.root ?? process.cwd(),
                      dirname(options.server.entry),
                    ),
                  )}/**/*.ts`,
                ],
              }
            : { exclude: ['**/*.ts', '**/*.js'] }
          : undefined;
        debugPlatform('deps transform config', {
          jsTransformKey,
          transform: userTransform ? 'user' : (transform ?? 'default'),
        });

        return {
          ...(transform ? { [jsTransformKey]: transform } : {}),
          ssr: {
            noExternal: [
              '@analogjs/**',
              /^@analogjs\//,
              'es-toolkit',
              'firebase/**',
              'firebase-admin/**',
              'rxfire',
              '@ng-web-apis/**',
              '@taiga-ui/**',
              /^@tanstack\/angular-/,
            ],
            // The server pre-bundle is resolved separately from the client
            // one, so a secondary entry point left out of it loads its own
            // copy of `@angular/core`. `inject()` then runs against a runtime
            // with no active injection context and SSR fails with NG0203.
            // With Rolldown, the rest of Angular is pre-bundled too and the
            // partial-compilation packages are linked, so the server needs no JIT.
            optimizeDeps: {
              include: [
                ...(isRolldown() ? ANGULAR_LINKED_SSR_DEPS : []),
                '@angular/common',
                '@angular/common/http',
                '@angular/core/rxjs-interop',
              ],
              ...(isRolldown()
                ? { rolldownOptions: { plugins: [angularLinkerPlugin()] } }
                : {}),
            },
          },
          optimizeDeps: {
            include: [
              '@angular/common',
              '@angular/common/http',
              '@angular/core/rxjs-interop',
              'front-matter',
            ],
            exclude: [
              '@angular/platform-server',
              '@analogjs/content',
              '@analogjs/router',
              '@nx/angular',
              '@nx/vite',
              '@nx/devkit',
              '@nx/js',
              '@nx/devkit',
              '@nx/cypress',
              '@nx/jest',
              '@nx/js',
              '@nx/eslint',
              '@nx/webpack',
              '@nx/web',
              '@nx/workspace',
              '@nx/eslint',
              '@nx/module-federation',
              '@nx/rspack',
              'webpack',
              'fsevents',
              'nx',
            ],
          },
        };
      },
    },
    {
      name: 'analogjs-auto-discover-deps',
      async config(config, { command }) {
        const pkgConfig = await crawlFrameworkPkgs({
          root: workspaceRoot,
          isBuild: command === 'build',
          viteUserConfig: config,
          isSemiFrameworkPkgByJson(pkgJson) {
            return pkgJson['module'] && pkgJson['module'].includes('fesm');
          },
        });
        return pkgConfig;
      },
    },
  ];
}
