import { AsyncLocalStorage } from 'node:async_hooks';
import {
  EnvironmentInjector,
  InjectionToken,
  createEnvironmentInjector,
  getPlatform,
  runInInjectionContext,
  type ApplicationRef,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import {
  platformServer,
  provideServerRendering,
} from '@angular/platform-server';

export const START_REQUEST = new InjectionToken<Request>('START_REQUEST');

const RUN_IN_INJECTION_CONTEXT_SYMBOL = Symbol.for(
  '@analogjs/tanstack-angular-start/runInInjectionContext',
);

const serverInjectorStorage = new AsyncLocalStorage<EnvironmentInjector>();

let configuredProviders: Array<Provider | EnvironmentProviders> = [];
let startEntryProviders: Array<Provider | EnvironmentProviders> = [];
let rootServerAppPromise: Promise<ApplicationRef> | null = null;

export function configureAngularServerProviders(
  providers: Array<Provider | EnvironmentProviders>,
): void {
  configuredProviders = [...providers];
  rootServerAppPromise = null;
}

export function setStartEntryServerProviders(
  providers: Array<Provider | EnvironmentProviders>,
): void {
  startEntryProviders = [...providers];
  rootServerAppPromise = null;
}

export function getConfiguredAngularServerProviders(): Array<
  Provider | EnvironmentProviders
> {
  return [...startEntryProviders, ...configuredProviders];
}

async function getRootServerInjector(): Promise<EnvironmentInjector> {
  if (!rootServerAppPromise) {
    const platformRef = getPlatform() ?? platformServer();
    rootServerAppPromise = createApplication(
      {
        providers: [
          provideServerRendering(),
          ...getConfiguredAngularServerProviders(),
        ],
      },
      { platformRef },
    ).catch((error) => {
      rootServerAppPromise = null;
      throw error;
    });
  }
  const appRef = await rootServerAppPromise;
  return appRef.injector;
}

export function getServerEnvironmentInjector():
  | EnvironmentInjector
  | undefined {
  return serverInjectorStorage.getStore();
}

export async function runWithAngularServerContext<T>(
  request: Request | undefined,
  fn: () => T | Promise<T>,
  extraProviders: Array<Provider | EnvironmentProviders> = [],
): Promise<T> {
  const parentInjector = await getRootServerInjector();
  const providers: Array<Provider | EnvironmentProviders> = [
    ...getConfiguredAngularServerProviders(),
    ...(request ? [{ provide: START_REQUEST, useValue: request }] : []),
    ...extraProviders,
  ];
  const requestInjector = createEnvironmentInjector(
    providers,
    parentInjector,
    'tanstack-start-request',
  );

  try {
    return await serverInjectorStorage.run(requestInjector, () =>
      runInInjectionContext(requestInjector, fn),
    );
  } finally {
    requestInjector.destroy();
  }
}

export function runInStartInjectionContext<T>(
  fn: () => T | Promise<T>,
): T | Promise<T> {
  const existing = serverInjectorStorage.getStore();
  if (existing) {
    return runInInjectionContext(existing, fn);
  }

  return getRootServerInjector().then((rootInjector) =>
    serverInjectorStorage.run(rootInjector, () =>
      runInInjectionContext(rootInjector, fn),
    ),
  );
}

(globalThis as Record<symbol, unknown>)[RUN_IN_INJECTION_CONTEXT_SYMBOL] =
  runInStartInjectionContext;
