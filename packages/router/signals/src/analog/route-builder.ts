import { isPlatformBrowser } from '@angular/common';
import {
  inject,
  makeStateKey,
  PLATFORM_ID,
  TransferState,
} from '@angular/core';

import { ENDPOINT_EXTENSION } from '../../../src/lib/constants';
import {
  ANALOG_META_KEY,
  ANALOG_PAGE_ENDPOINTS,
} from '../../../src/lib/endpoints';
import {
  injectAPIPrefix,
  injectBaseURL,
  injectInternalServerFetch,
  injectRequest,
  type ServerInternalFetch,
} from '../../../tokens/src/index.js';
import type { Route, RouteMatch, UrlMatcher } from '../models';
import { isJsonLdObject, ROUTE_JSON_LD_KEY } from './json-ld';
import { ROUTE_META_TAGS_KEY } from './meta-tags';
import type {
  DefaultRouteMeta,
  RedirectRouteMeta,
  RouteExport,
  RouteMeta,
} from './models';

export type RouteModuleFactory = () => Promise<RouteExport>;

export type RouteModuleResolver<TFile> = (
  filename: string,
  fileLoader: () => Promise<TFile>,
) => RouteModuleFactory;

type RawRoute = {
  filename: string | null;
  rawSegment: string;
  ancestorRawSegments: string[];
  segment: string;
  level: number;
  children: RawRoute[];
};

type RawRouteMap = Record<string, RawRoute>;
type RawRouteByLevelMap = Record<number, RawRouteMap>;

const loadRequests = /* @__PURE__ */ new WeakMap<
  RouteMatch,
  Promise<unknown>
>();

export function injectRouteEndpointURL(route: RouteMatch): URL {
  const routeConfig = route.route as Route & {
    [ANALOG_META_KEY]: { endpoint: string; endpointKey: string };
  };

  const apiPrefix = injectAPIPrefix();
  const baseUrl = injectBaseURL();
  const { queryParams, fragment: hash, params, parent } = route;
  const segment = parent?.url.join('/') || '';
  const url = new URL(
    '',
    baseUrl ||
      (typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'http://localhost'),
  );
  url.pathname = `${
    url.pathname.endsWith('/') ? url.pathname : url.pathname + '/'
  }${apiPrefix}/_analog${routeConfig[ANALOG_META_KEY].endpoint}`;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(queryParams)) {
    for (const item of [value].flat()) {
      search.append(key, String(item));
    }
  }
  url.search = search.toString();
  url.hash = hash ?? '';

  for (const param of Object.keys(params)) {
    url.pathname = url.pathname.replace(`[${param}]`, params[param]);
  }
  url.pathname = url.pathname.replace('**', segment);

  return url;
}

async function loadRouteData(route: RouteMatch): Promise<unknown> {
  const routeConfig = route.route as
    | (Route & {
        [ANALOG_META_KEY]?: { endpoint: string; endpointKey: string };
      })
    | null;

  const endpointKey = routeConfig?.[ANALOG_META_KEY]?.endpointKey;
  if (!endpointKey || !ANALOG_PAGE_ENDPOINTS[endpointKey]) {
    return {};
  }

  const url = injectRouteEndpointURL(route);
  const transferState = inject(TransferState, { optional: true });
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const stateKey = makeStateKey<unknown>(
    `analog-load:${url.pathname}${url.search}`,
  );

  if (isBrowser && transferState?.hasKey(stateKey)) {
    const cached = transferState.get(stateKey, {});
    transferState.remove(stateKey);
    return cached;
  }

  const nitroGlobal = globalThis as typeof globalThis & {
    $fetch?: ServerInternalFetch;
  };
  const serverFetch = injectInternalServerFetch() ?? nitroGlobal.$fetch;

  if (!isBrowser && serverFetch) {
    const serverRequest = injectRequest();
    const cookie = serverRequest?.headers.cookie;
    const result = await serverFetch(`${url.pathname}${url.search}`, {
      headers: cookie ? { cookie } : undefined,
    });
    transferState?.set(stateKey, result);
    return result;
  }

  const response = await fetch(url.href);
  if (!response.ok) {
    throw new Error(
      `[Analog] Failed to load route data from ${url.pathname} (${response.status})`,
    );
  }
  const data = await response.json();
  if (!isBrowser) {
    transferState?.set(stateKey, data);
  }
  return data;
}

function isRedirectRouteMeta(
  routeMeta: RouteMeta,
): routeMeta is RedirectRouteMeta {
  return 'redirectTo' in routeMeta && routeMeta.redirectTo != null;
}

