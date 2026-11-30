import {
  createStartHandler as coreCreateStartHandler,
  type RequestHandler,
} from '@tanstack/start-server-core';
import type { AnyRouter, Register } from '@tanstack/router-core';
import type { HandlerCallback } from '@tanstack/router-core/ssr/server';
import { runWithAngularServerContext } from './di-context';

export function createStartHandler(
  cb: HandlerCallback<AnyRouter>,
): RequestHandler<Register> {
  const coreHandler = coreCreateStartHandler(cb);
  return (request, requestOpts) =>
    runWithAngularServerContext(request, () =>
      coreHandler(request, requestOpts),
    );
}
