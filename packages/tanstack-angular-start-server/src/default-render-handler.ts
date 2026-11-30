import { defineHandlerCallback } from '@tanstack/router-core/ssr/server';
import { renderRouterToString } from './render-router-to-string';
import { StartServer } from './start-server';

export const defaultRenderHandler = defineHandlerCallback(
  ({ router, responseHeaders }) =>
    renderRouterToString({
      router,
      responseHeaders,
      App: StartServer,
    }),
);
