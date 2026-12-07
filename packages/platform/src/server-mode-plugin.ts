import { resolve } from 'node:path';
import { Plugin, normalizePath } from 'vite';

export const SERVER_MODE_ID = 'virtual:@analogjs/platform/server-mode';
const RESOLVED_SERVER_MODE_ID = `\0${SERVER_MODE_ID}`;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildEntryServerFilter(entryPath: string): RegExp {
  const pattern = entryPath.split('/').map(escapeRegExp).join('[\\\\/]');
  return new RegExp(`^${pattern}$`);
}

function buildInitialEntryServerFilter(entryServer?: string): RegExp {
  const normalized = (entryServer ?? 'src/main.server.ts')
    .replace(/\\/g, '/')
    .replace(/\/+$/, '');
  const filename = normalized.split('/').pop() || 'main.server.ts';
  return new RegExp(`(?:^|[\\\\/])${escapeRegExp(filename)}$`);
}

type TransformObjectHook = Extract<
  NonNullable<Plugin['transform']>,
  { handler: unknown }
>;

/**
 * Serves a module that sets `globalThis.ngServerMode = true`.
 *
 * Angular decides at provider-creation time whether browser-only features
 * such as event replay apply, and `provideClientHydration()` runs while the
 * app config module evaluates, before `platformServer()` or
 * `provideServerRendering()` set the flag. The SSR entry imports this module
 * first so the flag is set before any application module evaluates. A text
 * replacement cannot do this because Angular is pre-bundled for SSR.
 */
export function serverModePlugin(entryServer?: string): Plugin[] {
  let entryServerPath = '';

  const transformHook: TransformObjectHook = {
    filter: {
      id: buildInitialEntryServerFilter(entryServer),
    },
    handler(code, id, options) {
      if (options?.ssr && normalizePath(id) === entryServerPath) {
        return {
          code: `import ${JSON.stringify(SERVER_MODE_ID)};\n${code}`,
          map: null,
        };
      }
      return undefined;
    },
  };

  return [
    {
      name: 'analogjs-server-mode-plugin',
      enforce: 'post',
      configResolved(config) {
        entryServerPath = normalizePath(
          resolve(config.root, entryServer ?? 'src/main.server.ts'),
        );
        transformHook.filter = {
          id: buildEntryServerFilter(entryServerPath),
        };
      },
      // Nitro v2 builds `main.server.ts` as the SSR entry directly, so set the
      // flag there too.
      transform: transformHook,
      resolveId: {
        filter: {
          id: /^virtual:@analogjs\/platform\/server-mode$/,
        },
        handler(id) {
          return id === SERVER_MODE_ID ? RESOLVED_SERVER_MODE_ID : undefined;
        },
      },
      load: {
        filter: {
          // eslint-disable-next-line no-control-regex
          id: /^\0virtual:@analogjs\/platform\/server-mode$/,
        },
        handler(id) {
          return id === RESOLVED_SERVER_MODE_ID
            ? 'globalThis.ngServerMode = true;\nexport {};\n'
            : undefined;
        },
      },
    },
  ];
}
