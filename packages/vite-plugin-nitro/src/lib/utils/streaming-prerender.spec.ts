import { EventEmitter } from 'node:events';
import { createError } from 'h3';
import { describe, expect, it, vi } from 'vitest';
import { createSsrStreamRenderer, ssrStreamRenderer } from './renderers';

const state = vi.hoisted(() => ({
  init: undefined as
    | ((renderer: { options: { virtual: Record<string, string> } }) => void)
    | undefined,
  virtual: {} as Record<string, string>,
  close: vi.fn(),
}));

vi.mock('nitropack', () => ({
  createNitro: async () => ({
    hooks: {
      hook(name: string, callback: typeof state.init) {
        expect(name).toBe('prerender:init');
        state.init = callback;
      },
    },
    close: state.close,
  }),
  prepare: vi.fn(),
  copyPublicAssets: vi.fn(),
  prerender: async () => {
    const renderer = { options: { virtual: state.virtual } };
    state.init?.(renderer);
    state.virtual = renderer.options.virtual;
  },
}));

import { buildServer } from '../build-server';

describe('streaming prerender policy', () => {
  it('forces buffered static HTML without changing the request-time renderer', async () => {
    const virtual = {
      '#ANALOG_SSR_RENDERER': ssrStreamRenderer,
      '#custom': 'export default 1;',
    };
    state.virtual = virtual;
    await buildServer(
      { ssr: true, static: true, experimental: { streaming: true } },
      { virtual, prerender: { routes: ['/'] } },
    );
    expect(state.virtual['#ANALOG_SSR_RENDERER']).toBe(
      createSsrStreamRenderer(true),
    );
    expect(state.virtual['#custom']).toBe(virtual['#custom']);
    expect(virtual['#ANALOG_SSR_RENDERER']).toBe(ssrStreamRenderer);
    expect(state.close).toHaveBeenCalledOnce();
  });

  it('guards custom apiPrefix with 404 and buffers page HTML in the prerender stream renderer', async () => {
    const virtual = {
      '#ANALOG_SSR_RENDERER': createSsrStreamRenderer(false, '/services'),
    };
    state.virtual = virtual;
    await buildServer(
      {
        ssr: true,
        static: true,
        apiPrefix: 'services',
        experimental: { streaming: true },
      },
      { virtual, prerender: { routes: ['/'] } },
    );

    const render = vi.fn(
      async () =>
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('<html>page</html>'));
            controller.close();
          },
        }),
    );
    const handler = new Function(
      'createError',
      'eventHandler',
      'getResponseHeader',
      'setResponseHeader',
      'renderer',
      'template',
      state.virtual['#ANALOG_SSR_RENDERER']
        .replace(/import[^;]+;/g, '')
        .replace('export default', 'return'),
    )(
      createError,
      (fn: unknown) => fn,
      () => undefined,
      () => undefined,
      render,
      '<app-root></app-root>',
    );

    await expect(
      handler({
        path: '/services/missing',
        node: { req: { url: '/services/missing' }, res: new EventEmitter() },
      }),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(render).not.toHaveBeenCalled();

    const html = await handler({
      path: '/dashboard',
      node: { req: { url: '/dashboard' }, res: new EventEmitter() },
    });
    expect(html).toBe('<html>page</html>');
    expect(render.mock.calls[0][2]).toMatchObject({ streaming: false });
  });
});
