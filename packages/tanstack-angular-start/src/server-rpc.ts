import { createServerRpc as coreCreateServerRpc } from '@tanstack/start-server-core/createServerRpc';
import type { ServerFnMeta } from '@tanstack/start-client-core';
import { runInStartInjectionContext } from '@analogjs/tanstack-angular-start-server';

export const createServerRpc = <TFn extends (...args: Array<any>) => any>(
  serverFnMeta: ServerFnMeta,
  splitImportFn: TFn,
) => {
  return coreCreateServerRpc(serverFnMeta, (...args: Parameters<TFn>) =>
    runInStartInjectionContext(() => splitImportFn(...args)),
  );
};
