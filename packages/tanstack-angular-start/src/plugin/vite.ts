import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  START_ENVIRONMENT_NAMES,
  tanStackStartVite,
  type TanStackStartViteInputConfig,
  type TanStackStartVitePluginCoreOptions,
} from '@tanstack/start-plugin-core/vite';
import type { Plugin, PluginOption } from 'vite';

const currentDir = dirname(fileURLToPath(import.meta.url));
const defaultEntryDir = resolve(currentDir, '..', 'default-entry');

export const angularStartDefaultEntryPaths = {
  client: resolve(defaultEntryDir, 'client.js'),
  server: resolve(defaultEntryDir, 'server.js'),
  start: resolve(defaultEntryDir, 'start.js'),
};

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

  const corePlugins = filterPluginOptions(
    tanStackStartVite(corePluginOpts, options),
  );

  return [
    {
      name: 'tanstack-angular-start:config',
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
                    '@tanstack/angular-start',
                    '@tanstack/angular-start-client',
                    '@tanstack/angular-start-server',
                    'tanstack-angular-router-experimental',
                    'tanstack-angular-router-devtools-experimental',
                  ],
                }
              : undefined,
        };
      },
    },
    ...(Array.isArray(corePlugins) ? corePlugins : [corePlugins]),
  ];
}
