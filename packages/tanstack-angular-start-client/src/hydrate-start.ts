import { hydrateStart as coreHydrateStart } from '@tanstack/start-client-core/client';
import type { AnyRouter } from '@tanstack/router-core';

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
