# Draft: preprocessed component styles in `WasmCompilerSession`

For alxhub/angular `full-send` (validated at `3274ccc3a6`).

## Problem

Analog (and any Vite integration) preprocesses component styles itself:
Sass/Less, PostCSS, Lightning CSS, `inlineStylesExtension`. With the hybrid
compiler this works because the analyzer returns each component's raw
`styles` and `stylesFromUrls`, the integration preprocesses them
asynchronously, and `processFile` compiles with the result.

`WasmCompilerSession` reads styles itself, so they reach the output as written.
Sass is not an error there. It ships to the browser as invalid CSS, with no
diagnostic.

- **`styleUrls`: works today.** Analog overlays the `.scss` path with
  the preprocessed CSS through `update_file_content`, and the session recompiles
  the components that use it. Edits work through `invalidate_files` (verified
  with a real Sass stylesheet: production build and dev server).
- **Inline `styles`: not possible.** `transform.rs` takes
  `comp_data.styles` from the source (around line 1229), in both the
  `external_runtime_styles` and the inline branch. The compile response does not
  include inline styles (`ClassResourceInfo` lists only `templateUrl` and
  `styleUrls`), and nothing can replace them.

A synchronous `hostFs`-style callback would not help: Vite's `preprocessCSS` is
async, and calls into the session are synchronous.

## Ask

The analyzer's `ComponentMetadata` already has the shape the hybrid hands
integrations (`styles`, `styles_from_urls`, `style_urls`). Two additions on
that basis:

1. **Report inline styles.** Add the component's `styles` (raw text, with the
   index of each) to `ClassResourceInfo`, next to `style_urls`.
2. **Accept preprocessed styles.** A session method that sets a class's styles
   before transforming it and dirties its file, so the next `compile()` re-emits
   only that file. For example:

   ```ts
   session.set_component_styles(
     JSON.stringify([
       { filePath, className, styles: ['…css…'], stylesFromUrls: ['…css…'] },
     ]),
   );
   ```

   Values replace `comp_data.styles` / `comp_data.styles_from_urls`, so
   shimming, `externalRuntimeStyles` and `ɵsetClassMetadata` see the
   preprocessed CSS, as with the hybrid's `processFile`. When the source changes,
   the overrides for that file are dropped and the integration supplies them
   again from the next response.

`styles_from_urls` in (2) would also replace the `update_file_content` overlay
used for `styleUrls` today. `TransformOptions::external_resources`, which the
WASM request does not expose, covers `styleUrls` only.
