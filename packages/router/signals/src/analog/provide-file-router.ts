import { ɵHTTP_ROOT_INTERCEPTOR_FNS as HTTP_ROOT_INTERCEPTOR_FNS } from '@angular/common/http';
import {
  APP_BOOTSTRAP_LISTENER,
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

import { cookieInterceptor } from '../../../src/lib/cookie-interceptor';
import {
  deactivateTransferCacheWhenStable,
  requestContextInterceptor,
} from '../../../src/lib/request-context';
import {
  ANALOG_CONTENT_FILE_COUNT,
  ANALOG_EXTRA_ROUTE_FILE_SOURCES,
  ANALOG_ROUTE_FILES,
  type ExtraRouteFileSource,
} from '../../../src/lib/route-files';
import { API_PREFIX } from '../../../tokens/src/index.js';
import { ROUTES, Routes } from '../models';
import {
  provideRouter,
  RouterFeature,
  RouterFeatureKind,
  withResolvers,
} from '../provide_router';
import type { RouteExport } from './models';
import { createRoutes } from './route-builder';

declare const ANALOG_API_PREFIX: string;

export function provideFileRouter(
  ...features: RouterFeature[]
): EnvironmentProviders {
  const extraFeatures = features.filter((f) => f.ɵkind >= 100);
  const routerFeatures = features.filter((f) => f.ɵkind < 100);
  const hasResolvers = routerFeatures.some(
    (f) => f.ɵkind === RouterFeatureKind.Resolvers,
  );
  const allRouterFeatures = hasResolvers
    ? routerFeatures
    : [withResolvers(), ...routerFeatures];

  return makeEnvironmentProviders([
    extraFeatures.map((f) => f.ɵproviders),
    provideRouter([], ...allRouterFeatures),
    {
      provide: ROUTES,
      multi: true,
      useFactory: () => {
        const extraSources =
          inject(ANALOG_EXTRA_ROUTE_FILE_SOURCES, { optional: true }) ?? [];

        if (
          import.meta.env.DEV &&
          extraSources.length === 0 &&
          ANALOG_CONTENT_FILE_COUNT > 0
        ) {
          console.warn(
            `[Analog] ${ANALOG_CONTENT_FILE_COUNT} content route file(s) ` +
              `discovered but withContentRoutes() is not configured.`,
          );
        }

        if (extraSources.length === 0) {
          return createRoutes(
            ANALOG_ROUTE_FILES as Record<string, () => Promise<RouteExport>>,
            (_filename, fileLoader) => fileLoader as () => Promise<RouteExport>,
          );
        }

        const allFiles: Record<string, () => Promise<unknown>> = {
          ...(ANALOG_ROUTE_FILES as Record<string, () => Promise<unknown>>),
        };
        const resolverMap = new Map<
          string,
          ExtraRouteFileSource['resolveModule']
        >();

        for (const source of extraSources) {
          for (const [key, loader] of Object.entries(source.files)) {
            allFiles[key] = loader as () => Promise<unknown>;
            resolverMap.set(key, source.resolveModule);
          }
        }

        return createRoutes(allFiles, (filename, fileLoader) => {
          const resolver = resolverMap.get(filename);
          return resolver
            ? (resolver(filename, fileLoader) as () => Promise<RouteExport>)
            : (fileLoader as () => Promise<RouteExport>);
        });
      },
    },
    {
      provide: HTTP_ROOT_INTERCEPTOR_FNS,
      multi: true,
      useValue: requestContextInterceptor,
    },
    {
      provide: APP_BOOTSTRAP_LISTENER,
      multi: true,
      useFactory: deactivateTransferCacheWhenStable,
    },
    {
      provide: HTTP_ROOT_INTERCEPTOR_FNS,
      multi: true,
      useValue: cookieInterceptor,
    },
    {
      provide: API_PREFIX,
      useFactory(): string {
        return typeof ANALOG_API_PREFIX !== 'undefined'
          ? ANALOG_API_PREFIX
          : 'api';
      },
    },
  ]);
}

export function withExtraRoutes(
  routes: Routes,
): RouterFeature<typeof RouterFeatureKind.ExtraRoutes> {
  return {
    ɵkind: RouterFeatureKind.ExtraRoutes,
    ɵproviders: [{ provide: ROUTES, useValue: routes, multi: true }],
  };
}
