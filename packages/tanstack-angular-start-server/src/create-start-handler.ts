import type { EnvironmentProviders, Provider } from '@angular/core';
import {
  createStartHandler as coreCreateStartHandler,
  type RequestHandler,
} from '@tanstack/start-server-core';
import type { AnyRouter, Register } from '@tanstack/router-core';
import type { HandlerCallback } from '@tanstack/router-core/ssr/server';
import {
  runWithAngularServerContext,
  setStartEntryServerProviders,
} from './di-context';

type AngularStartEntryOptions = {
  providers?: Array<Provider | EnvironmentProviders>;
  serverProviders?: Array<Provider | EnvironmentProviders>;
};

type AngularStartEntryModule = {
  startInstance?: {
    getOptions: () =>
      | Promise<AngularStartEntryOptions>
      | AngularStartEntryOptions;
  };
};

let startEntryProvidersPromise: Promise<void> | null = null;

async function ensureStartEntryProvidersLoaded(): Promise<void> {
  if (!startEntryProvidersPromise) {
    startEntryProvidersPromise = (async () => {
      try {
        const startEntry = (await import(
          // @ts-expect-error Resolved by TanStack Start Vite plugin to src/start.ts or default-entry/start.js
          '#tanstack-start-entry'
        )) as AngularStartEntryModule;
        const startOptions = await startEntry.startInstance?.getOptions();
        if (!startOptions) return;

        const providers = [
          ...(startOptions.providers ?? []),
          ...(startOptions.serverProviders ?? []),
        ];
        if (providers.length > 0) {
          setStartEntryServerProviders(providers);
        }
      } catch {
        // Running outside a bundled Start runtime (e.g. unit tests without virtual entry)
        // or transient load failure; clear cache so a subsequent request can retry.
        startEntryProvidersPromise = null;
      }
    })();
  }
  await startEntryProvidersPromise;
}

export function createStartHandler(
  cb: HandlerCallback<AnyRouter>,
): RequestHandler<Register> {
  const coreHandler = coreCreateStartHandler(cb);
  return async (request, requestOpts) => {
    await ensureStartEntryProvidersLoaded();
    return runWithAngularServerContext(request, () =>
      coreHandler(request, requestOpts),
    );
  };
}
