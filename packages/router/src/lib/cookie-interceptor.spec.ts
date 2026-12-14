import { HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { lastValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BASE_URL, REQUEST, type ServerRequest } from '../../tokens/src';

import { cookieInterceptor } from './cookie-interceptor';

describe('cookieInterceptor', () => {
  const serverRequest = {
    headers: { cookie: 'authToken=secret; theme=dark' },
  } as unknown as ServerRequest;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: BASE_URL, useValue: 'http://localhost:3000' },
        { provide: REQUEST, useValue: serverRequest },
      ],
    });
  });

  it('forwards the incoming cookie header to same-origin /_analog/ requests while preserving existing headers', async () => {
    let forwardedRequest: HttpRequest<unknown> | undefined;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ body: {} }));
    });

    const request = new HttpRequest(
      'GET',
      'http://localhost:3000/api/_analog/pages/admin/index',
      null,
      { headers: new HttpHeaders({ 'x-custom': 'keep-me' }) },
    );

    await TestBed.runInInjectionContext(() =>
      lastValueFrom(cookieInterceptor(request, next)),
    );

    expect(forwardedRequest?.headers.get('cookie')).toBe(
      'authToken=secret; theme=dark',
    );
    expect(forwardedRequest?.headers.get('x-custom')).toBe('keep-me');
  });

  it('supports fetch-style Headers objects on the incoming request', async () => {
    TestBed.overrideProvider(REQUEST, {
      useValue: {
        headers: new Headers({ cookie: 'session=abc' }),
      } as unknown as ServerRequest,
    });

    let forwardedRequest: HttpRequest<unknown> | undefined;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ body: {} }));
    });

    await TestBed.runInInjectionContext(() =>
      lastValueFrom(
        cookieInterceptor(
          new HttpRequest('GET', '/api/_analog/pages/admin/index'),
          next,
        ),
      ),
    );

    expect(forwardedRequest?.headers.get('cookie')).toBe('session=abc');
  });

  it('does not overwrite an explicit cookie header already set on the request', async () => {
    let forwardedRequest: HttpRequest<unknown> | undefined;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ body: {} }));
    });

    const request = new HttpRequest(
      'GET',
      '/api/_analog/pages/admin/index',
      null,
      { headers: new HttpHeaders({ Cookie: 'override=1' }) },
    );

    await TestBed.runInInjectionContext(() =>
      lastValueFrom(cookieInterceptor(request, next)),
    );

    expect(forwardedRequest?.headers.get('cookie')).toBe('override=1');
  });

  it('does not attach a cookie header when the incoming request has no cookies', async () => {
    TestBed.overrideProvider(REQUEST, {
      useValue: { headers: {} } as unknown as ServerRequest,
    });

    let forwardedRequest: HttpRequest<unknown> | undefined;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ body: {} }));
    });

    await TestBed.runInInjectionContext(() =>
      lastValueFrom(
        cookieInterceptor(
          new HttpRequest('GET', '/api/_analog/pages/admin/index'),
          next,
        ),
      ),
    );

    expect(forwardedRequest?.headers.has('cookie')).toBe(false);
  });

  it('does not forward cookies to cross-origin or protocol-relative /_analog/ URLs', async () => {
    for (const url of [
      'https://evil.example/api/_analog/pages/admin/index',
      '//evil.example/api/_analog/pages/admin/index',
      'http://localhost:3000/api/v1/public?next=/_analog/pages/admin/index',
    ]) {
      let forwardedRequest: HttpRequest<unknown> | undefined;
      const next = vi.fn((req: HttpRequest<unknown>) => {
        forwardedRequest = req;
        return of(new HttpResponse({ body: {} }));
      });

      await TestBed.runInInjectionContext(() =>
        lastValueFrom(cookieInterceptor(new HttpRequest('GET', url), next)),
      );

      expect(forwardedRequest?.headers.has('cookie')).toBe(false);
    }
  });

  it('does not forward cookies on the browser platform', async () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'browser' });

    let forwardedRequest: HttpRequest<unknown> | undefined;
    const next = vi.fn((req: HttpRequest<unknown>) => {
      forwardedRequest = req;
      return of(new HttpResponse({ body: {} }));
    });

    await TestBed.runInInjectionContext(() =>
      lastValueFrom(
        cookieInterceptor(
          new HttpRequest('GET', '/api/_analog/pages/admin/index'),
          next,
        ),
      ),
    );

    expect(forwardedRequest?.headers.has('cookie')).toBe(false);
  });
});
