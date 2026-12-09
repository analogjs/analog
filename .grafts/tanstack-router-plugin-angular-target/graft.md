---
id: tanstack-router-plugin-angular-target
rootstock:
  package: '@tanstack/router-plugin'
  verified: 1.170.0
mechanism: patch
targets:
  - dist/esm/core/code-splitter/framework-options.js
  - dist/cjs/core/code-splitter/framework-options.cjs
variants:
  - range: '>=1.0.0-0'
    module: ./variants/v1.patch
status: applied
---

## Why

`@tanstack/router-plugin`'s automatic route code-splitter maps the configured target framework
in `getFrameworkOptions(framework)` to the framework's router package name and lazy helper
identifiers (`createFileRoute`, `lazyFn`, `lazyRouteComponent`). Upstream only handles `'react'`,
`'solid'`, and `'vue'`, throwing `[getFrameworkOptions] - Unsupported framework: angular` when
code-splitting Angular file routes.

This graft adds a `case 'angular':` branch pointing `package` to
`'@analogjs/tanstack-angular-router'` with the standard `createFileRoute`, `lazyFn`, and
`lazyRouteComponent` identifiers.

## Invariants

- `@tanstack/router-plugin`'s code-splitter resolves `target: 'angular'` to package
  `'@analogjs/tanstack-angular-router'` with identifiers `createFileRoute`, `lazyFn`, and
  `lazyRouteComponent`, and splits a `createFileRoute(...)({ component: () => ... })` module
  into a reference module importing `lazyRouteComponent` from `'@analogjs/tanstack-angular-router'`
  and a `?tsr-split=component` virtual module.
  Covered by `packages/tanstack-angular-start/tests/plugin.spec.ts` and
  `apps/tanstack-router-app` production build + SSR verification.
- Existing targets (`react`, `solid`, `vue`) continue to resolve their respective `@tanstack/*-router`
  packages unchanged (pre-existing behavior the graft must not break).
  Covered by `packages/tanstack-angular-start/tests/plugin.spec.ts`.

## Where to look

The code-splitter framework options lookup (`getFrameworkOptions`) inside `@tanstack/router-plugin`
that switches on `framework` to return `{ package, idents: { createFileRoute, lazyFn, lazyRouteComponent } }`
(both ESM and CJS outputs).

## Anchors

- `dist/esm/core/code-splitter/framework-options.js` /
  `dist/cjs/core/code-splitter/framework-options.cjs` — the `case "vue":` block and
  `default: throw new Error(\`[getFrameworkOptions] - Unsupported framework: ${framework}\`)`inside`getFrameworkOptions`. Chosen because it is the single switch mapping framework names to
  router package identifiers.

## History

- 2026-11-30: Graft created against `@tanstack/router-plugin@1.170.0` to enable Phase 3 automatic
  route code-splitting for `@analogjs/tanstack-angular-router` and `@analogjs/tanstack-angular-start`.