export function toRouteConfig(routeMeta: RouteMeta | undefined): Route {
  if (routeMeta && isRedirectRouteMeta(routeMeta)) {
    return routeMeta;
  }

  const defaultMeta: DefaultRouteMeta = (routeMeta ?? {}) as DefaultRouteMeta;
  const { meta, jsonLd, ...routeConfig } = defaultMeta;

  if (Array.isArray(meta)) {
    routeConfig.data = { ...routeConfig.data, [ROUTE_META_TAGS_KEY]: meta };
  } else if (typeof meta === 'function') {
    routeConfig.resolve = {
      ...routeConfig.resolve,
      [ROUTE_META_TAGS_KEY]: meta,
    };
  }

  if (Array.isArray(jsonLd) || isJsonLdObject(jsonLd)) {
    routeConfig.data = { ...routeConfig.data, [ROUTE_JSON_LD_KEY]: jsonLd };
  } else if (typeof jsonLd === 'function') {
    routeConfig.resolve = {
      ...routeConfig.resolve,
      [ROUTE_JSON_LD_KEY]: jsonLd,
    };
  }

  routeConfig.resolve = {
    ...routeConfig.resolve,
    load: (route: RouteMatch) => {
      let request = loadRequests.get(route);
      if (!request) {
        request = loadRouteData(route);
        loadRequests.set(route, request);
      }
      return request;
    },
  };

  return routeConfig;
}

export function createRoutes<TFile>(
  files: Record<string, () => Promise<TFile>>,
  resolveModule: RouteModuleResolver<TFile>,
  debug = false,
): Route[] {
  const filenames = Object.keys(files).sort((a, b) => {
    return getCollisionPriority(a) - getCollisionPriority(b);
  });

  if (filenames.length === 0) {
    return [];
  }

  const rawRoutesByLevelMap = filenames.reduce((acc, filename) => {
    const rawPath = toRawPath(filename);
    const rawSegments = rawPath.split('/');
    const level = rawSegments.length - 1;
    const rawSegment = rawSegments[level];
    const ancestorRawSegments = rawSegments.slice(0, level);

    const existing = acc[level]?.[rawPath];
    if (existing?.filename && existing.filename !== filename) {
      const shouldKeepExisting =
        getCollisionPriority(existing.filename) <
        getCollisionPriority(filename);
      if (shouldKeepExisting) {
        return acc;
      }
    }

    return {
      ...acc,
      [level]: {
        ...acc[level],
        [rawPath]: {
          filename,
          rawSegment,
          ancestorRawSegments,
          segment: toSegment(rawSegment),
          level,
          children: [],
        },
      },
    };
  }, {} as RawRouteByLevelMap);

  const allLevels = Object.keys(rawRoutesByLevelMap).map(Number);
  const maxLevel = Math.max(...allLevels);

  for (let level = maxLevel; level > 0; level--) {
    const rawRoutesMap = rawRoutesByLevelMap[level];
    const rawPaths = Object.keys(rawRoutesMap);

    for (const rawPath of rawPaths) {
      const rawRoute = rawRoutesMap[rawPath];
      const parentRawPath = rawRoute.ancestorRawSegments.join('/');
      const parentRawSegmentIndex = rawRoute.ancestorRawSegments.length - 1;
      const parentRawSegment =
        rawRoute.ancestorRawSegments[parentRawSegmentIndex];

      rawRoutesByLevelMap[level - 1] ||= {};
      rawRoutesByLevelMap[level - 1][parentRawPath] ||= {
        filename: null,
        rawSegment: parentRawSegment,
        ancestorRawSegments: rawRoute.ancestorRawSegments.slice(
          0,
          parentRawSegmentIndex,
        ),
        segment: toSegment(parentRawSegment),
        level: level - 1,
        children: [],
      };

      rawRoutesByLevelMap[level - 1][parentRawPath].children.push(rawRoute);
    }
  }

  const rootRawRoutesMap = rawRoutesByLevelMap[0];
  const rawRoutes = Object.keys(rootRawRoutesMap).map(
    (segment) => rootRawRoutesMap[segment],
  );
  sortRawRoutes(rawRoutes);

  return toRoutes(rawRoutes, files, resolveModule, debug);
}

function getCollisionPriority(filename: string): number {
  if (
    filename.includes('/src/app/pages/') ||
    filename.includes('/app/pages/') ||
    filename.includes('/src/content/')
  ) {
    return 0;
  }
  return 1;
}

function toRawPath(filename: string): string {
  return filename
    .replace(
      /^(?:[a-zA-Z]:[\\/])?(.*?)[\\/](?:routes|pages|content)[\\/]|(?:[\\/](?:app[\\/]pages|src[\\/]content)[\\/])|(\.page\.(js|ts|tsrx)$)|(\.(ts|md)$)/g,
      '',
    )
    .replace(/\[\[\.\.\.([^\]]+)\]\]/g, '(opt-$1)')
    .replace(/\[\.{3}.+\]/, '**')
    .replace(/\[([^\]]+)\]/g, ':$1');
}

