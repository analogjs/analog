/**
 * Router-agnostic typed route table declarations shared by `@analogjs/router`
 * and `@analogjs/router/signals`.
 *
 * Keeping these declarations free of `@angular/router` imports allows
 * `@analogjs/router/signals` consumers to typecheck with `skipLibCheck: false`
 * without `@angular/router` installed, while sharing the same
 * `AnalogRouteTable` augmentation emitted into `src/routeTree.gen.d.ts`.
 */

/**
 * Base interface for the typed route table.
 *
 * This interface is augmented by generated code in `src/routeTree.gen.d.ts`.
 * Without the generated declaration, typed helpers reject route paths.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface, @typescript-eslint/no-empty-object-type
export interface AnalogRouteTable {}

/**
 * Union of all valid route paths.
 *
 * When routes are generated, this is a string literal union.
 * Without the generated declaration, this is `never`.
 */
export type AnalogRoutePath = Extract<keyof AnalogRouteTable, string>;

/** Raw parameter types from the generated route table. */
export type RouteParamsOutput<P extends string> =
  P extends keyof AnalogRouteTable
    ? AnalogRouteTable[P] extends { params: infer Params }
      ? Params
      : Record<string, unknown>
    : Record<string, unknown>;

/**
 * Extracts the raw output type for route query params.
 */
export type RouteQueryOutput<P extends string> =
  P extends keyof AnalogRouteTable
    ? AnalogRouteTable[P] extends { query: infer O }
      ? O
      : Record<string, string | string[] | undefined>
    : Record<string, string | string[] | undefined>;

/** Route paths whose page has a server `load` function. */
export type AnalogRouteWithLoad = {
  [P in AnalogRoutePath]: AnalogRouteTable[P] extends { load: unknown }
    ? P
    : never;
}[AnalogRoutePath];

/** Resolved result of a page's server `load` function. */
export type RouteLoadOutput<P extends string> = P extends keyof AnalogRouteTable
  ? AnalogRouteTable[P] extends { load: (...args: never[]) => infer R }
    ? Awaited<R>
    : never
  : never;
