import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  START_ENVIRONMENT_NAMES,
  tanStackStartVite,
  type TanStackStartViteInputConfig,
  type TanStackStartVitePluginCoreOptions,
} from '@tanstack/start-plugin-core/vite';
import type { Alias, Plugin, PluginOption } from 'vite';

const currentDir = dirname(fileURLToPath(import.meta.url));
const pkgSrcDir = resolve(currentDir, '..');
const defaultEntryDir = resolve(pkgSrcDir, 'default-entry');

export const angularStartDefaultEntryPaths = {
  client: resolve(defaultEntryDir, 'client.js'),
  server: resolve(defaultEntryDir, 'server.js'),
  start: resolve(defaultEntryDir, 'start.js'),
};

// `@tanstack/start-plugin-core` resolves compiler root imports and emits RPC
// imports using `@tanstack/${framework}-start*`. Map those specifiers to this
// package's built entry points so `@analogjs/tanstack-angular-start` works
// seamlessly without patching upstream Start.
const startPackageAliases: Array<Alias> = [
  {
    find: /^@tanstack\/angular-start$/,
    replacement: resolve(pkgSrcDir, 'index.js'),
  },
  {
    find: /^@tanstack\/angular-start\/client$/,
    replacement: resolve(pkgSrcDir, 'client.js'),
  },
  {
    find: /^@tanstack\/angular-start\/server$/,
    replacement: resolve(pkgSrcDir, 'server.js'),
  },
  {
    find: /^@tanstack\/angular-start\/client-rpc$/,
    replacement: resolve(pkgSrcDir, 'client-rpc.js'),
  },
  {
    find: /^@tanstack\/angular-start\/server-rpc$/,
    replacement: resolve(pkgSrcDir, 'server-rpc.js'),
  },
  {
    find: /^@tanstack\/angular-start\/ssr-rpc$/,
    replacement: resolve(pkgSrcDir, 'ssr-rpc.js'),
  },
  {
    find: /^@tanstack\/angular-start\/server-only$/,
    replacement: resolve(pkgSrcDir, 'server-only.js'),
  },
  {
    find: /^@tanstack\/angular-start\/client-only$/,
    replacement: resolve(pkgSrcDir, 'client-only.js'),
  },
];

const FILE_ROUTER_PLUGIN_PREFIXES = [
  'tanstack-start:route-tree-client-plugin',
  'tanstack:router-generator',
  'tanstack:router-',
  'tanstack-router-generator',
  'tanstack-router-code-splitter',
  'tanstack-router:',
];

function isUnsupportedFileRouterPlugin(plugin: Plugin): boolean {
  return FILE_ROUTER_PLUGIN_PREFIXES.some(
    (prefix) => plugin.name === prefix || plugin.name.startsWith(prefix),
  );
}

function adaptPluginForAngular(plugin: Plugin): Plugin {
  // `@analogjs/vite-plugin-angular` compiles `.ts` files from disk in either
  // `pre` (fast-compile / compilation-api) or normal (`ngtsc`) phase. Running
  // Start's server-fn compiler and import-protection in `post` ensures they
  // transform Angular's compiled JS output instead of having their transforms
  // overwritten by Angular's compiler.
  if (
    plugin.enforce === 'pre' &&
    (plugin.name.startsWith('tanstack-start-core::server-fn:') ||
      plugin.name === 'tanstack-start-core:import-protection')
  ) {
    return { ...plugin, enforce: 'post' };
  }
  return plugin;
}

function filterPluginOptions(options: PluginOption): PluginOption {
  if (!options || typeof options !== 'object') {
    return options;
  }
  if (Array.isArray(options)) {
    return options.map(filterPluginOptions).filter(Boolean);
  }
  if ('then' in options) {
    return options.then(filterPluginOptions);
  }
  if (isUnsupportedFileRouterPlugin(options)) {
    return null;
  }
  return adaptPluginForAngular(options);
}

export function tanstackStart(
  options?: TanStackStartViteInputConfig,
): Array<PluginOption> {
  const corePluginOpts: TanStackStartVitePluginCoreOptions = {
    framework:
      'angular' as unknown as TanStackStartVitePluginCoreOptions['framework'],
    defaultEntryPaths: angularStartDefaultEntryPaths,
    providerEnvironmentName: START_ENVIRONMENT_NAMES.server,
    ssrIsProvider: true,
    ssrResolverStrategy: {
      type: 'default',
    },
  };

  const mergedOptions: TanStackStartViteInputConfig = {
    ...options,
    importProtection: {
      ...options?.importProtection,
      client: {
        ...options?.importProtection?.client,
        specifiers: [
          '@analogjs/tanstack-angular-start/server',
          '@analogjs/tanstack-angular-start-server',
          ...(options?.importProtection?.client?.specifiers ?? []),
        ],
      },
    },
  };

  const corePlugins = filterPluginOptions(
    tanStackStartVite(corePluginOpts, mergedOptions),
  );

  return [
    {
      name: 'tanstack-angular-start:config',
      config() {
        return {
          resolve: {
            alias: startPackageAliases,
          },
        };
      },
      configResolved() {
        const g = globalThis as Record<string, unknown>;
        g['TSS_ROUTES_MANIFEST'] ??= {};
      },
      configEnvironment(environmentName, envOptions) {
        return {
          optimizeDeps:
            environmentName === START_ENVIRONMENT_NAMES.client ||
            (environmentName === START_ENVIRONMENT_NAMES.server &&
              envOptions.optimizeDeps?.noDiscovery === false)
              ? {
                  exclude: [
                    '@analogjs/tanstack-angular-start',
                    '@analogjs/tanstack-angular-start-client',
                    '@analogjs/tanstack-angular-start-server',
                    '@analogjs/tanstack-angular-router',
                    '@analogjs/tanstack-angular-router-devtools',
                  ],
                }
              : undefined,
        };
      },
    },
    ...(Array.isArray(corePlugins) ? corePlugins : [corePlugins]),
  ];
}
