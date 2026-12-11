# Draft: preprocessed component styles in `WasmCompilerSession`

For alxhub/angular `full-send` (validated at `3274ccc3a6`).

## Problem

Analog (and any Vite integration) preprocesses component styles itself:
Sass/Less, PostCSS, Lightning CSS, `inlineStylesExtension`. The hybrid compiler
supports this: the analyzer returns each component's raw `styles` and
`stylesFromUrls`, the integration preprocesses them, and `processFile` compiles
with the result.

`WasmCompilerSession` reads component styles itself and emits them as written.
Sass is not reported as an error; it ships to the browser as invalid CSS.

- `styleUrls`: Analog can supply the preprocessed CSS by overlaying the
  stylesheet's path with `update_file_content`.
- Inline `styles`: the compile response does not include them, and there is no
  way to supply preprocessed CSS for them. analog-app ships
  `rgb(37 99 235 / 0.12)` where the hybrid ships `rgba(37, 99, 235, 0.12)`.

## Ask

A way for an integration to get each component's inline styles from the session
and give back preprocessed CSS for them before they are compiled, as it can with
the hybrid compiler. Preprocessing in Vite is asynchronous.
