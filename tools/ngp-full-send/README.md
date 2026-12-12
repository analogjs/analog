# Full Rust NGP backend (validation)

Validates [alxhub/angular `full-send`](https://github.com/alxhub/angular/tree/full-send)
(`21dedd0ea6`), which replaces the TypeScript half of the hybrid NGP compiler
with Rust (`ng-transform`, `ngrsc`), against this repository.

`api.mjs` implements the NGP API surface that `ngp-compile-plugin.ts` uses
(`createAnalyzer`, `HybridCompiler`, ...) on top of `createCompiler` from
`@angular/compiler-cli/preprocessor` in BatchingHost mode, and loads through the
existing `ANALOG_NGP_COMPILER` override. Analog is the compiler's host:

- `resolve`: TypeScript module resolution with the tsconfig's options. Packages
  resolve to their declarations (`external`); path-mapped workspace sources are
  compiled with the app.
- `load` / `resolveResource`: files on disk or the plugin's overlays. Stylesheets
  (`styleUrls`) go through the plugin's Vite CSS pipeline.
- `transformStyle`: inline `styles` (as `inlineStylesExtension`) and template
  `<style>` blocks (as CSS) go through the same pipeline.
- Entry points: the tsconfig's root files, as TypeScript reads them.

The one plugin change passes that pipeline to the compiler API as the
`preprocessStyle` analyzer option; the hybrid ignores it.

## Run

Requires Rust with the `wasm32-unknown-unknown` target and
`wasm-bindgen-cli` 0.2.121.

```sh
git clone -b full-send https://github.com/alxhub/angular.git /path/to/angular
NGRSC_SOURCE=/path/to/angular node tools/ngp-full-send/prepare.mjs

ANALOG_NGP=true ANALOG_NGP_COMPILER=tools/ngp-full-send/api.mjs \
  pnpm nx build analog-app --configuration=production

# Per-file comparison with the bundled hybrid NGP (code and HMR modules)
node tools/ngp-full-send/compare.mjs apps/analog-app/tsconfig.app.json --diff
```

## Results

**analog-app, production build through Vite**

- Builds. Output is the hybrid's, byte for byte, apart from build timestamps
  and the order of Nitro's asset manifest (public output 779,150 bytes for
  both).
- Inline Sass in a component (a variable, nesting and `lighten()`) compiles to
  the hybrid's CSS. The inline-style difference of the `WasmCompilerSession`
  adapter (`rgb(37 99 235 / 0.12)` vs `rgba(37, 99, 235, 0.12)`) is gone.
- A template typo fails the build at `cart.page.ts:28:31 TS2339`.
- Dev server: editing that inline Sass shows the new CSS.
- `analog-app-e2e` (Playwright): 34 passed, 2 skipped, the same as the hybrid.

**Per-file output, `compare.mjs`, 11 apps and 12 libraries/packages**

536 files compiled by both backends; 499 identical, comparing compiled code
(types stripped) and each component's HMR update module. The other 37:

- An extra `// @ts-ignore` before `static ɵfac` on some classes (36, no
  runtime effect).
- docs-analog's home page: `$localize` messages carry legacy ids
  (`:@@home.hero.title␟<sha1>␟<id>:`). The tsconfig sets
  `enableI18nLegacyMessageIdFormat: false`; in host mode `ng-transform` takes
  the i18n flags only from `transformOptions`, which `createCompiler` has no
  options for (also `i18nUseExternalIds`, `i18nNormalizeLineEndingsInICUs`,
  `legacyOptionalChaining`).

192 files are compiled by the hybrid only: `*.spec.ts` and `test-setup.ts`
that the tsconfigs `exclude`. The analyzer's own tsconfig reading (hybrid and
`tsconfigPath` mode) compiles them; `tsc --listFilesOnly` does not list them.

**Earlier, at `3274ccc3a6` (`WasmCompilerSession` and `ngrsc`)**

- `astro-angular`'s `client.spec.ts`: NG8110 for `output()` in a class
  expression passed to `Component({...})(class ...)`; the hybrid reports nothing.
- `packages/router` specs: components with NG1010 get no HMR update module from
  Rust; the hybrid emits one.
- `ngrsc`: 0.02–0.19 s per project. A `.tsx` file in the program aborts the
  run (`emit.rs` strips only `.ts` to derive output paths), and `--in-place`
  writes next to sources reached through symlinked `node_modules`.

## Gaps for Vite integration

- **Whole-program compile.** `compile()` compiles the program up front (the
  adapter yields it as one chunk), and in watch mode every update goes through
  `compile()` again. The hybrid's chunked `prepareChunk` / `processFile` split
  lets the plugin compile files lazily as Vite requests them.
- **Sass dependencies of `styleUrls`.** A `load` request names only the
  stylesheet, not the component, so partials those stylesheets import are not
  tied to the component for hot updates. Partials of inline styles are.
- **Source maps** come back as JSON per file; the adapter passes them through
  where the plugin expects a `MagicString`.

Component HMR (`liveReload`) could not be exercised end to end: with
`compilation: 'ngp'` it is off by default, and turning it on in analog-app's
dev server does not apply template edits with either backend.
