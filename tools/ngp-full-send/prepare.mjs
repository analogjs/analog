// Builds ng-transform's WebAssembly compiler (`WasmCompiler` + JS loader) from
// a checkout of https://github.com/alxhub/angular/tree/full-send into ./dist.
//
//   NGRSC_SOURCE=/absolute/path/to/angular node tools/ngp-full-send/prepare.mjs
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { transformWithOxc } from 'vite';

const source = process.env['NGRSC_SOURCE'];
if (!source) throw new Error('Set NGRSC_SOURCE to a full-send checkout.');
const output = new URL('./dist/', import.meta.url).pathname;
const srcOutput = join(output, 'src');
const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' });

mkdirSync(srcOutput, { recursive: true });

// Prefer an existing Bazel opt/fastbuild WASM output when requested or when
// `wasm-bindgen` is not on PATH; otherwise build directly with Cargo + wasm-bindgen.
const bazelWasmDir = join(
  source,
  'dist/bin/packages/compiler-cli/preprocessor/crates/ng-transform/ng_transform_wasm',
);
const bazelWasmJs = join(bazelWasmDir, 'ng_transform_wasm.js');
const bazelWasmBin = join(bazelWasmDir, 'ng_transform_wasm_bg.wasm');

let hasWasmBindgen = false;
try {
  execFileSync('wasm-bindgen', ['--version'], { stdio: 'ignore' });
  hasWasmBindgen = true;
} catch {
  hasWasmBindgen = false;
}

if (
  (process.env['NGRSC_USE_BAZEL'] === '1' || !hasWasmBindgen) &&
  existsSync(bazelWasmJs) &&
  existsSync(bazelWasmBin)
) {
  copyFileSync(bazelWasmJs, join(output, 'ng_transform_wasm.cjs'));
  copyFileSync(bazelWasmBin, join(output, 'ng_transform_wasm_bg.wasm'));
} else {
  // The crate declares no cdylib target (Bazel's rust_shared_library adds it)
  run(
    'cargo',
    [
      'rustc',
      '--release',
      '--locked',
      '--target',
      'wasm32-unknown-unknown',
      '-p',
      'ng-transform',
      '--lib',
      '--crate-type',
      'cdylib',
    ],
    source,
  );
  const bindgen = mkdtempSync(join(tmpdir(), 'ngrsc-wasm-'));
  run('wasm-bindgen', [
    '--target',
    'nodejs',
    '--no-typescript',
    '--out-name',
    'ng_transform_wasm',
    '--out-dir',
    bindgen,
    join(source, 'target/wasm32-unknown-unknown/release/ng_transform.wasm'),
  ]);
  // The glue is CommonJS; the workspace is "type": "module"
  copyFileSync(
    join(bindgen, 'ng_transform_wasm.js'),
    join(output, 'ng_transform_wasm.cjs'),
  );
  copyFileSync(
    join(bindgen, 'ng_transform_wasm_bg.wasm'),
    join(output, 'ng_transform_wasm_bg.wasm'),
  );
}

// Transpile the zero-dependency JS compiler wrapper modules from the checkout.
const compilerModules = [
  'analyzer_wasm',
  'compiler_loader',
  'compiler_options',
  'compiler_wasm',
  'error_code',
  'types',
  'wasm_host_fs',
];
const preprocessorSrc = join(source, 'packages/compiler-cli/preprocessor/src');
for (const name of compilerModules) {
  const tsPath = join(preprocessorSrc, `${name}.ts`);
  const code = readFileSync(tsPath, 'utf-8');
  const transpiled = await transformWithOxc(code, tsPath, { lang: 'ts' });
  writeFileSync(join(srcOutput, `${name}.js`), transpiled.code);
}

const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: source,
  encoding: 'utf-8',
}).trim();
writeFileSync(
  join(output, 'build.json'),
  `${JSON.stringify({ revision }, null, 2)}\n`,
);
console.log(`ng-transform ${revision} prepared in ${output}`);
