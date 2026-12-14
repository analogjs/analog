import { ServerResponse } from 'node:http';
import { Connect, Plugin, ViteDevServer } from 'vite';

import {
  isAngularBuildContext,
  resolveComponentFileCandidate,
  type AngularBuildContext,
} from './angular-build-context.js';
import { HmrUpdateResult } from './models.js';
import { parseComponentUpdateId } from './utils/compilation-shared.js';
import { debugHmr } from './utils/debug.js';

const ANGULAR_COMPONENT_PREFIX = '/@ng/component';
const FILE_PREFIX = 'file:';
const ANGULAR_COMPONENT_RE = /\/@ng\/component/;
const RESOLVE_ANGULAR_COMPONENT_RE = /^file:[\s\S]*\/@ng\/component/;

export interface ComponentUpdates {
  classNames: Map<string, Set<string>>;
  fileEmitter: (file: string, className: string) => HmrUpdateResult | undefined;
  rootDir?: string;
  rootDirs?: readonly string[];
  resolveComponentFileId?: (
    fileId: string,
    className?: string,
    isKnownCandidate?: (candidate: string) => boolean,
  ) => string;
  hasPendingUpdate?: (fileId: string, className?: string) => boolean;
  getPendingUpdate?: (fileId: string, className: string) => string | undefined;
  deletePendingUpdate?: (fileId: string, className?: string) => void;
  clearPendingUpdates?: () => void;
}

function createProxyMatchers(
  proxy: ViteDevServer['config']['server']['proxy'],
): Array<(url: string) => boolean> {
  if (!proxy) {
    return [];
  }

  const matchers: Array<(url: string) => boolean> = [];
  for (const [context, opts] of Object.entries(proxy)) {
    if (!opts) {
      continue;
    }
    // Skip proxy rules with custom bypass handlers that may route local
    // requests back to this dev server.
    if (typeof opts === 'object' && typeof opts.bypass === 'function') {
      continue;
    }
    if (context.startsWith('^')) {
      const regex = new RegExp(context);
      matchers.push((url) => regex.test(url));
    } else {
      matchers.push((url) => url.startsWith(context));
    }
  }
  return matchers;
}

