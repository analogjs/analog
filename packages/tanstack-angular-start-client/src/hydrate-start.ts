import type { EnvironmentProviders, Provider } from '@angular/core';
import { hydrateStart as coreHydrateStart } from '@tanstack/start-client-core/client';
import type { AnyRouter } from '@tanstack/router-core';

type AngularStartClientOptions = {
  providers?: Array<Provider | EnvironmentProviders>;
  clientProviders?: Array<Provider | EnvironmentProviders>;
};

export function getClientStartProviders(): Array<
  Provider | EnvironmentProviders
> {
  const startOptions = (
    globalThis as { __TSS_START_OPTIONS__?: AngularStartClientOptions }
  ).__TSS_START_OPTIONS__;
  if (!startOptions) {
    return [];
  }
  return [
    ...(startOptions.providers ?? []),
    ...(startOptions.clientProviders ?? []),
  ];
}

export async function hydrateStart(): Promise<AnyRouter> {
  try {
    return await coreHydrateStart();
  } catch (error) {
    if (typeof window !== 'undefined') {
      window.$_TSR?.h?.();
    }
    throw error;
  }
}
