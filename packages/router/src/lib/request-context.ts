import { isPlatformBrowser, isPlatformServer } from '@angular/common';
import {
  ApplicationRef,
  InjectionToken,
  PLATFORM_ID,
  TransferState,
  inject,
  makeStateKey,
} from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';

import { from, Observable, of } from 'rxjs';

import type { HTTPMethod } from 'h3';

import {
  injectBaseURL,
  injectAPIPrefix,
  injectInternalServerFetch,
  injectRequest,
  type ServerInternalFetch,
} from '../../tokens/src/index.js';

import { makeCacheKey } from './cache-key';
import { getRequestCookie, isSameOriginAnalogUrl } from './cookie-interceptor';

function mergeFetchParams(
  requestUrl: URL,
  request: HttpRequest<unknown>,
): Record<string, string | string[]> | undefined {
  const merged = new Map<string, string[]>();

  for (const key of requestUrl.searchParams.keys()) {
    const values = requestUrl.searchParams.getAll(key);

    if (values.length > 0) {
      merged.set(key, values);
    }
  }

  for (const key of request.params.keys()) {
    const values = request.params.getAll(key);

    if (values?.length) {
      merged.set(key, values);
    }
  }

  if (merged.size === 0) {
    return undefined;
  }

  return [...merged.entries()].reduce<Record<string, string | string[]>>(
    (params, [key, values]) => {
      params[key] = values.length === 1 ? values[0] : values;
      return params;
    },
    {},
  );
}

const TRANSFER_CACHE_STATE = /* @__PURE__ */ new InjectionToken<{
  isActive: boolean;
}>('ANALOG_TRANSFER_CACHE_STATE', {
  providedIn: 'root',
  factory: () => ({ isActive: true }),
});

/**
 * Stops restoring transferred responses once the app is first stable,
 * matching Angular's HTTP transfer cache.
 */
export function deactivateTransferCacheWhenStable(): () => void {
  const appRef = inject(ApplicationRef);
  const cacheState = inject(TRANSFER_CACHE_STATE);

  return () => {
    appRef.whenStable().then(() => {
      cacheState.isActive = false;
    });
  };
}

/**
 * Interceptor that is server-aware when making HttpClient requests.
 * Server-side requests use the full URL
 * Prerendering uses the internal Nitro $fetch function, along with state transfer
 * Client-side requests use the window.location.origin
 *
 * @param req HttpRequest<unknown>
 * @param next HttpHandlerFn
 * @returns
 */
export function requestContextInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const apiPrefix = injectAPIPrefix();
  const baseUrl = injectBaseURL();
  const transferState = inject(TransferState);
  const cacheState = inject(TRANSFER_CACHE_STATE);
  const platformId = inject(PLATFORM_ID);
  const isBrowser = isPlatformBrowser(platformId);
  const serverRequest = injectRequest();
  const nitroGlobal = globalThis as typeof globalThis & {
    $fetch?: ServerInternalFetch;
  };
  const internalFetch = injectInternalServerFetch();
  const serverFetch = internalFetch ?? nitroGlobal.$fetch;

  // during prerendering with Nitro
  if (
    serverFetch &&
    baseUrl &&
    (req.url.startsWith('/') ||
      req.url.startsWith(baseUrl) ||
      req.url.startsWith(`/${apiPrefix}`))
  ) {
    const requestUrl = new URL(req.urlWithParams, baseUrl);
    const cacheKey = makeCacheKey(
      req,
      `${requestUrl.pathname}${requestUrl.search}`,
    );
    const storeKey = makeStateKey<unknown>(`analog_${cacheKey}`);
    const fetchUrl = requestUrl.pathname;
    const fetchParams = mergeFetchParams(requestUrl, req);

    const responseType =
      req.responseType === 'arraybuffer' ? 'arrayBuffer' : req.responseType;

    const headers = req.headers
      .keys()
      .reduce((hdrs: Record<string, string>, current: string) => {
        const value = req.headers.get(current);
        return value != null ? { ...hdrs, [current]: value } : hdrs;
      }, {});

    if (
      isPlatformServer(platformId) &&
      !req.headers.has('cookie') &&
      isSameOriginAnalogUrl(req.url, baseUrl)
    ) {
      const cookies = getRequestCookie(serverRequest);
      if (cookies) {
        headers['cookie'] = cookies;
      }
    }

    return from<Promise<HttpResponse<unknown>>>(
      serverFetch
        .raw(fetchUrl, {
          method: req.method as HTTPMethod,
          body: req.body ? req.body : undefined,
          params: fetchParams,
          responseType,
          parseResponse:
            responseType === 'json' ? (text: string) => text : undefined,
          ignoreResponseError: true,
          headers,
        })
        .then((res) => {
          const cacheResponse = {
            body: res._data,
            headers: new HttpHeaders(res.headers),
            status: res.status ?? 200,
            statusText: res.statusText ?? 'OK',
            url: fetchUrl,
          };

          if (responseType === 'json' && typeof res._data === 'string') {
            try {
              cacheResponse.body =
                res._data === '' ? null : JSON.parse(res._data);
            } catch (error) {
              if (cacheResponse.status < 400) {
                throw new HttpErrorResponse({
                  ...cacheResponse,
                  error: { error, text: res._data },
                });
              }
            }
          }

          if (cacheResponse.status >= 400) {
            throw new HttpErrorResponse({
              ...cacheResponse,
              error: cacheResponse.body,
            });
          }

          const transferResponse = new HttpResponse(cacheResponse);

          if (req.transferCache !== false) {
            transferState.set(storeKey, cacheResponse);
          }
          return transferResponse;
        }),
    );
  }

  // on the client
  if (isBrowser && (req.url.startsWith('/') || req.url.includes('/_analog/'))) {
    // /_analog/ requests are full URLs
    const toAbsoluteUrl = (url: string) => new URL(url, window.location.origin);
    const requestUrl = toAbsoluteUrl(req.url).href;
    const { pathname, search } = toAbsoluteUrl(req.urlWithParams);
    const cacheKey = makeCacheKey(req, `${pathname}${search}`);
    const storeKey = makeStateKey<unknown>(`analog_${cacheKey}`);
    const cacheRestoreResponse =
      req.transferCache !== false && cacheState.isActive
        ? transferState.get(storeKey, null)
        : null;

    if (cacheRestoreResponse) {
      transferState.remove(storeKey);
      return of(new HttpResponse(cacheRestoreResponse));
    }

    return next(
      req.clone({
        url: requestUrl,
      }),
    );
  }

  // on the server
  if (baseUrl && (req.url.startsWith('/') || req.url.startsWith(baseUrl))) {
    const requestUrl =
      req.url.startsWith(baseUrl) && !req.url.startsWith('/')
        ? req.url
        : `${baseUrl}${req.url}`;

    return next(
      req.clone({
        url: requestUrl,
      }),
    );
  }

  return next(req);
}
