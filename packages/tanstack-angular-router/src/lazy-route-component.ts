import type { RouteComponent } from './route';

export type AsyncRouteComponent<TComponent extends object = object> = {
  (): RouteComponent<TComponent>;
  preload?: () => Promise<RouteComponent<TComponent>>;
};

export function lazyRouteComponent<
  T extends Record<string, any>,
  TKey extends keyof T = 'default',
>(importer: () => Promise<T>, exportName?: TKey): AsyncRouteComponent {
  let loadPromise: Promise<RouteComponent> | undefined;
  let resolvedComponent: RouteComponent | undefined;

  const load = (): Promise<RouteComponent> => {
    if (!loadPromise) {
      loadPromise = importer()
        .then((mod) => {
          const exported = mod[exportName ?? ('default' as TKey)];
          resolvedComponent =
            typeof exported === 'function' && !('ɵcmp' in exported)
              ? exported()
              : exported;
          return resolvedComponent as RouteComponent;
        })
        .catch((err) => {
          loadPromise = undefined;
          throw err;
        });
    }
    return loadPromise;
  };

  const lazyComponent = (() =>
    resolvedComponent as RouteComponent) as AsyncRouteComponent;
  lazyComponent.preload = load;
  return lazyComponent;
}
