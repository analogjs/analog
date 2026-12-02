import type { EnvironmentProviders, Provider } from '@angular/core';

export type AngularStartProvider = Provider | EnvironmentProviders;

declare module '@tanstack/start-client-core' {
  export interface StartInstanceOptions<
    in out TSerializationAdapters,
    in out TDefaultSsr,
    in out TRequestMiddlewares,
    in out TFunctionMiddlewares,
  > {
    /**
     * Angular providers registered across client hydration, SSR rendering,
     * and server function DI contexts.
     */
    providers?: Array<AngularStartProvider>;
    /**
     * Additional Angular providers registered only during client bootstrap.
     */
    clientProviders?: Array<AngularStartProvider>;
    /**
     * Additional Angular providers registered only on the server (SSR
     * rendering and server function DI contexts).
     */
    serverProviders?: Array<AngularStartProvider>;
  }
}

export { injectServerFn } from './inject-server-fn';
export * from '@tanstack/start-client-core';
export {
  createMiddleware,
  createServerFn,
  createStart,
} from './create-server-fn';
export {
  createClientOnlyFn,
  createCsrfMiddleware,
  createIsomorphicFn,
  createServerOnlyFn,
} from '@tanstack/start-client-core';
