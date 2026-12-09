import {
  HashLocationStrategy,
  LOCATION_INITIALIZED,
  LocationStrategy,
} from '@angular/common';
import {
  APP_BOOTSTRAP_LISTENER,
  ApplicationRef,
  ComponentRef,
  DestroyRef,
  ENVIRONMENT_INITIALIZER,
  EnvironmentInjector,
  EnvironmentProviders,
  inject,
  Injector,
  makeEnvironmentProviders,
  provideAppInitializer,
  Provider,
  runInInjectionContext,
  Type,
} from '@angular/core';

import { createDebugRoutesConfig } from './analog/debug';
import { createJsonLdHook } from './analog/json-ld';
import { createMetaTagsHook } from './analog/meta-tags';
import { createAutoCleanupHook } from './features/auto_cleanup';
import {
  createErrorBoundaryHandler,
  ErrorBoundaryOptions,
} from './features/error_boundary';
import { provideEventsHook } from './features/events';
import { createGuardsHook } from './features/guards';
import {
  ComponentInputBindingOptions,
  createInputBinder,
} from './features/input_binding';
import {
  createPreloadingHook,
  PreloadingStrategy,
} from './features/preloading';
import { createResolversHook } from './features/resolvers';
import {
  createResourceOutletBindingEffects,
  createResourcesHook,
} from './features/resources';
import { createScroller, InMemoryScrollingOptions } from './features/scrolling';
import { DefaultTitleStrategy, TitleStrategy } from './features/title';
import {
  createViewTransitionsHook,
  ViewTransitionsFeatureOptions,
} from './features/view_transition';
import {
  ActivatedRoute,
  EventType,
  ROUTER_CONFIGURATION,
  RouterConfigOptions,
  ROUTES,
  Routes,
} from './models';
import { Router } from './router';
import {
  BOOTSTRAP_DONE,
  ERROR_BOUNDARY_HANDLER,
  INITIAL_NAVIGATION_MODE,
  INPUT_BINDER_FEATURE,
  NavigationErrorHandlerFn,
  ROUTER_HOOKS,
  ROUTER_RESOURCES_FEATURE,
  RouterHook,
} from './tokens';

export interface RouterFeature<Kind extends number = number> {
  ɵkind: Kind;
  ɵproviders: Array<Provider | EnvironmentProviders>;
}

export const RouterFeatureKind: {
  readonly Guards: 0;
  readonly Resolvers: 1;
  readonly ComponentInputBinding: 2;
  readonly TitleStrategy: 3;
  readonly NavigationEvents: 4;
  readonly InMemoryScrolling: 5;
  readonly NavigationErrorHandler: 6;
  readonly HashLocation: 7;
  readonly RouterConfiguration: 8;
  readonly DisabledInitialNavigation: 9;
  readonly EnabledBlockingInitialNavigation: 10;
  readonly MetaTags: 11;
  readonly JsonLd: 12;
  readonly RouterResources: 13;
  readonly ErrorBoundaries: 14;
  readonly ViewTransitions: 15;
  readonly Preloading: 16;
  readonly DebugTracing: 17;
  readonly AutoCleanupInjectors: 18;
  readonly ExtraRoutes: 100;
  readonly DebugRoutes: 101;
  readonly RequestContext: 102;
} = {
  Guards: 0,
  Resolvers: 1,
  ComponentInputBinding: 2,
  TitleStrategy: 3,
  NavigationEvents: 4,
  InMemoryScrolling: 5,
  NavigationErrorHandler: 6,
  HashLocation: 7,
  RouterConfiguration: 8,
  DisabledInitialNavigation: 9,
  EnabledBlockingInitialNavigation: 10,
  MetaTags: 11,
  JsonLd: 12,
  RouterResources: 13,
  ErrorBoundaries: 14,
  ViewTransitions: 15,
  Preloading: 16,
  DebugTracing: 17,
  AutoCleanupInjectors: 18,
  ExtraRoutes: 100,
  DebugRoutes: 101,
  RequestContext: 102,
} as const;
export type RouterFeatureKind =
  (typeof RouterFeatureKind)[keyof typeof RouterFeatureKind];

const feat = <K extends RouterFeatureKind>(
  kind: K,
  providers: Array<Provider | EnvironmentProviders>,
): RouterFeature<K> => ({ ɵkind: kind, ɵproviders: providers });

function getBootstrapListener(): (ref: ComponentRef<unknown>) => void {
  const inj = inject(Injector);
  return (ref: ComponentRef<unknown>) => {
    const app = inj.get(ApplicationRef);
    if (ref !== app.components[0]) return;
    const router = inj.get(Router);
    router._setRootComponent(app.componentTypes[0]);
    if (
      (inj.get(INITIAL_NAVIGATION_MODE, null, { optional: true }) ??
        'nonBlocking') === 'nonBlocking'
    ) {
      router.initialNavigation();
    }
    inj.get(BOOTSTRAP_DONE, null, { optional: true })?.resolve();
  };
}

