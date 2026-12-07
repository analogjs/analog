import type { Injector } from '@angular/core';
import type { ServerContext } from '@analogjs/router/tokens';
import * as h3 from 'h3';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { $fetch } from 'ofetch';
import { createRouter } from 'radix3';

import { getBaseUrl } from './provide-server-context';
import { BUFFERED_STREAM } from './utils/stream-request';
import { createServerFnAppInjector } from './server-fn/app-injector';
import { callServerFn } from './server-fn/event-handler';
import { nodeContext, withResponseHeaders } from './server-fn/node-context';
import {
  ANALOG_SERVER_MANIFEST,
  type AnalogServerManifest,
  type PageEndpointModule,
} from './server-manifest';

/**
 * The Node request and response behind a `Request`, when the host has them.
 * They become Analog's `REQUEST`/`RESPONSE` and the page endpoint `req`/`res`.
 */
export type AnalogRequestContext = {
  req: IncomingMessage;
  res: ServerResponse;
};

/**
 * A `Response` for Analog's requests, or `null` for anything else. Without a
 * context (fetch-native hosts), a Node request/response pair is created from
 * the `Request`, and what the app sets on that response is folded into the
 * returned `Response`.
 */
export type AnalogRequestHandler = (
  request: Request,
  context?: AnalogRequestContext,
) => Promise<Response | null>;

export type AnalogRequestOptions = {
  /**
   * Serves server-side fetches that Analog doesn't handle, such as the host's
   * own routes. Fetch-native hosts can pass their app's `fetch`.
   */
  fetch?: (request: Request) => Promise<Response>;
};

type PageRoute = { importEndpoint: () => Promise<PageEndpointModule> };

const SERVER_FN_PREFIX = '/_analog/fn/';

/**
 * Handles Analog's requests: server functions and page endpoints, then SSR
 * for GET requests outside the API prefix. Static client files are the
 * host's job; serve them first, without an index fallback, or SSR answers
 * asset URLs.
 */
export function createAnalogRequestHandler(
  options: AnalogRequestOptions = {},
): AnalogRequestHandler {
  const manifest = serverManifest();
  const apiPrefix = `/${manifest.apiPrefix}/`;
  const pageEndpointPrefix = `${apiPrefix}_analog/pages/`;
  const pageRoutes = createRouter<PageRoute>({
    routes: Object.fromEntries(
      Object.entries(manifest.pageEndpoints).map(([route, importEndpoint]) => [
        route,
        { importEndpoint },
      ]),
    ),
  });
  // Server functions register when their module is imported, so dispatch
  // waits for every module along with the app injector.
  const appInjector = Promise.all([
    manifest.config(),
    ...manifest.serverFnModules.map((load) => load()),
  ]).then(([config]) => createServerFnAppInjector(config));
  // Failures surface on server function requests, not as unhandled rejections.
  appInjector.catch(() => undefined);

  async function route(
    request: Request,
    url: URL,
    context: AnalogRequestContext,
  ): Promise<Response | null> {
    if (url.pathname.startsWith(SERVER_FN_PREFIX)) {
      const id = url.pathname.slice(SERVER_FN_PREFIX.length);
      return callServerFn(id, request, context, await appInjector);
    }
    if (url.pathname.startsWith(pageEndpointPrefix)) {
      const match = pageRoutes.lookup(url.pathname);
      return match
        ? callPageEndpoint(
            match,
            request,
            url,
            context,
            serverFetch(baseUrl(context)),
          )
        : null;
    }
    if (request.method === 'GET' && !url.pathname.startsWith(apiPrefix)) {
      return renderPage(
        manifest,
        request,
        url,
        context,
        serverFetch(baseUrl(context)),
      );
    }
    return null;
  }

  const handle: AnalogRequestHandler = async (request, context) => {
    const url = new URL(request.url);
    if (context) {
      return route(request, url, context);
    }
    const created = nodeContext(request, url);
    const response = await route(request, url, created);
    return response && withResponseHeaders(response, created.res);
  };

  /**
   * An ofetch instance for page endpoints' `fetch` and the router's SSR
   * interceptor, which records responses in TransferState. Same-origin
   * requests run in-process, as on Nitro, so they never go to the host named
   * by the client's `Host` header.
   */
  function serverFetch(origin: string): typeof $fetch {
    return $fetch.create(
      { baseURL: origin },
      {
        fetch: async (input, init) => {
          const request = new Request(input, init);
          if (new URL(request.url).origin !== origin) {
            return fetch(request);
          }
          return (
            (await handle(request)) ??
            (await options.fetch?.(request)) ??
            new Response(null, { status: 404 })
          );
        },
      },
    );
  }

  return handle;
}

