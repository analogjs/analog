import { injectRouter, isRedirect } from 'tanstack-angular-router-experimental';

export function injectServerFn<T extends (...args: Array<any>) => Promise<any>>(
  serverFn: T,
): (...args: Parameters<T>) => ReturnType<T> {
  const router = injectRouter();

  return (async (...args: Array<any>) => {
    try {
      const res = await serverFn(...args);
      if (isRedirect(res)) {
        throw res;
      }
      return res;
    } catch (err) {
      if (isRedirect(err)) {
        err.options._fromLocation = router.stores.location.get();
        return router.navigate(router.resolveRedirect(err).options as any);
      }
      throw err;
    }
  }) as (...args: Parameters<T>) => ReturnType<T>;
}
