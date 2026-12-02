import {
  TSS_SERVER_FUNCTION,
  createMiddleware as coreCreateMiddleware,
  createServerFn as coreCreateServerFn,
  createStart as coreCreateStart,
} from '@tanstack/start-client-core';

const RUN_IN_INJECTION_CONTEXT_SYMBOL = Symbol.for(
  '@analogjs/tanstack-angular-start/runInInjectionContext',
);

type InjectionContextRunner = <T>(fn: () => T | Promise<T>) => Promise<T>;

function runInRegisteredServerInjectionContext<T>(fn: () => T): T {
  const runner = (
    globalThis as Record<symbol, InjectionContextRunner | undefined>
  )[RUN_IN_INJECTION_CONTEXT_SYMBOL];
  return runner ? (runner(fn) as unknown as T) : fn();
}

function wrapCallbackInInjectionContext<
  TFn extends (...args: Array<any>) => any,
>(fn: TFn): TFn {
  return ((...args: Parameters<TFn>) =>
    runInRegisteredServerInjectionContext(() => fn(...args))) as TFn;
}

function wrapServerFnBuilder<T extends object>(builder: T): T {
  return new Proxy(builder, {
    apply(target, thisArg, argArray) {
      const next = Reflect.apply(
        target as unknown as (...args: Array<unknown>) => unknown,
        thisArg,
        argArray,
      );
      return next && (typeof next === 'object' || typeof next === 'function')
        ? wrapServerFnBuilder(next as object)
        : next;
    },
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value !== 'function') {
        return value;
      }
      if (prop === 'middleware' || prop === 'validator') {
        return (...args: Array<unknown>) => {
          const next = value.apply(target, args);
          return next &&
            (typeof next === 'object' || typeof next === 'function')
            ? wrapServerFnBuilder(next as object)
            : next;
        };
      }
      if (prop === 'handler') {
        return (...args: Array<unknown>) => {
          if (args.length >= 2 && typeof args[1] === 'function') {
            args[1] = wrapCallbackInInjectionContext(
              args[1] as (...a: Array<unknown>) => unknown,
            );
          } else if (
            args.length === 1 &&
            typeof args[0] === 'function' &&
            !(TSS_SERVER_FUNCTION in args[0]) &&
            !('serverFnMeta' in args[0]) &&
            !('url' in args[0])
          ) {
            args[0] = wrapCallbackInInjectionContext(
              args[0] as (...a: Array<unknown>) => unknown,
            );
          }
          return value.apply(target, args);
        };
      }
      return value.bind(target);
    },
  });
}

function wrapMiddlewareBuilder<T extends object>(builder: T): T {
  return new Proxy(builder, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value !== 'function') {
        return value;
      }
      if (
        prop === 'middleware' ||
        prop === 'validator' ||
        prop === 'client' ||
        prop === 'server'
      ) {
        return (...args: Array<unknown>) => {
          if (prop === 'server' && typeof args[0] === 'function') {
            args[0] = wrapCallbackInInjectionContext(
              args[0] as (...a: Array<unknown>) => unknown,
            );
          }
          const next = value.apply(target, args);
          return next && typeof next === 'object'
            ? wrapMiddlewareBuilder(next as object)
            : next;
        };
      }
      return value.bind(target);
    },
  });
}

export const createServerFn: typeof coreCreateServerFn = ((
  ...args: Parameters<typeof coreCreateServerFn>
) =>
  wrapServerFnBuilder(
    coreCreateServerFn(...args) as object,
  )) as typeof coreCreateServerFn;

export const createMiddleware: typeof coreCreateMiddleware = ((
  ...args: Parameters<typeof coreCreateMiddleware>
) =>
  wrapMiddlewareBuilder(
    coreCreateMiddleware(...args) as object,
  )) as typeof coreCreateMiddleware;

export const createStart: typeof coreCreateStart = ((
  ...args: Parameters<typeof coreCreateStart>
) => {
  const instance = coreCreateStart(...args);
  return {
    ...instance,
    createMiddleware,
  };
}) as typeof coreCreateStart;