/** The origin `BASE_URL` holds, so absolute URLs built from it stay in-process. */
function baseUrl(context: AnalogRequestContext): string {
  return getBaseUrl(context.req as ServerContext['req']);
}

function serverManifest(): AnalogServerManifest {
  if (!ANALOG_SERVER_MANIFEST.render) {
    throw new Error(
      '[@analogjs/router] createAnalogRequestHandler() needs the server build from `analog({ server })`, which fills in the server manifest.',
    );
  }
  return ANALOG_SERVER_MANIFEST as AnalogServerManifest;
}

async function callPageEndpoint(
  match: PageRoute & { params?: Record<string, string> },
  request: Request,
  url: URL,
  context: AnalogRequestContext,
  fetch: typeof $fetch,
): Promise<Response> {
  const event = pageEndpointEvent(request, url, context);
  event.context.params = match.params ?? {};

  const endpoint = await match.importEndpoint();
  const handler = request.method === 'GET' ? endpoint.load : endpoint.action;
  const result = await handler?.({
    params: event.context.params,
    req: context.req,
    res: context.res,
    fetch,
    event,
  });
  return result instanceof Response
    ? result
    : Response.json(result ?? {}, { status: context.res.statusCode });
}

type H3CreateEvent = (req: IncomingMessage, res: ServerResponse) => h3.H3Event;

/**
 * Page endpoints receive an h3 event, backed by the `Request` so it is the
 * one body source: h3 v1 reads `event.web.request`, h3 v2 wraps the request.
 */
function pageEndpointEvent(
  request: Request,
  url: URL,
  context: AnalogRequestContext,
): h3.H3Event {
  // Look up v1's `createEvent` dynamically so static ESM bundlers like Rolldown
  // do not emit [IMPORT_IS_UNDEFINED] when bundling against h3 v2.
  if ('createEvent' in h3) {
    const createEvent = Reflect.get(h3, 'createEvent') as
      | H3CreateEvent
      | undefined;
    if (typeof createEvent === 'function') {
      const event = createEvent(context.req, context.res);
      event.web = { request, url };
      return event;
    }
  }
  const { H3Event } = h3 as unknown as {
    H3Event: new (request: Request) => h3.H3Event;
  };
  return new H3Event(request);
}

async function renderPage(
  manifest: AnalogServerManifest,
  request: Request,
  url: URL,
  context: AnalogRequestContext,
  fetch: typeof $fetch,
): Promise<Response> {
  // Before any await, so a disconnect during setup isn't missed.
  const signal = renderSignal(request, context.res);
  const path = `${url.pathname}${url.search}`;
  const req = context.req as ServerContext['req'];
  req.originalUrl ??= path;
  const render = await manifest.render();
  const html = await render(path, await manifest.template(path), {
    req,
    res: context.res,
    fetch,
    signal,
    renderErrorsAsHtml: true,
  });
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8' });
  // The status carries anything the app set through RESPONSE before the
  // response started.
  const status = context.res.statusCode;
  if ([204, 205, 304].includes(status)) {
    if (typeof html !== 'string') {
      await html.cancel();
    }
    return new Response(null, { status, headers });
  }
  // As on Nitro, so intermediaries don't cache or buffer partial HTML.
  if (typeof html !== 'string' && !(BUFFERED_STREAM in html)) {
    headers.set('content-encoding', 'identity');
    headers.set('cache-control', 'no-store, no-transform');
  }
  return new Response(html, { status, headers });
}

/**
 * Aborted when the client disconnects: fetch-native hosts abort the
 * `Request`, Node hosts close `res` before the response finishes.
 */
function renderSignal(request: Request, res: ServerResponse): AbortSignal {
  const closed = new AbortController();
  const abortIfUnfinished = () => {
    if (!res.writableEnded) {
      closed.abort();
    }
  };
  // In dev the host app is created first, so the client may already be gone.
  if (res.closed) {
    abortIfUnfinished();
  } else {
    res.once('close', abortIfUnfinished);
  }
  return AbortSignal.any([request.signal, closed.signal]);
}
