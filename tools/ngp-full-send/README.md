# Full Rust NGP backend (validation)

Validates [alxhub/angular `full-send`](https://github.com/alxhub/angular/tree/full-send)
(`f2dda31f1e`), which replaces the TypeScript half of the hybrid NGP compiler
with Rust (`ng-transform`, `ngrsc`), against this repository.

`api.mjs` exports `createCompiler` (`@angular/compiler-cli/preprocessor`'s
`loadCompiler`, built by `prepare.mjs`) and loads through the existing
`ANALOG_NGP_COMPILER` override. When the NGP API exports `createCompiler`,
`ngp-compile-plugin.ts` compiles with it: `tsconfigPath` and the plugin's
`hostFs`, plus a host with only `transformStyle`, so every component stylesheet
(inline `styles`, `styleUrl(s)`, template `<style>` and `<link>`) goes through
the plugin's Vite CSS pipeline before `ShadowCss`. Module resolution and loading
stay in Rust. The bundled hybrid API exports no `createCompiler`, so the default
path is unchanged.

## Run

Requires Rust with the `wasm32-unknown-unknown` target and
`wasm-bindgen-cli` 0.2.121.

```sh
git clone -b full-send https://github.com/alxhub/angular.git /path/to/angular
NGRSC_SOURCE=/path/to/angular node tools/ngp-full-send/prepare.mjs

ANALOG_NGP=true ANALOG_NGP_COMPILER=tools/ngp-full-send/api.mjs \
  pnpm nx build analog-app --configuration=production

# Per-file comparison with the bundled hybrid NGP (code and HMR modules), through
# the adapter's `WasmCompilerSession` path rather than `createCompiler`
node tools/ngp-full-send/compare.mjs apps/analog-app/tsconfig.app.json --diff
```

## Results

**analog-app through Vite**

- Production build: output identical to the hybrid's apart from build
  timestamps and the order of Nitro's asset manifest (public output 779,150
  bytes for both).
- Inline Sass in a component (a variable, nesting and `lighten()`) compiles to
  the hybrid's CSS; so does a `styleUrl` that `@use`s a partial.
- A template typo fails the build at `cart.page.ts:28:31 TS2339`.
- Dev server: an edit to inline Sass shows the new CSS.
- `analog-app-e2e` (Playwright): 34 passed, 2 skipped, the same as the hybrid.

**`ngp-compile-plugin.spec.ts`** with `ANALOG_NGP_COMPILER` set: 65 of 66 pass,
including the inline/external Sass and `@use` partial edit spec (which fails
with a bogus compiler path). The other spies on the bundled hybrid's
`HybridCompiler.prototype.processFile`, which this path does not call.

**Per-file output, `compare.mjs`, 11 apps and 12 libraries/packages** (at
`3274ccc3a6`)

Of 728 compiled files, 679 are identical to the hybrid. The others: an extra
`// @ts-ignore` before `static ɵfac` (no runtime effect); an NG8110 false
positive in `packages/astro-angular/src/client.spec.ts` for `output()` in a
class expression; no HMR update module from Rust for `packages/router` spec
components with NG1010.

**`ngrsc` CLI (native, at `3274ccc3a6`)**

- 0.02–0.19 s per project, 0.1 s for analog-app; `tsc` over its output and
  type-check blocks reports no errors and catches a template typo.
- A `.tsx` file in the program aborts the run (`emit.rs` strips only `.ts` to
  derive output paths); `--in-place` writes next to sources reached through
  symlinked `node_modules`.

## Gaps

- **tsconfig `exclude`.** With `tsconfigPath`, `*.spec.ts` files that the
  tsconfig excludes are compiled (3 in tailwind-debug-app);
  `tsc --listFilesOnly` does not list them. The hybrid does the same.
- **Whole-program compile.** `compile()` compiles the program up front (one
  chunk), and in watch mode every update goes through `compile()` again. The
  hybrid's `prepareChunk` / `processFile` split lets the plugin compile files
  lazily as Vite requests them.
- **Sass `@use` in `styleUrl`s on the dev server** fails with
  `The importer must return an absolute URL, was "[object Promise]"` with
  either NGP backend (not with `ngtsc`), so partial edits could not be checked
  in analog-app's dev server; production builds are unaffected.

Component HMR (`liveReload`) could not be exercised end to end: with
`compilation: 'ngp'` it is off by default, and turning it on in analog-app's
dev server does not apply template edits with either backend.
