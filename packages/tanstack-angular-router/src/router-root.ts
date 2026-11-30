import {
  Directive,
  EnvironmentInjector,
  effect,
  inject,
  input,
} from '@angular/core';
import { Matches } from './matches';
import { injectRouter } from './router';

import type { Provider } from '@angular/core';
import type { AnyRoute, AnyRouter, RouterOptions } from '@tanstack/router-core';
import type { RegisteredRouter } from './register';
import type { NgRouter } from './router';

export type RouterRootOptions<
  TRouter extends AnyRouter = RegisteredRouter,
  TDehydrated extends Record<string, any> = Record<string, any>,
> = Omit<
  RouterOptions<
    TRouter['routeTree'],
    NonNullable<TRouter['options']['trailingSlash']>,
    false,
    TRouter['history'],
    TDehydrated
  >,
  'context'
> & {
  router: TRouter;
  context?: Partial<
    RouterOptions<
      TRouter['routeTree'],
      NonNullable<TRouter['options']['trailingSlash']>,
      false,
      TRouter['history'],
      TDehydrated
    >['context']
  >;
};

@Directive({
  selector: 'router-root,RouterRoot',
  hostDirectives: [Matches],
})
export class RouterRoot<
  TRouter extends AnyRouter = RegisteredRouter,
  TDehydrated extends Record<string, any> = Record<string, any>,
> {
  router = input<RouterRootOptions<TRouter, TDehydrated>['router']>(
    injectRouter() as unknown as TRouter,
  );
  options = input<Omit<RouterRootOptions<TRouter, TDehydrated>, 'router'>>({});

  constructor() {
    const environmentInjector = inject(EnvironmentInjector);
    const applyRouterOptions = (
      router: TRouter,
      options: Omit<RouterRootOptions<TRouter, TDehydrated>, 'router'>,
    ) => {
      router.update({
        ...router.options,
        ...options,
        context: {
          ...router.options.context,
          ...options.context,
          getRouteInjector(routeId: string, providers: Array<Provider> = []) {
            return (
              router as unknown as NgRouter<AnyRoute>
            ).getRouteEnvInjector(
              routeId,
              environmentInjector,
              providers,
              router,
            );
          },
        },
      });
    };

    applyRouterOptions(this.router(), this.options());
    effect(() => {
      applyRouterOptions(this.router(), this.options());
    });
  }
}
