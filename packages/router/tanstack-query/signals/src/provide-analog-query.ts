import {
  inject,
  makeEnvironmentProviders,
  type EnvironmentProviders,
} from '@angular/core';
import { QueryClient, hydrate } from '@tanstack/angular-query';
import type { DehydratedState } from '@tanstack/angular-query';

import type { RouteMatch } from '../../../signals/src/models';
import {
  ROUTER_HOOKS,
  type NavCtx,
  type RouterHook,
} from '../../../signals/src/tokens';
import { ANALOG_QUERIES_KEY } from '../../src/constants';

export function provideAnalogQuery(): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: ROUTER_HOOKS,
      multi: true,
      useFactory: (): RouterHook => {
        const client = inject(QueryClient);
        return {
          o: 4,
          afterMatch(ctx: NavCtx): void {
            if (ctx.root) {
              mergeRouteMatch(ctx.root, client);
            }
          },
        };
      },
    },
  ]);
}

function mergeRouteMatch(match: RouteMatch, client: QueryClient): void {
  const load = match.data?.['load'];
  if (load && typeof load === 'object' && ANALOG_QUERIES_KEY in load) {
    const dehydrated = (load as Record<string, unknown>)[ANALOG_QUERIES_KEY] as
      | DehydratedState
      | undefined;
    if (dehydrated) {
      hydrate(client, dehydrated);
    }
  }
  for (const child of match.children) {
    mergeRouteMatch(child, client);
  }
}
