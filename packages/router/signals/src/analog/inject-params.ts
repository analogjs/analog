import { computed, inject, Signal } from '@angular/core';

import type {
  AnalogRoutePath,
  RouteParamsOutput,
} from '../../../src/lib/route-table';
import { ActivatedRoute } from '../models';
import type { Params } from '../url';

export function injectParams<P extends AnalogRoutePath>(
  path: P,
): Signal<RouteParamsOutput<P>>;
export function injectParams(): Signal<Params>;
export function injectParams(param: string): Signal<string | null>;
export function injectParams(
  paramOrPath?: string,
): Signal<Params> | Signal<string | null> {
  const route = inject(ActivatedRoute);
  if (paramOrPath === undefined || paramOrPath.startsWith('/')) {
    return route.params;
  }
  return computed(() => {
    const value = route.params()[paramOrPath];
    return value == null ? null : String(value);
  });
}