export function liveReloadPlugin(
  ctxOrUpdates?: AngularBuildContext | ComponentUpdates,
): Plugin {
  const updates: ComponentUpdates = isAngularBuildContext(ctxOrUpdates)
    ? ctxOrUpdates.hmr
    : (ctxOrUpdates ?? {
        classNames: new Map<string, Set<string>>(),
        fileEmitter: () => undefined,
      });

  const resolveFileId = (
    fileId: string,
    className?: string,
    server?: ViteDevServer,
  ): string => {
    const isKnownCandidate = server
      ? (candidate: string) => !!server.moduleGraph.getModuleById(candidate)
      : undefined;
    if (updates.resolveComponentFileId) {
      return updates.resolveComponentFileId(
        fileId,
        className,
        isKnownCandidate,
      );
    }
    const candidateRoots = updates.rootDirs?.length
      ? updates.rootDirs
      : [updates.rootDir ?? process.cwd()];
    return resolveComponentFileCandidate(
      fileId,
      candidateRoots,
      updates.classNames,
      className,
      isKnownCandidate,
    );
  };

  return {
    name: 'analogjs-live-reload-plugin',
    apply: 'serve',
    config(config) {
      if (config.server?.hmr === false) {
        return;
      }
      if (config.define && 'ngHmrMode' in config.define) {
        return;
      }
      return {
        define: {
          ngHmrMode: 'true',
        },
      };
    },
    transformIndexHtml() {
      // A document load indicates a full page load/reload; clear pending
      // component updates so initial chunk requests do not fetch stale patches.
      updates.clearPendingUpdates?.();
      return undefined;
    },
    configureServer(server: ViteDevServer) {
      if (server.config.server.hmr === false) {
        debugHmr('middleware disabled: vite server.hmr is false');
        return;
      }

      const hotChannel = server.environments?.client?.hot ?? server.ws;

      hotChannel?.on?.(
        'angular:log',
        (data: { text?: string; kind?: string } | undefined) => {
          if (typeof data?.text !== 'string') {
            return;
          }
          const logger = server.config.logger;
          switch (data.kind) {
            case 'error':
              logger?.error(`[CLIENT ERROR]: ${data.text}`);
              break;
            case 'warning':
              logger?.warn(`[CLIENT WARNING]: ${data.text}`);
              break;
            default:
              logger?.info(`[CLIENT INFO]: ${data.text}`);
              break;
          }
        },
      );

      // Invalidation occurs when Angular's runtime (ɵɵreplaceMetadata) cannot
      // apply an in-place component update and asks the server to reload.
      hotChannel?.on?.(
        'angular:invalidate',
        (
          data: { id?: string; message?: string; error?: boolean } | undefined,
        ) => {
          if (typeof data?.id === 'string') {
            const [fileId, className] = parseComponentUpdateId(data.id);
            if (fileId) {
              updates.deletePendingUpdate?.(
                resolveFileId(fileId, className, server),
                className || undefined,
              );
            }
          }

          const logger = server.config.logger;
          if (data?.error) {
            logger?.error(
              `Component update failed${data.message ? `: ${data.message}` : '.'}`,
            );
          } else {
            logger?.warn(
              `Component update unsupported${data?.message ? `: ${data.message}` : '.'}`,
            );
          }

          debugHmr('angular:invalidate received — sending full reload', {
            id: data?.id,
            error: !!data?.error,
          });
          server.ws.send({
            type: 'full-reload',
            path: '*',
          });
        },
      );

      const proxyMatchers = createProxyMatchers(server.config.server.proxy);

      const angularComponentMiddleware: Connect.HandleFunction = async (
        req: Connect.IncomingMessage,
        res: ServerResponse<Connect.IncomingMessage>,
        next: Connect.NextFunction,
      ) => {
        if (req.url === undefined || res.writableEnded) {
          return;
        }

        if (
          !req.url.includes(ANGULAR_COMPONENT_PREFIX) ||
          proxyMatchers.some((match) => match(req.url!))
        ) {
          next();

          return;
        }

        const requestUrl = new URL(req.url, 'http://localhost');
        const componentId = requestUrl.searchParams.get('c');

        if (!componentId) {
          res.statusCode = 400;
          res.end();

          return;
        }

        const [fileId, className] = parseComponentUpdateId(componentId);
        const resolvedId = resolveFileId(fileId, className, server);
        const moduleNode = server.moduleGraph.getModuleById(resolvedId);
        const knownClasses = updates.classNames.get(resolvedId);
        const hasPending = updates.hasPendingUpdate?.(resolvedId, className);

        if (!moduleNode && !knownClasses?.size && !hasPending) {
          debugHmr('middleware: passed through (unknown component)', {
            resolvedId,
            className,
          });
          next();
          return;
        }

        const hasKnownClass = className
          ? !!knownClasses?.has(className)
          : !!knownClasses?.size;
        const shouldServe =
          hasPending ||
          (!!moduleNode?.lastInvalidationTimestamp && hasKnownClass);

        // Don't send an HMR update unless there is a pending/invalidated update
        if (!shouldServe) {
          debugHmr('middleware: skipped (no pending update)', {
            resolvedId,
            className,
          });
          res.setHeader('Content-Type', 'text/javascript');
          res.setHeader('Cache-Control', 'no-cache');
          res.end('');
          return;
        }

        const pendingCode = updates.getPendingUpdate?.(resolvedId, className);
        const updateCode =
          pendingCode !== undefined
            ? pendingCode
            : (updates.fileEmitter(resolvedId, className)?.hmrUpdateCode ?? '');
        debugHmr('middleware: served component update', {
          resolvedId,
          className,
          hasCode: !!updateCode,
        });
        res.setHeader('Content-Type', 'text/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(updateCode);
      };

      server.middlewares.use(angularComponentMiddleware);
    },
    resolveId: {
      filter: {
        id: RESOLVE_ANGULAR_COMPONENT_RE,
      },
      handler(id, _importer, options) {
        if (
          options?.ssr &&
          id.startsWith(FILE_PREFIX) &&
          id.includes(ANGULAR_COMPONENT_PREFIX)
        ) {
          return `\0${id}`;
        }

        return undefined;
      },
    },
    load: {
      filter: {
        id: ANGULAR_COMPONENT_RE,
      },
      handler(id, options) {
        if (options?.ssr && id.includes(ANGULAR_COMPONENT_PREFIX)) {
          const requestUrl = new URL(id.slice(1), 'http://localhost');
          const componentId = requestUrl.searchParams.get('c');

          if (!componentId) {
            return;
          }

          const [fileId, className] = parseComponentUpdateId(componentId);
          const resolvedId = resolveFileId(fileId, className);
          const pendingCode = updates.getPendingUpdate?.(resolvedId, className);
          if (pendingCode !== undefined) {
            return pendingCode;
          }
          const result = updates.fileEmitter(resolvedId, className);

          return result?.hmrUpdateCode || '';
        }

        return;
      },
    },
  };
}
