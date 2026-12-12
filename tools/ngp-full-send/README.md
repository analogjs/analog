# Full Rust NGP backend (validation)

Validates [alxhub/angular `full-send`](https://github.com/alxhub/angular/tree/full-send)
(`3274ccc3a6`), which replaces the TypeScript half of the hybrid NGP compiler
with Rust (`ng-transform`, `ngrsc`), against this repository.

No plugin code changes. `api.mjs` implements the NGP API surface that
`ngp-compile-plugin.ts` uses (`createAnalyzer`, `HybridCompiler`, ...) on top of
`ng-transform`'s `WasmCompilerSession`, and loads through the existing
`ANALOG_NGP_COMPILER` override.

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

- Builds; template type errors are reported through the Rust type-check
  blocks and mapped to the source (`cart.page.ts:28:31 TS2339` for a template
  typo).
- `analog-app-e2e` (Playwright): 34 passed, 2 skipped, the same as the hybrid.
- Public output (client assets and prerendered pages): 780,938 bytes vs
  779,058 bytes for the hybrid. In the server chunks, the only code difference
  is inline component styles (below).

**Per-file output, `compare.mjs`, 11 apps and 12 libraries/packages**

Of 728 compiled files, 679 are identical to the hybrid, comparing compiled
code (types stripped) and each component's HMR update module. The other 49:

- An extra `// @ts-ignore` before `static ɵfac` on some classes (47
  occurrences, no runtime effect).
- `packages/astro-angular/src/client.spec.ts`: NG8110 ("Unsupported call to the
  output function") for `saved = output<string>()` in a class expression passed
  to `Component({...})(class ...)`. The hybrid reports nothing; this looks like
  a false positive.
- `packages/router` specs: components with NG1010 (`imports` not statically
  resolvable, reported by both) get no HMR update module from Rust; the hybrid
  still emits one.

**`ngrsc` CLI (native)**

- 0.02–0.19 s per project across the repository, 0.1 s for analog-app.
- `tsc` over the emitted code and `.ngtypecheck.ts` files of analog-app: no
  errors; a template typo is caught.
- A `.tsx` file in the program aborts the run: `emit.rs` derives output paths
  by stripping `.ts` only ("Refusing to overwrite Instructions.tsx with its
  type-check block"). astro-app emits 1 file. `.mts`/`.cts` take the same path.
- `--in-place` writes `.ng.ts` files next to sources reached through symlinked
  `node_modules` (pnpm workspace links), outside `--root`.

## Gaps for Vite integration

- **Inline style preprocessing.** The hybrid compiles the styles the plugin
  hands it, after Vite's `preprocessCSS` (Sass/Less, `inlineStylesExtension`,
  Lightning CSS). `ng-transform` reads styles itself and ships them as written,
  without a diagnostic for Sass.
  - `styleUrls` are handled: the adapter returns each stylesheet's source as
    `stylesFromUrls`, the plugin preprocesses it as for the hybrid, and the
    adapter overlays the stylesheet's path with the CSS (`update_file_content`)
    and recompiles. With real Sass in analog-app's `shipping.scss` this emits
    the hybrid's CSS, and an edit on the dev server shows the new CSS (the
    adapter without this keeps the invalid Sass).
  - Inline `styles` cannot be replaced: analog-app ships
    `rgb(37 99 235 / 0.12)` where the hybrid ships `rgba(37, 99, 235, 0.12)`.
    See [inline-styles-request.md](./inline-styles-request.md).
- **Whole-program compile.** `WasmCompilerSession.compile()` compiles the
  program up front (the adapter yields it as one chunk), and in watch mode every
  update goes through `compile()` again. The hybrid's chunked `prepareChunk` /
  `processFile` split lets the plugin compile files lazily as Vite requests
  them.
- **Source maps** come back as JSON per file; the adapter passes them through
  where the plugin expects a `MagicString`.

Component HMR (`liveReload`) could not be exercised end to end: with
`compilation: 'ngp'` it is off by default, and turning it on in analog-app's
dev server does not apply template edits with either backend.
