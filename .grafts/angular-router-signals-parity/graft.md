---
id: angular-router-signals-parity
rootstock:
  package: '@angular/router'
  verified: 22.3.4
mechanism: watch
watch:
  upstream: https://github.com/angular/angular.git
  tag: 'v{version}'
  dir: packages/router/src
  include:
    - '**/*.ts'
  exclude:
    - '**/*.spec.ts'
  localTargets:
    - packages/router/signals/src/**
status: applied
---

## Why

`@analogjs/router/signals` is a standalone, clean-room signal-native router in
`packages/router/signals/src/` with zero `@angular/router` runtime or type imports and zero runtime
`rxjs` imports in its core. It lets Analog apps drop `@angular/router` (now an optional peer
dependency) for smaller bundles and signal-first routing while preserving familiar Angular router
semantics (URL parsing and serialization, route matching, `RouterLink` / `RouterLinkActive` /
`RouterOutlet`, guards, resolvers, in-memory scrolling, title strategy, and component input
binding).

Because it is a clean-room implementation rather than a patch over `node_modules/@angular/router`,
bug fixes and behavioral edge-case fixes that land in upstream `@angular/router` do not flow in
automatically. This watch graft tracks upstream releases of `@angular/router` so `graft sync`
surfaces scoped router changes for review and porting when applicable, and skips releases where
`packages/router/src` did not change.

## Invariants

- **Zero `@angular/router` or runtime `rxjs` imports in the signals core:** built outputs
  `packages/router/dist/fesm2022/analogjs-router-signals.mjs`,
  `packages/router/dist/fesm2022/analogjs-router-content-signals.mjs`, and
  `packages/router/dist/types/signals/**` must not import from `@angular/router`, and the core
  runtime bundle must not import `rxjs` or `@angular/common/http` (`withRequestContext()` is opt-in,
  and `packages/router/src/lib/route-table.ts` only uses `import type { Observable } from 'rxjs'`).
- **Router build and artifact validation pass:**
  `pnpm nx run router:build --skip-nx-cache`.
- **Router unit tests pass, with regression tests for every ported fix:**
  `pnpm exec vitest run --config packages/router/vite.config.ts` (including
  `packages/router/signals/src/signals-router.spec.ts` and
  `packages/router/content/signals/src/with-content-routes.spec.ts`).
- **Consumer tests and typechecks pass:**
  `pnpm exec vitest run --config libs/top-bar/vite.config.ts` and
  `pnpm exec vitest run --config apps/analog-app/vite.config.ts`.

## Where to look

Map upstream changes in `angular/angular` (`packages/router/src`) to the corresponding local
modules under `packages/router/signals/src`:

| Upstream (`packages/router/src/...`)                                                                                       | Local (`packages/router/signals/src/...`)     |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `url_tree.ts`, `url_serialization.ts`, `shared.ts` (params / `ParamMap`)                                                   | `url.ts`                                      |
| `recognize.ts`, `apply_redirects.ts`, `utils/config_matching.ts`, `models.ts`                                              | `matcher.ts`, `models.ts`                     |
| `router.ts`, `navigation_transition.ts`, `events.ts`                                                                       | `router.ts`, `features/events.ts`             |
| `directives/router_link.ts`, `directives/router_link_active.ts`, `directives/router_outlet.ts`, `router_outlet_context.ts` | `directives.ts`, `outlet_context.ts`          |
| `operators/check_guards.ts`, `operators/resolve_data.ts`                                                                   | `features/guards.ts`, `features/resolvers.ts` |
| `router_scroller.ts`, `provide_router.ts` (scrolling)                                                                      | `features/scrolling.ts`                       |
| `router_state.ts` (title), `title_strategy.ts`                                                                             | `features/title.ts`                           |
| `directives/router_outlet.ts` / `provide_router.ts` (component input binding)                                              | `features/input_binding.ts`                   |
| `router_error_boundary.ts`                                                                                                 | `features/error_boundary.ts`                  |
| `utils/view_transition.ts`                                                                                                 | `features/view_transition.ts`                 |
| `router_preloader.ts`                                                                                                      | `features/preloading.ts`                      |
| `route_injector_cleanup.ts`                                                                                                | `features/auto_cleanup.ts`                    |
| `router_resource.ts`, `operators/setup_and_run_resources.ts`                                                               | `features/resources.ts`                       |
| `provide_router.ts`, `router_config_loader.ts`                                                                             | `provide_router.ts`, `tokens.ts`              |

`packages/router/signals/src/analog/**` is the Analog-specific integration layer (file routing,
`injectLoad`, `injectParams`, `injectQuery`, `injectRouteData`, `injectResources`,
`injectRouteResources`, `injectNavigate`, `LinkTo`, `FormAction`, `withDebugRoutes`, `withMetaTags`,
`withJsonLd`, `withRequestContext`) and has no `@angular/router` counterpart.

### Explicit non-goals (skip during `graft sync`)

Classify upstream commits as **skip (out of scope)** when they only affect:

- RxJS observable pipeline internals (`events$`, `Subject`, `switchMap`, operator refactors)
- Auxiliary / named outlets and multi-outlet URL trees
- `RouterModule`, NgModule providers, or `RouterTestingModule`
- `RouteReuseStrategy`, `DetachedRouteHandle`, or `UrlHandlingStrategy`
- Deprecated class-based guards/resolvers (`CanActivate`, `Resolve`, etc.)
- `experimentalPlatformNavigation` internals unless explicitly added to `@analogjs/router/signals`

## Anchors

- `packages/router/src/**/*.ts` (excluding `**/*.spec.ts`) in `angular/angular` at tag `v{version}` —
  chosen because Angular releases `@angular/router` from this directory under the matching semver
  tag (`v22.3.0`, etc.). Patch releases that only touch other Angular packages produce an empty
  scoped diff and are skipped automatically.
- `packages/router/signals/src/**` — local target tree verified by offline `graft check`.

## History

- 2026-12-04: Watch graft created and verified against `@angular/router@22.3.0` as the initial
  baseline for `@analogjs/router/signals`.
- 2026-12-05: Verified against `@angular/router@22.3.2`. `b8bb5ebc4a` (error boundary
  `RedirectCommand` handling) is already implemented in `features/error_boundary.ts` (#2933).
  Skipped `983d87d856` (return `NoMatch` instead of throwing; matcher already returns rather than
  throwing), `7af30a9943` (avoid mutating `Route.resolve`; resolver hook already spreads locally),
  `1002d09994` (docs), and `208806f9a0` (cancel transition on dispose; `dispose()` already aborts
  via `AbortController`).
- 2026-12-17: - 2026-12-17: Ported `fcf554ce53` (only set error input if declared) and skipped `b2419c3124` (RouteReuseStrategy) and `25c1d7571b` (g3-only). Attempted to port `661d47431e` (let error boundaries catch child errors), but it requires `ɵhandleViewContainerError` which is not exported in the current `@angular/core` version, causing the regression test to fail. Marked as conflicted.
- 2026-12-17: ...
- 2026-12-17: Ported fcf554ce53, skipped b2419c3124 and 25c1d7571b. Conflicted on 661d47431e due to missing ɵhandleViewContainerError.
- 2026-12-17: Re-verified against @angular/router@22.3.4; status set to applied.
