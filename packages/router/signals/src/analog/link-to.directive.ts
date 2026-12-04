import { computed, Directive, inject, input, InputSignal } from '@angular/core';

import {
  type AnalogRoutePath,
  buildRouteLink,
  resolveScopedRoute,
  type ResolveRoutePath,
  type RouteParamsOutput,
  type RoutePathOptions,
  type RoutePathOptionsBase,
  type ScopedRoutePathArgs,
  type ScopedRoutePathOptions,
  type ScopedRouteTarget,
} from '../../../src/lib/route-table';
import { RouterLink } from '../directives';
import { ActivatedRoute } from '../models';
import { readRouteParams } from './inject-params';

type LinkToDestination = {
  [P in AnalogRoutePath]: { path: P } & RoutePathOptions<P>;
}[AnalogRoutePath];

type StaticRoutePath = {
  [P in AnalogRoutePath]: RouteParamsOutput<P> extends Record<string, never>
    ? P
    : never;
}[AnalogRoutePath];

type ScopedDestination<From extends AnalogRoutePath> = {
  [T in ScopedRouteTarget<From>]: { path: T } & ScopedRoutePathOptions<
    From,
    ResolveRoutePath<From, T>
  >;
}[ScopedRouteTarget<From>];

type ScopedStaticTarget<From extends AnalogRoutePath> = {
  [T in ScopedRouteTarget<From>]: [] extends ScopedRoutePathArgs<From, T>
    ? T
    : never;
}[ScopedRouteTarget<From>];

/** Destinations accepted by `[linkTo]`, relative to `From` when provided. */
export type LinkToInput<From = undefined> =
  // Angular infers `any` for `From` when the `from` input is not bound.
  | (unknown extends From
      ? StaticRoutePath | LinkToDestination
      : From extends AnalogRoutePath
        ? ScopedStaticTarget<From> | ScopedDestination<From>
        : StaticRoutePath | LinkToDestination)
  | null
  | undefined;

@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector
  selector: '[linkTo]',
  hostDirectives: [
    {
      directive: RouterLink,
      inputs: [
        'target',
        'queryParamsHandling',
        'preserveFragment',
        'skipLocationChange',
        'replaceUrl',
        'state',
      ],
    },
  ],
})
export class LinkTo<From = undefined> {
  readonly linkTo: InputSignal<LinkToInput<From>> =
    input.required<LinkToInput<From>>();
  /** The current route's path. Enables relative destinations and param inheritance. */
  readonly from: InputSignal<(From & AnalogRoutePath) | undefined> = input<
    From & AnalogRoutePath
  >();

  private readonly routerLink = inject(RouterLink);
  private readonly route = inject(ActivatedRoute);
  private readonly currentParams = computed<Record<string, unknown>>(() => {
    const from = this.from();
    return from ? readRouteParams(this.route, from)() : {};
  });

  constructor() {
    this.routerLink._source = computed(() => {
      const destination = this.linkTo() as
        | string
        | ({ path: string } & RoutePathOptionsBase)
        | null
        | undefined;
      const from = this.from();
      let link = null;
      if (destination) {
        const { path, ...options }: { path: string } & RoutePathOptionsBase =
          typeof destination === 'string' ? { path: destination } : destination;
        if (from) {
          const scoped = resolveScopedRoute(
            from,
            path,
            this.currentParams(),
            options,
          );
          link = buildRouteLink(scoped.path, scoped.options);
        } else {
          link = buildRouteLink(path, options);
        }
      }

      return {
        path: link?.path ?? null,
        queryParams: link?.queryParams ?? null,
        fragment: link?.fragment,
      };
    });
  }
}
