import { isPlatformServer } from '@angular/common';
import { HttpHandlerFn, HttpRequest, HttpEvent } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  injectBaseURL,
  injectRequest,
  type ServerRequest,
} from '../../tokens/src/index.js';

export function isSameOriginAnalogUrl(
  url: string,
  baseUrl: string | null,
): boolean {
  if (!url.includes('/_analog/')) {
    return false;
  }

  try {
    const origin = baseUrl ? new URL(baseUrl).origin : 'http://analog.invalid';
    const parsed = new URL(url, origin);
    return parsed.origin === origin && parsed.pathname.includes('/_analog/');
  } catch {
    return false;
  }
}

export function getRequestCookie(
  serverRequest: ServerRequest | null,
): string | undefined {
  const headers = (serverRequest as { headers?: unknown } | null)?.headers;
  if (!headers || typeof headers !== 'object') {
    return undefined;
  }

  if ('get' in headers && typeof headers.get === 'function') {
    return (headers.get('cookie') as string | null) || undefined;
  }

  const cookie = (headers as Record<string, string | string[] | undefined>)[
    'cookie'
  ];
  if (Array.isArray(cookie)) {
    return cookie.filter(Boolean).join('; ') || undefined;
  }

  return cookie || undefined;
}

export function cookieInterceptor(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  location: object = inject(PLATFORM_ID),
  serverRequest: ServerRequest | null = injectRequest(),
  baseUrl: string | null = injectBaseURL(),
): Observable<HttpEvent<unknown>> {
  if (
    isPlatformServer(location) &&
    !req.headers.has('cookie') &&
    isSameOriginAnalogUrl(req.url, baseUrl)
  ) {
    const cookies = getRequestCookie(serverRequest);
    if (cookies) {
      return next(
        req.clone({
          headers: req.headers.set('cookie', cookies),
        }),
      );
    }
  }

  return next(req);
}
