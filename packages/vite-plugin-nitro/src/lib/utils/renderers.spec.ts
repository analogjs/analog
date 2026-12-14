import { createError } from 'h3';
import { describe, expect, it, vi } from 'vitest';

import {
  createClientRenderer,
  createSsrRenderer,
  createSsrStreamRenderer,
} from './renderers';

function evaluateSsrRenderer(apiPrefix?: string) {
  const renderer = vi.fn(async (url: string) => `<html>${url}</html>`);
  const handler = new Function(
    'createError',
    'eventHandler',
    'getResponseHeader',
    'renderer',
    'template',
    createSsrRenderer(apiPrefix)
      .replace(/import[^;]+;/g, '')
      .replace('export default', 'return'),
  )(
    createError,
    (fn: unknown) => fn,
    () => undefined,
    renderer,
    '<app-root></app-root>',
  );
  return { handler, renderer };
}

function evaluateClientRenderer(apiPrefix?: string) {
  return new Function(
    'createError',
    'eventHandler',
    'template',
    createClientRenderer(apiPrefix)
      .replace(/import[^;]+;/g, '')
      .replace('export default', 'return'),
  )(createError, (fn: unknown) => fn, '<app-root></app-root>');
}

function evaluateStreamRenderer(apiPrefix?: string) {
  const renderer = vi.fn(async () => new ReadableStream());
  const handler = new Function(
    'createError',
    'eventHandler',
    'getResponseHeader',
    'setResponseHeader',
    'renderer',
    'template',
    createSsrStreamRenderer(false, apiPrefix)
      .replace(/import[^;]+;/g, '')
      .replace('export default', 'return'),
  )(
    createError,
    (fn: unknown) => fn,
    () => undefined,
    () => undefined,
    renderer,
    '<app-root></app-root>',
  );
  return { handler, renderer };
}

describe('Nitro v2 renderers API prefix 404 guard', () => {
  it.each([
    '/api',
    '/api/',
    '/api/github-info',
    '/api/github-info?tab=stars',
    '/%61pi/missing',
    '/api/_analog/pages/missing',
    '/_analog/fn/abc123',
    '/%5Fanalog/fn/missing',
  ])('returns 404 instead of rendering SSR for unmatched %s', async (url) => {
    const { handler, renderer } = evaluateSsrRenderer();

    await expect(
      handler({ path: url, node: { req: { url }, res: {} } }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(renderer).not.toHaveBeenCalled();
  });

  it('prefers Nitro router-normalized event.path over raw req.url', async () => {
    const { handler, renderer } = evaluateSsrRenderer();

    await expect(
      handler({
        path: '/api/missing',
        node: { req: { url: '/%61pi/missing' }, res: {} },
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(renderer).not.toHaveBeenCalled();
  });

  it('renders pages whose path merely shares a prefix string with apiPrefix', async () => {
    const { handler, renderer } = evaluateSsrRenderer();

    await expect(
      handler({ node: { req: { url: '/api-docs' }, res: {} } }),
    ).resolves.toBe('<html>/api-docs</html>');
    expect(renderer).toHaveBeenCalledOnce();
  });

  it('honors a custom apiPrefix across SSR, streaming, and client renderers', async () => {
    const ssr = evaluateSsrRenderer('services');
    const stream = evaluateStreamRenderer('services');
    const client = evaluateClientRenderer('services');

    await expect(
      ssr.handler({ node: { req: { url: '/services/missing' }, res: {} } }),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      stream.handler({ node: { req: { url: '/services/missing' }, res: {} } }),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      client({ node: { req: { url: '/services/missing' }, res: {} } }),
    ).rejects.toMatchObject({ statusCode: 404 });

    expect(ssr.renderer).not.toHaveBeenCalled();
    expect(stream.renderer).not.toHaveBeenCalled();

    // Default /api is treated as a normal page route when apiPrefix is customized.
    await expect(
      ssr.handler({ node: { req: { url: '/api/docs' }, res: {} } }),
    ).resolves.toBe('<html>/api/docs</html>');
    await expect(
      client({ node: { req: { url: '/services-info' }, res: {} } }),
    ).resolves.toBe('<app-root></app-root>');
  });
});
