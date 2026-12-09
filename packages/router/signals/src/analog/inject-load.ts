import { computed, inject, Injector, Signal } from '@angular/core';

import type {
  AnalogRouteWithLoad,
  RouteLoadOutput,
} from '../../../src/lib/route-table';
import { ActivatedRoute } from '../models';
import type { LoadResult } from './models';

export type LoadDataResult<T> = Exclude<LoadResult<T>, Response>;

function isResponse(value: unknown): value is Response {
  return typeof value === 'object' && value instanceof Response;
}

function readLoadSignal(
  pathOrOptions?: string | { injector?: Injector },
  options?: { injector?: Injector },
): Signal<unknown> {
  const injector =
    (typeof pathOrOptions === 'string' ? options : pathOrOptions)?.injector ??
    inject(Injector);
  const route = injector.get(ActivatedRoute);
  return computed(() => route.data()['load']);
}

export function injectLoad<P extends AnalogRouteWithLoad>(
  path: P,
  options?: { injector?: Injector },
): Signal<RouteLoadOutput<P>>;
export function injectLoad<T>(options?: {
  injector?: Injector;
}): Signal<LoadResult<T>>;
export function injectLoad(
  pathOrOptions?: string | { injector?: Injector },
  options?: { injector?: Injector },
): Signal<unknown> {
  return readLoadSignal(pathOrOptions, options);
}

export function injectLoadData<P extends AnalogRouteWithLoad>(
  path: P,
  options?: { injector?: Injector },
): Signal<Exclude<RouteLoadOutput<P>, Response>>;
export function injectLoadData<T>(options?: {
  injector?: Injector;
}): Signal<LoadDataResult<T>>;
export function injectLoadData(
  pathOrOptions?: string | { injector?: Injector },
  options?: { injector?: Injector },
): Signal<unknown> {
  const load = readLoadSignal(pathOrOptions, options);
  return computed(() => {
    const result = load();
    if (isResponse(result)) {
      throw new Error('Expected page load data but received a response.');
    }
    return result;
  });
}
