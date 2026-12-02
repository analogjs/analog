import { batch, createStore } from '@tanstack/angular-store';
import {
  createNonReactiveMutableStore,
  createNonReactiveReadonlyStore,
} from '@tanstack/router-core';
import type { Readable, Store } from '@tanstack/angular-store';
import type {
  GetStoreConfig,
  RouterWritableStore,
} from '@tanstack/router-core';

declare module '@tanstack/router-core' {
  export interface RouterReadableStore<TValue> extends Readable<TValue> {}
}

// `@tanstack/store` exposes `get()`/`setState()`, while router-core's
// `RouterWritableStore` contract is `get()`/`set()`. Bridge the reactive store
// so router-core can drive it while keeping the underlying reactivity intact.
function createReactiveMutableStore<TValue>(
  initialValue: TValue,
): RouterWritableStore<TValue> {
  const store = createStore(initialValue) as Store<TValue> &
    RouterWritableStore<TValue>;
  store.set = (nextOrUpdater: TValue | ((prev: TValue) => TValue)) =>
    store.setState(
      typeof nextOrUpdater === 'function'
        ? (nextOrUpdater as (prev: TValue) => TValue)
        : () => nextOrUpdater,
    );
  return store;
}

export const getStoreFactory: GetStoreConfig = (opts) => {
  if (opts.isServer) {
    return {
      createMutableStore: createNonReactiveMutableStore,
      createReadonlyStore: createNonReactiveReadonlyStore,
      batch: (fn) => fn(),
    };
  }
  return {
    createMutableStore: createReactiveMutableStore,
    createReadonlyStore: <TValue>(read: () => TValue) => createStore(read),
    batch: batch,
  };
};
