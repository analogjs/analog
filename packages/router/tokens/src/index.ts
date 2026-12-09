import {
  InjectionToken,
  assertInInjectionContext,
  inject,
} from '@angular/core';
import type { $Fetch } from 'ofetch';
import type {
  IncomingMessage,
  ServerResponse as NodeServerResponse,
} from 'node:http';

export type ServerRequest = IncomingMessage & { originalUrl: string };
export type ServerResponse = NodeServerResponse;
export type ServerInternalFetch = $Fetch;
export type ServerContext = {
  req: ServerRequest;
  res: ServerResponse;
  fetch?: ServerInternalFetch;
  /** Trusted route policy supplied by the SSR host. */
  streaming?: boolean;
  /** Aborted when the host request is cancelled. */
  signal?: AbortSignal;
  /** Keeps an edge request alive until stream cleanup completes. */
  waitUntil?: (task: Promise<void>) => void;
  /** Finish failed progressive HTTP documents with a generic error view. */
  renderErrorsAsHtml?: boolean;
};

export const REQUEST: InjectionToken<ServerRequest> =
  /* @__PURE__ */ new InjectionToken<ServerRequest>(
    '@analogjs/router Server Request',
  );
export const RESPONSE: InjectionToken<ServerResponse> =
  /* @__PURE__ */ new InjectionToken<ServerResponse>(
    '@analogjs/router Server Response',
  );
export const BASE_URL: InjectionToken<string> =
  /* @__PURE__ */ new InjectionToken<string>('@analogjs/router Base URL');
export const INTERNAL_FETCH: InjectionToken<ServerInternalFetch> =
  /* @__PURE__ */ new InjectionToken<ServerInternalFetch>(
    '@analogjs/router Internal Server Fetch',
  );

export const API_PREFIX: InjectionToken<string> =
  /* @__PURE__ */ new InjectionToken<string>('@analogjs/router API Prefix');

export function injectRequest(): ServerRequest | null {
  return inject(REQUEST, { optional: true });
}

export function injectResponse(): ServerResponse | null {
  return inject(RESPONSE, { optional: true });
}

export function injectBaseURL(): string | null {
  return inject(BASE_URL, { optional: true });
}

export function injectInternalServerFetch(): ServerInternalFetch | null {
  return inject(INTERNAL_FETCH, { optional: true });
}

export function injectAPIPrefix(): string {
  return inject(API_PREFIX);
}

export const LOCALE: InjectionToken<string> =
  /* @__PURE__ */ new InjectionToken<string>('@analogjs/router Locale');

export function injectLocale(): string | null {
  assertInInjectionContext(injectLocale);
  return inject(LOCALE, { optional: true });
}
