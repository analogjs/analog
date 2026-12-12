// Builds ng-transform's WebAssembly compiler and the `createCompiler` loader from
// a checkout of https://github.com/alxhub/angular/tree/full-send into ./dist.
//
//   NGRSC_SOURCE=/absolute/path/to/angular node tools/ngp-full-send/prepare.mjs
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'rolldown';

const source = process.env['NGRSC_SOURCE'];
if (!source) throw new Error('Set NGRSC_SOURCE to a full-send checkout.');
const output = new URL('./dist/', import.meta.url).pathname;
const run = (command, args, cwd) =>
  execFileSync(command, args, { cwd, stdio: 'inherit' });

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
  '--out-dir',
  bindgen,
  join(source, 'target/wasm32-unknown-unknown/release/ng_transform.wasm'),
]);
mkdirSync(output, { recursive: true });
// The glue is CommonJS; the workspace is "type": "module"
copyFileSync(
  join(bindgen, 'ng_transform.js'),
  join(output, 'ng_transform.cjs'),
);
copyFileSync(
  join(bindgen, 'ng_transform_bg.wasm'),
  join(output, 'ng_transform_bg.wasm'),
);
// `createCompiler` from `@angular/compiler-cli/preprocessor`, without Bazel
await build({
  input: join(
    source,
    'packages/compiler-cli/preprocessor/src/compiler_loader.ts',
  ),
  platform: 'node',
  output: {
    file: join(output, 'compiler.mjs'),
    format: 'esm',
    codeSplitting: false,
  },
});
const revision = execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: source,
  encoding: 'utf-8',
}).trim();
writeFileSync(
  join(output, 'build.json'),
  `${JSON.stringify({ revision }, null, 2)}\n`,
);
console.log(`ng-transform ${revision} prepared in ${output}`);
