// Compiles a tsconfig with the bundled hybrid NGP and with the full Rust backend
// (./api.mjs), then compares each file's compiled code (types stripped) and the
// HMR update module of each component.
//
//   node tools/ngp-full-send/compare.mjs apps/analog-app/tsconfig.app.json [--diff]
import * as compilerCli from '@angular/compiler-cli';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { transformWithOxc } from 'vite';
import * as rust from './api.mjs';
import { createNgpHostFs } from '../../packages/vite-plugin-angular/dist/src/lib/utils/ngp-host-fs.js';

const tsconfig = resolve(process.argv[2]);
const showDiff = process.argv.includes('--diff');
const bundled = new URL(
  '../../packages/vite-plugin-angular/ngp/',
  import.meta.url,
);
const hybrid = await import(new URL('api.mjs', bundled).href);
const options = compilerCli.readConfiguration(tsconfig).options;

async function compile(api, analyzerOptions) {
  const analyzer = await api.createAnalyzer(tsconfig, {
    ...analyzerOptions,
    enableHmr: true,
    hostFs: createNgpHostFs(),
  });
  const compiler = new api.HybridCompiler(analyzer, {
    ...options,
    optimize: true,
    enableHmr: true,
    tcbConfig: api.buildTypeCheckingConfig(options),
  });
  const files = new Map();
  const start = performance.now();
  for await (const chunk of compiler.analyzeOptimized()) {
    const context = await compiler.prepareChunk(chunk);
    for (const file of chunk.files) {
      const content = await analyzer.getFileContent(file.filePath);
      const process = (target) =>
        target.processFile.length >= 5
          ? target.processFile(file.filePath, content, undefined, file, context)
          : target.processFile(file.filePath, content, file, context);
      const result = await process(compiler);
      const hmr = {};
      for (const { className, component } of file.classes ?? []) {
        if (!component || !className) continue;
        const target = Object.assign(
          Object.create(Object.getPrototypeOf(compiler)),
          compiler,
          { hmrUpdateTarget: className, reuseProcessedFiles: false },
        );
        hmr[className] = (await process(target)).hmrUpdateModule ?? null;
      }
      files.set(file.filePath, {
        code: result.magicString.toString(),
        diagnostics: [
          ...(file.diagnostics ?? []),
          ...(result.diagnostics ?? []),
        ],
        hmr,
      });
    }
  }
  const ms = performance.now() - start;
  analyzer.close();
  return { files, ms };
}

async function js(code, path) {
  if (code == null) return null;
  return (
    await transformWithOxc(code, path, {
      lang: path.endsWith('x') ? 'tsx' : 'ts',
    })
  ).code;
}

const h = await compile(hybrid, {
  backend: 'wasm',
  wasmBinding: new URL('ng_analyze.cjs', bundled).pathname,
});
const r = await compile(rust, {});

let same = 0;
const differs = [];
for (const path of new Set([...h.files.keys(), ...r.files.keys()])) {
  const a = h.files.get(path);
  const b = r.files.get(path);
  if (!a || !b) {
    differs.push(`${path}: only in ${a ? 'hybrid' : 'rust'}`);
    continue;
  }
  const [ja, jb] = await Promise.all([js(a.code, path), js(b.code, path)]);
  const issues = [];
  if (ja !== jb) issues.push('code');
  const errors = (f) => f.diagnostics.filter((d) => d.category === 1).length;
  if (errors(a) !== errors(b)) {
    issues.push(`errors ${errors(a)} vs ${errors(b)}`);
  }
  for (const cls of new Set([...Object.keys(a.hmr), ...Object.keys(b.hmr)])) {
    const [ha, hb] = await Promise.all([
      js(a.hmr[cls], path),
      js(b.hmr[cls], path),
    ]);
    if (ha !== hb) issues.push(`hmr ${cls} (${!!ha} vs ${!!hb})`);
  }
  if (issues.length) {
    differs.push(`${path}: ${issues.join(', ')}`);
    if (showDiff && ja !== jb) {
      const dir = mkdtempSync(join(tmpdir(), 'ngrsc-compare-'));
      writeFileSync(join(dir, 'hybrid.js'), ja);
      writeFileSync(join(dir, 'rust.js'), jb);
      console.log(
        spawnSync('diff', ['-u', 'hybrid.js', 'rust.js'], {
          cwd: dir,
          encoding: 'utf-8',
        }).stdout,
      );
      rmSync(dir, { recursive: true });
    }
  } else {
    same++;
  }
}
console.log(
  JSON.stringify({
    tsconfig: process.argv[2],
    files: h.files.size,
    identical: same,
    hybridMs: Math.round(h.ms),
    rustMs: Math.round(r.ms),
  }),
);
for (const line of differs) console.log(`  ${line}`);
