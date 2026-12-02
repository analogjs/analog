import '@angular/compiler';
import { InjectionToken, inject } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { runWithStartContext } from '@tanstack/start-storage-context';
import {
  START_REQUEST,
  runWithAngularServerContext,
} from '@analogjs/tanstack-angular-start-server';
import {
  TSS_SERVER_FUNCTION,
  createMiddleware,
  createServerFn,
  createStart,
} from '../src/index';

const TEST_GREETING_SERVICE = new InjectionToken<{
  greet: (name: string, path: string) => string;
}>('TEST_GREETING_SERVICE', {
  providedIn: 'root',
  factory: () => ({
    greet: (name: string, path: string) => `Hello ${name} from ${path}`,
  }),
});

describe('createServerFn and createMiddleware Angular DI integration', () => {
  it('restores Angular DI injection context in server middleware and handlers after async validators', async () => {
    const requestHeaderMiddleware = createMiddleware({
      type: 'function',
    }).server(async ({ next }) => {
      const request = inject(START_REQUEST);
      await Promise.resolve();
      return next({
        context: {
          headerValue: request.headers.get('x-test-caller') ?? 'missing',
        },
      });
    });

    const greetServerFn = createServerFn({ method: 'POST' })
      .middleware([requestHeaderMiddleware])
      .validator(async (name: string) => {
        await Promise.resolve();
        return name.trim();
      })
      .handler(
        (async (opts: any) => opts) as any,
        async ({ data, context }) => {
          const service = inject(TEST_GREETING_SERVICE);
          const request = inject(START_REQUEST);
          return {
            message: service.greet(data, new URL(request.url).pathname),
            caller: context.headerValue,
          };
        },
      );

    const request = new Request('http://localhost/posts/42', {
      method: 'POST',
      headers: { 'x-test-caller': 'angular-start-test' },
    });

    const response = (await runWithStartContext(
      {
        getRouter: () => {
          throw new Error('Not needed in serverFn unit test');
        },
        startOptions: {},
        contextAfterGlobalMiddlewares: {},
        executedRequestMiddlewares: new Set(),
      },
      () =>
        runWithAngularServerContext(request, () =>
          greetServerFn.__executeServer({
            method: 'POST',
            data: '  Ada  ',
            context: {},
          }),
        ),
    )) as { result: { message: string; caller: string } };

    expect(response.result).toEqual({
      message: 'Hello Ada from /posts/42',
      caller: 'angular-start-test',
    });
  });

  it('preserves url and serverFnMeta on single-argument compiled client RPC stubs', () => {
    const clientRpcStub = Object.assign(async () => ({ ok: true }), {
      url: '/_serverFn/test-rpc-id',
      serverFnMeta: { id: 'test-rpc-id' },
      [TSS_SERVER_FUNCTION]: true,
    });

    const fn = createServerFn({ method: 'GET' }).handler(
      clientRpcStub as never,
    );

    expect(fn.url).toBe('/_serverFn/test-rpc-id');
    expect(
      (fn as unknown as { serverFnMeta?: { id: string } }).serverFnMeta,
    ).toEqual({ id: 'test-rpc-id' });
  });

  it('wraps startInstance.createMiddleware() server callbacks in Angular DI', async () => {
    const startInstance = createStart(() => ({}));
    const mw = startInstance
      .createMiddleware({ type: 'function' })
      .server(async ({ next }) => {
        const request = inject(START_REQUEST);
        return next({
          context: { pathname: new URL(request.url).pathname },
        });
      });

    const fn = createServerFn({ method: 'GET' })
      .middleware([mw])
      .handler(
        (async (opts: any) => opts) as any,
        ({ context }) => context.pathname,
      );

    const response = (await runWithStartContext(
      {
        getRouter: () => {
          throw new Error('Not needed');
        },
        startOptions: {},
        contextAfterGlobalMiddlewares: {},
        executedRequestMiddlewares: new Set(),
      } as never,
      () =>
        runWithAngularServerContext(
          new Request('http://localhost/from-start-instance'),
          () =>
            fn.__executeServer({
              method: 'GET',
              data: undefined,
              context: {},
            }),
        ),
    )) as { result: string };

    expect(response.result).toBe('/from-start-instance');
  });
});