export function provideRouter(
  routes: Routes,
  ...features: RouterFeature[]
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: ROUTES, multi: true, useValue: routes },
    { provide: ActivatedRoute, useFactory: () => inject(Router).rootRoute },
    {
      provide: APP_BOOTSTRAP_LISTENER,
      multi: true,
      useFactory: getBootstrapListener,
    },
    features.map((f) => f.ɵproviders),
  ]);
}

export function withGuards(): RouterFeature<typeof RouterFeatureKind.Guards> {
  return feat(RouterFeatureKind.Guards, [
    { provide: ROUTER_HOOKS, multi: true, useFactory: createGuardsHook },
  ]);
}

export function withResolvers(): RouterFeature<
  typeof RouterFeatureKind.Resolvers
> {
  return feat(RouterFeatureKind.Resolvers, [
    { provide: ROUTER_HOOKS, multi: true, useFactory: createResolversHook },
  ]);
}

export function withComponentInputBinding(
  options?: ComponentInputBindingOptions,
): RouterFeature<typeof RouterFeatureKind.ComponentInputBinding> {
  return feat(RouterFeatureKind.ComponentInputBinding, [
    {
      provide: INPUT_BINDER_FEATURE,
      useFactory: () => createInputBinder(options),
    },
  ]);
}

export function withTitleStrategy(
  strategy: Type<TitleStrategy> = DefaultTitleStrategy,
): RouterFeature<typeof RouterFeatureKind.TitleStrategy> {
  return feat(RouterFeatureKind.TitleStrategy, [
    { provide: TitleStrategy, useClass: strategy },
    {
      provide: ROUTER_HOOKS,
      multi: true,
      useFactory: (): RouterHook => {
        const ts = inject(TitleStrategy);
        return {
          o: 5,
          k: 3,
          afterActivate: (ctx) => ctx.root && ts.updateTitle(ctx.root),
        };
      },
    },
  ]);
}

export function withMetaTags(): RouterFeature<
  typeof RouterFeatureKind.MetaTags
> {
  return feat(RouterFeatureKind.MetaTags, [
    { provide: ROUTER_HOOKS, multi: true, useFactory: createMetaTagsHook },
  ]);
}

export function withJsonLd(): RouterFeature<typeof RouterFeatureKind.JsonLd> {
  return feat(RouterFeatureKind.JsonLd, [
    { provide: ROUTER_HOOKS, multi: true, useFactory: createJsonLdHook },
  ]);
}

export function withNavigationEvents(): RouterFeature<
  typeof RouterFeatureKind.NavigationEvents
> {
  return feat(RouterFeatureKind.NavigationEvents, provideEventsHook());
}

export function withInMemoryScrolling(
  options?: InMemoryScrollingOptions,
): RouterFeature<typeof RouterFeatureKind.InMemoryScrolling> {
  return feat(RouterFeatureKind.InMemoryScrolling, [
    ...provideEventsHook(),
    {
      provide: ENVIRONMENT_INITIALIZER,
      multi: true,
      useFactory: () => {
        const scroller = createScroller(options);
        inject(DestroyRef).onDestroy(() => scroller.destroy());
        return () => scroller.init();
      },
    },
  ]);
}

export function withNavigationErrorHandler(
  handler: NavigationErrorHandlerFn,
): RouterFeature<typeof RouterFeatureKind.NavigationErrorHandler> {
  return feat(RouterFeatureKind.NavigationErrorHandler, [
    {
      provide: ROUTER_HOOKS,
      multi: true,
      useValue: {
        o: 0,
        onError: (err, ctx) =>
          runInInjectionContext(ctx.envInjector, () => handler(err, ctx.url)),
      } satisfies RouterHook,
    },
  ]);
}

export function withHashLocation(): RouterFeature<
  typeof RouterFeatureKind.HashLocation
> {
  return feat(RouterFeatureKind.HashLocation, [
    { provide: LocationStrategy, useClass: HashLocationStrategy },
  ]);
}

export function withRouterConfig(
  options: RouterConfigOptions,
): RouterFeature<typeof RouterFeatureKind.RouterConfiguration> {
  return feat(RouterFeatureKind.RouterConfiguration, [
    { provide: ROUTER_CONFIGURATION, useValue: options },
  ]);
}

export function withDisabledInitialNavigation(): RouterFeature<
  typeof RouterFeatureKind.DisabledInitialNavigation
> {
  return feat(RouterFeatureKind.DisabledInitialNavigation, [
    provideAppInitializer(() => inject(Router).setUpLocationChangeListener()),
    { provide: INITIAL_NAVIGATION_MODE, useValue: 'disabled' },
  ]);
}