function toSegment(rawSegment: string): string {
  return rawSegment
    .replace(/\(.*?\)/g, '')
    .replace(/(^|[./])index(?=[./]|$)/g, '$1')
    .replace(/\.|\/+/g, '/')
    .replace(/^\/+|\/+$/g, '');
}

function createOptionalCatchAllMatcher(paramName: string): UrlMatcher {
  return (segments) => {
    if (segments.length === 0) {
      return null;
    }
    return {
      consumed: segments,
      posParams: { [paramName]: segments.join('/') },
    };
  };
}

function toRoutes<TFile>(
  rawRoutes: RawRoute[],
  files: Record<string, () => Promise<TFile>>,
  resolveModule: RouteModuleResolver<TFile>,
  debug = false,
): Route[] {
  const routes: Route[] = [];

  for (const rawRoute of rawRoutes) {
    const children: Route[] | undefined =
      rawRoute.children.length > 0
        ? toRoutes(rawRoute.children, files, resolveModule, debug)
        : undefined;
    let module: RouteModuleFactory | undefined;
    let analogMeta: { endpoint: string; endpointKey: string } | undefined;

    if (rawRoute.filename && !debug) {
      module = resolveModule(rawRoute.filename, files[rawRoute.filename]);

      if (/\.page\.(?:ts|tsrx)$/.test(rawRoute.filename)) {
        const endpointKey = rawRoute.filename.replace(
          /\.page\.(?:ts|tsrx)$/,
          ENDPOINT_EXTENSION,
        );

        const rawEndpoint = rawRoute.filename
          .replace(/\.page\.(?:ts|tsrx)$/, '')
          .replace(/\[\[\.\.\..+\]\]/, '**')
          .replace(/\[\.{3}.+\]/, '**')
          .replace(/^(.*?)\/pages/, '/pages');

        const endpoint = (rawEndpoint || '')
          .replace(/\./g, '/')
          .replace(/\/\(([^/]+)\)/g, '/-$1-');

        analogMeta = {
          endpoint,
          endpointKey,
        };
      }
    }

    const optCatchAllMatch = rawRoute.filename?.match(/\[\[\.\.\.([^\]]+)\]\]/);
    const optCatchAllParam = optCatchAllMatch ? optCatchAllMatch[1] : null;
    const isIndexPage =
      rawRoute.segment === '' && !children && !optCatchAllParam;

    const route: Route = module
      ? {
          path: rawRoute.segment,
          // Without this, the router loads an index page to look for a match
          // when the URL points to another page.
          ...(isIndexPage ? { pathMatch: 'full' as const } : {}),
          loadChildren: () =>
            module!().then((m) => {
              const routeConfig = toRouteConfig(m.routeMeta);
              const hasRedirect = 'redirectTo' in routeConfig;
              const baseChild: Route = hasRedirect
                ? {
                    path: '',
                    ...routeConfig,
                  }
                : {
                    path: '',
                    component: m.default,
                    ...routeConfig,
                    children,
                    [ANALOG_META_KEY]: analogMeta,
                  };

              return [
                baseChild,
                ...(optCatchAllParam
                  ? [
                      {
                        matcher:
                          createOptionalCatchAllMatcher(optCatchAllParam),
                        ...(hasRedirect
                          ? routeConfig
                          : {
                              component: m.default,
                              ...routeConfig,
                              [ANALOG_META_KEY]: analogMeta,
                            }),
                      },
                    ]
                  : []),
              ];
            }),
        }
      : {
          path: rawRoute.segment,
          ...(debug
            ? {
                filename: rawRoute.filename ? rawRoute.filename : undefined,
                isLayout: !!(children && children.length > 0),
              }
            : {}),
          children,
        };

    routes.push(route);
  }

  return routes;
}

function sortRawRoutes(rawRoutes: RawRoute[]): void {
  rawRoutes.sort((a, b) => {
    let segmentA = deprioritizeSegment(a.segment);
    let segmentB = deprioritizeSegment(b.segment);

    if (a.children.length > b.children.length) {
      segmentA = `~${segmentA}`;
    } else if (a.children.length < b.children.length) {
      segmentB = `~${segmentB}`;
    }

    return segmentA > segmentB ? 1 : -1;
  });

  for (const rawRoute of rawRoutes) {
    sortRawRoutes(rawRoute.children);
  }
}

function deprioritizeSegment(segment: string): string {
  return segment.replaceAll(':', '~~').replaceAll('**', '~~~~');
}
