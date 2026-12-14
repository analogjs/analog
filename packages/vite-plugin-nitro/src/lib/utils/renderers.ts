const SERVER_FN_PREFIX = '/_analog/fn';

function trimSlashes(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === '/') start++;
  while (end > start && value[end - 1] === '/') end--;
  return value.slice(start, end);
}

function normalizeApiPrefix(apiPrefix = '/api'): string {
  const trimmed = trimSlashes(apiPrefix);
  return trimmed ? `/${trimmed}` : '/api';
}

function unmatchedServerRouteHelper(apiPrefix = '/api'): string {
  const normalized = normalizeApiPrefix(apiPrefix);
  return `function isUnmatchedServerRoute(url) {
  if (!url) return false;
  let pathname = url.split(/[?#]/, 1)[0];
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    // keep raw pathname when percent-encoding is malformed
  }
  return (
    pathname === ${JSON.stringify(normalized)} ||
    pathname.startsWith(${JSON.stringify(`${normalized}/`)}) ||
    pathname === ${JSON.stringify(SERVER_FN_PREFIX)} ||
    pathname.startsWith(${JSON.stringify(`${SERVER_FN_PREFIX}/`)})
  );
}`;
}

export function createSsrRenderer(apiPrefix = '/api'): string {
  return `
import { createError, eventHandler, getResponseHeader } from 'h3';
// @ts-ignore
import renderer from '#analog/ssr';
// @ts-ignore
import template from '#analog/index';

${unmatchedServerRouteHelper(apiPrefix)}

export default eventHandler(async (event) => {
  if (isUnmatchedServerRoute(event.path ?? event.node?.req?.url)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  }

  const noSSR = getResponseHeader(event, 'x-analog-no-ssr');

  if (noSSR === 'true') {
    return template;
  }

  const html = await renderer(event.node.req.url, template, {
    req: event.node.req,
    res: event.node.res,
  });

  return html;
});`;
}

export const ssrRenderer: string = createSsrRenderer();

export function createSsrStreamRenderer(
  prerender = false,
  apiPrefix = '/api',
): string {
  return `
import { createError, eventHandler, getResponseHeader, setResponseHeader } from 'h3';
// @ts-ignore
import renderer from '#analog/ssr';
// @ts-ignore
import template from '#analog/index';

${unmatchedServerRouteHelper(apiPrefix)}

export default eventHandler(async (event) => {
  if (isUnmatchedServerRoute(event.path ?? event.node?.req?.url)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  }

  const noSSR = getResponseHeader(event, 'x-analog-no-ssr');

  if (noSSR === 'true') {
    return template;
  }

  const noStreaming = ${prerender} || getResponseHeader(event, 'x-analog-no-streaming') === 'true';
  const abort = new AbortController();
  const response = event.node.res;
  const cleanup = () => {
    response.removeListener('close', disconnected);
    response.removeListener('finish', cleanup);
  };
  const disconnected = () => {
    cleanup();
    if (!response.writableEnded) abort.abort();
  };
  response.once('close', disconnected);
  response.once('finish', cleanup);

  let stream;
  try {
    stream = await renderer(event.node.req.url, template, {
      req: event.node.req,
      res: response,
      streaming: !noStreaming,
      signal: abort.signal,
      renderErrorsAsHtml: true,
    });
  } catch (error) {
    cleanup();
    throw error;
  }

  setResponseHeader(event, 'content-type', 'text/html;charset=utf-8');

  // A \`streaming: false\` route rule sets this header; renderStream then emits
  // the buffered render() output as a single chunk. Collect it into a string so
  // the response is a normal buffered document (content-length), not chunked.
  if (noStreaming) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let html = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
    }
    html += decoder.decode();
    return html;
  }

  setResponseHeader(event, 'content-encoding', 'identity');
  setResponseHeader(event, 'cache-control', 'no-store, no-transform');
  return stream;
});`;
}

export const ssrStreamRenderer: string = createSsrStreamRenderer();

export function createClientRenderer(apiPrefix = '/api'): string {
  return `
import { createError, eventHandler } from 'h3';

// @ts-ignore
import template from '#analog/index';

${unmatchedServerRouteHelper(apiPrefix)}

export default eventHandler(async (event) => {
  if (isUnmatchedServerRoute(event.path ?? event.node?.req?.url)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  }

  return template;
});
`;
}

export const clientRenderer: string = createClientRenderer();