export function withEnabledBlockingInitialNavigation(): RouterFeature<
  typeof RouterFeatureKind.EnabledBlockingInitialNavigation
> {
  return feat(RouterFeatureKind.EnabledBlockingInitialNavigation, [
    { provide: INITIAL_NAVIGATION_MODE, useValue: 'blocking' },
    {
      provide: BOOTSTRAP_DONE,
      useFactory: () => {
        let res!: () => void;
        const d = {
          resolved: false,
          resolve: () => {
            if (!d.resolved) {
              d.resolved = true;
              res();
            }
          },
          promise: new Promise<void>((r) => {
            res = r;
          }),
        };
        return d;
      },
    },
    provideAppInitializer(() => {
      const inj = inject(EnvironmentInjector);
      return inj.get(LOCATION_INITIALIZED, Promise.resolve()).then(() => {
        if (inj.destroyed) return;
        return new Promise<void>((resolve) => {
          const router = inj.get(Router);
          const done = inj.get(BOOTSTRAP_DONE);
          const unsub = router.onSettled(() => {
            unsub();
            resolve();
          });
          router._afterPreactivation = () => {
            resolve();
            return done.resolved ? undefined : done.promise;
          };
          router.initialNavigation();
        });
      });
    }),
  ]);
}

export function withErrorBoundaries(
  options?: ErrorBoundaryOptions,
): RouterFeature<typeof RouterFeatureKind.ErrorBoundaries> {
  return feat(RouterFeatureKind.ErrorBoundaries, [
    {
      provide: ERROR_BOUNDARY_HANDLER,
      useFactory: () => createErrorBoundaryHandler(options),
    },
  ]);
}

export function withViewTransitions(
  options?: ViewTransitionsFeatureOptions,
): RouterFeature<typeof RouterFeatureKind.ViewTransitions> {
  return feat(RouterFeatureKind.ViewTransitions, [
    {
      provide: ROUTER_HOOKS,
      multi: true,
      useFactory: () => createViewTransitionsHook(options),
    },
  ]);
}

export function withPreloading(
  preloadingStrategy: Type<PreloadingStrategy>,
): RouterFeature<typeof RouterFeatureKind.Preloading> {
  return feat(RouterFeatureKind.Preloading, [
    { provide: PreloadingStrategy, useExisting: preloadingStrategy },
    { provide: ROUTER_HOOKS, multi: true, useFactory: createPreloadingHook },
  ]);
}

const EVENT_NAMES: Record<number, string> = {
  [EventType.NavigationStart]: 'NavigationStart',
  [EventType.RoutesRecognized]: 'RoutesRecognized',
  [EventType.NavigationEnd]: 'NavigationEnd',
  [EventType.NavigationCancel]: 'NavigationCancel',
  [EventType.NavigationError]: 'NavigationError',
  [EventType.NavigationSkipped]: 'NavigationSkipped',
  [EventType.Scroll]: 'Scroll',
};

export function withDebugTracing(): RouterFeature<
  typeof RouterFeatureKind.DebugTracing
> {
  return feat(RouterFeatureKind.DebugTracing, [
    ...provideEventsHook(),
    {
      provide: ENVIRONMENT_INITIALIZER,
      multi: true,
      useFactory: () => {
        const router = inject(Router);
        const destroyRef = inject(DestroyRef);
        return () => {
          const unsub = router.onEvent((e) => {
            console.group(
              `Router Event: ${EVENT_NAMES[e.type] ?? String(e.type)}`,
            );
            console.log(e);
            console.groupEnd();
          });
          destroyRef.onDestroy(unsub);
        };
      },
    },
  ]);
}

export function withAutoCleanupInjectors(): RouterFeature<
  typeof RouterFeatureKind.AutoCleanupInjectors
> {
  return feat(RouterFeatureKind.AutoCleanupInjectors, [
    { provide: ROUTER_HOOKS, multi: true, useFactory: createAutoCleanupHook },
  ]);
}

/** @deprecated Use `withAutoCleanupInjectors` instead. */
export function withExperimentalAutoCleanupInjectors(): RouterFeature<
  typeof RouterFeatureKind.AutoCleanupInjectors
> {
  return withAutoCleanupInjectors();
}

export function withRouterResources(): RouterFeature<
  typeof RouterFeatureKind.RouterResources
> {
  return feat(RouterFeatureKind.RouterResources, [
    {
      provide: ROUTER_RESOURCES_FEATURE,
      useValue: {
        bindOutletResources: createResourceOutletBindingEffects,
      },
    },
    { provide: ROUTER_HOOKS, multi: true, useFactory: createResourcesHook },
  ]);
}

export function withDebugRoutes(): RouterFeature<
  typeof RouterFeatureKind.DebugRoutes
> {
  return feat(RouterFeatureKind.DebugRoutes, [
    { provide: ROUTES, useValue: createDebugRoutesConfig(), multi: true },
  ]);
}
