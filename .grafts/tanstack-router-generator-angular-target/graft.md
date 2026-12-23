---
id: tanstack-router-generator-angular-target
rootstock:
  package: '@tanstack/router-generator'
  verified: 1.169.2
mechanism: patch
targets:
  - dist/esm/config.js
  - dist/esm/template.js
  - dist/esm/transform/transform.js
  - dist/cjs/config.cjs
  - dist/cjs/template.cjs
  - dist/cjs/transform/transform.cjs
variants:
  - range: '>=1.0.0-0 <1.169.2'
    module: ./variants/v1.patch
  - range: '>=1.169.2'
    module: ./variants/v1.169.2.patch
status: applied
---

## Why

`@tanstack/router-generator` restricts `config.target` to `z.enum(['react', 'solid', 'vue'])`
and only defines route generation templates (`getTargetTemplate`) for those three frameworks.
When `@analogjs/tanstack-angular-start` passes `framework: 'angular'` to `@tanstack/start-plugin-core`,
file-based route tree generation (`routeTree.gen.ts`) fails with
`router-generator: Unknown target type: angular` (or Zod validation error on `target`).

This graft adds `'angular'` to `baseConfigSchema`'s `target` enum and adds an `'angular'`
branch to `getTargetTemplate()` pointing `fullPkg` to `@analogjs/tanstack-angular-router` with
standalone Angular component scaffolding templates (`component: () => RouteComponent`).

## Invariants

- Calling `getConfig({ target: 'angular' })` in `@tanstack/router-generator` succeeds without
  throwing a Zod validation error.
  Covered by `packages/tanstack-angular-start/tests/plugin.spec.ts`:
  `"generates routeTree.gen.ts targeting @analogjs/tanstack-angular-router for target: 'angular'"`.
- Running the router generator with `target: 'angular'` emits a `routeTree.gen.ts` file whose
  `FileRoutesByPath` module augmentation targets `'@analogjs/tanstack-angular-router'` and
  imports route files from the configured `routesDirectory`.
  Covered by the same spec and by `apps/tanstack-router-app` build + typecheck (`pnpm nx run tanstack-router-app:build && pnpm nx run tanstack-router-app:typecheck`).
- Existing targets (`react`, `solid`, `vue`) continue to validate and resolve their templates
  unchanged (pre-existing behavior the graft must not break).
  Covered by `packages/tanstack-angular-start/tests/plugin.spec.ts`.

## Where to look

1. The Zod configuration schema (`baseConfigSchema`) that validates the `target` framework option
   for `@tanstack/router-generator` (both ESM and CJS outputs).
2. The template lookup function (`getTargetTemplate`) that maps `config.target` to `fullPkg`,
   `subPkg`, and the `rootRoute`, `route`, and `lazyRoute` scaffolding templates (both ESM and CJS
   outputs).

## Anchors

- `dist/esm/config.js` / `dist/cjs/config.cjs` — the `target: z.enum(["react", "solid", "vue"])`
  field inside `baseConfigSchema`. Chosen because this enum is the public list of supported
  framework targets.
- `dist/esm/template.js` / `dist/cjs/template.cjs` — the `case "vue":` tail and `default:` error
  branch (`router-generator: Unknown target type: ${target}`) inside `getTargetTemplate`. Chosen
  because every supported target has a dedicated `case` branch right before the `default:` throw.
- `dist/esm/transform/transform.js` / `dist/cjs/transform/transform.cjs` — the `const targetModule = \`@tanstack/${ctx.target}-router\``line inside`transform()`, so route file transforms recognize `'@analogjs/tanstack-angular-router'`instead of injecting a duplicate`@tanstack/angular-router` import.

## History

- 2026-11-30: Graft created against `@tanstack/router-generator@1.169.0` to enable Phase 3
  file-based route generation (`routeTree.gen.ts`) for `@analogjs/tanstack-angular-router` and
  `@analogjs/tanstack-angular-start`.
- 2026-12-23: Added variant ./variants/v1.169.2.patch for ">=1.169.2". Narrowed ./variants/v1.patch to ">=1.0.0-0 <1.169.2". Updated baseConfigSchema context in dist/esm/config.js and dist/cjs/config.cjs after upstream extracted virtualRouteConfigSchema from virtualRootRouteSchema in 1.169.2.
- 2026-12-23: Verified against @tanstack/router-generator@1.169.2 by `graft sync` (cheap path, variant ./variants/v1.169.2.patch unchanged).
