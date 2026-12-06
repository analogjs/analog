import { createRequire } from 'node:module';
import { join } from 'node:path';
import { Plugin } from 'vite';

import { Options } from './options.js';
import {
  activateDeferredDebug,
  applyDebugOption,
  debugPlatform,
} from './utils/debug.js';
import { routerPlugin } from './router-plugin.js';
import { analogIntegrationPlugin } from './analog-integration-plugin.js';
import {
  i18nDefRegistryPlugin,
  ssrBuildPlugin,
} from './ssr/ssr-build-plugin.js';
import { contentPlugin } from './content-plugin.js';
import { i18nExtractPlugin } from './i18n-extract-plugin.js';
import { clearClientPageEndpointsPlugin } from './clear-client-page-endpoint.js';
import { depsPlugin } from './deps-plugin.js';
import { injectHTMLPlugin } from './ssr/inject-html-plugin.js';
import {
  deferStreamingPlugin,
  MIN_STREAMING_ANGULAR_MAJOR,
  streamingSupportedOnAngular,
} from './ssr/defer-streaming-plugin.js';
import { serverModePlugin } from '../server-mode-plugin.js';
import { typedRoutes } from './typed-routes-plugin.js';
import { analogNitroPlugin } from './nitro/analog-nitro-plugin.js';
import { serverPlugin } from './server-plugin.js';

/**
 * The installed `@angular/core` major version, resolved from the workspace root
 * (where the app's Angular is installed). Returns `null` when it cannot be
 * detected, in which case streaming is not blocked and the build-time
 * anchor-drift detection is relied on instead.
 */
function getAngularCoreMajor(workspaceRoot: string): number | null {
  try {
    const req = createRequire(join(workspaceRoot, 'noop.js'));
    const { version } = req('@angular/core/package.json') as {
      version: string;
    };
    const major = Number.parseInt(version.split('.')[0], 10);
    return Number.isNaN(major) ? null : major;
  } catch {
    return null;
  }
}

export function platformPlugin(opts: Options = {}): Plugin[] {
  applyDebugOption(opts.debug, opts.workspaceRoot);

  const isTest = process.env['NODE_ENV'] === 'test' || !!process.env['VITEST'];
  const { ...platformOptions } = {
    ssr: true,
    ...opts,
  };

  // Streaming patches the compiled @angular/core, which needs a supported
  // Angular version. Turn it off otherwise so the renderer stays buffered.
  if (platformOptions.ssr && platformOptions.experimental?.streaming) {
    const major = getAngularCoreMajor(
      platformOptions.workspaceRoot ?? process.cwd(),
    );
    if (!streamingSupportedOnAngular(major)) {
      console.warn(
        `[@analogjs/platform] experimental.streaming requires Angular ` +
          `${MIN_STREAMING_ANGULAR_MAJOR}+ (detected v${major}); streaming is ` +
          `disabled and rendering falls back to buffered SSR.`,
      );
      platformOptions.experimental = {
        ...platformOptions.experimental,
        streaming: false,
      };
    }
  }

  debugPlatform('experimental options resolved', {
    typedRouting: platformOptions.experimental?.typedRouting,
  });

  return [
    ...(platformOptions.experimental?.typedRouting
      ? [
          typedRoutes({
            ...(typeof platformOptions.experimental.typedRouting === 'object'
              ? platformOptions.experimental.typedRouting
              : {}),
            workspaceRoot: platformOptions.workspaceRoot,
            additionalPagesDirs: platformOptions.additionalPagesDirs,
            additionalContentDirs: platformOptions.additionalContentDirs,
          }),
        ]
      : []),
    {
      name: 'analogjs-debug-activate',
      config(_, { command }) {
        activateDeferredDebug(command);
      },
    },
    // `nitro()` from `@analogjs/vite-plugin-nitro` reads these as its defaults.
    {
      name: '@analogjs/platform-options',
      api: { analogOptions: platformOptions },
    },
    ...(!isTest ? [analogNitroPlugin(platformOptions)] : []),
    ...(platformOptions.server && !isTest
      ? [serverPlugin(platformOptions.server, platformOptions)]
      : []),
    ...(platformOptions.ssr
      ? [...ssrBuildPlugin(), ...injectHTMLPlugin()]
      : []),
    ...(platformOptions.ssr && platformOptions.experimental?.streaming
      ? [deferStreamingPlugin()]
      : []),
    ...(!isTest ? depsPlugin(platformOptions) : []),
    ...routerPlugin(platformOptions),
    analogIntegrationPlugin(platformOptions),
    ...contentPlugin(platformOptions?.content, platformOptions),
    ...(platformOptions.i18n ? [i18nDefRegistryPlugin()] : []),
    ...(platformOptions.i18n?.extract
      ? [i18nExtractPlugin(platformOptions.i18n)]
      : []),
    ...serverModePlugin(platformOptions.entryServer),
    clearClientPageEndpointsPlugin(),
  ];
}
