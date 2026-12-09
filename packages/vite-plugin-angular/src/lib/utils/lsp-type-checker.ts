import { spawn, type ChildProcessByStdio } from 'node:child_process';
import { createRequire } from 'node:module';
import { basename, dirname, resolve } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import type {
  TypeCheckerBackend,
  TypeCheckerDiagnostic,
  TypeCheckerFactory,
  TypeCheckerFileChangeEvent,
  TypeCheckerOption,
} from './type-checker.js';

type LspTypeCheckerOption = Exclude<TypeCheckerOption, TypeCheckerFactory>;

interface LspDiagnostic {
  range: { start: { line: number; character: number } };
  severity?: number;
  code?: number | string;
  message: string;
}

interface TypeCheckerCommand {
  command: string;
  args: string[];
}

const LSP_ARGS = ['--lsp', '--stdio'];

const BATCH_SIZE = 32;
const SHUTDOWN_TIMEOUT_MS = 1_000;
const FILE_CHANGE_TYPES = { create: 1, update: 2, delete: 3 } as const;
const SEVERITIES = ['error', 'warning', 'info', 'hint'] as const;

function resolveTsgoBinary(tsconfig: string): string {
  if (process.env['TSNATIVE_BINARY_PATH'])
    return process.env['TSNATIVE_BINARY_PATH'];
  const ext = process.platform === 'win32' ? '.exe' : '';
  const candidates = [
    {
      parent: 'typescript/package.json',
      platform: `@typescript/typescript-${process.platform}-${process.arch}/package.json`,
      bin: `tsc${ext}`,
    },
    {
      parent: '@typescript/native-preview/package.json',
      platform: `@typescript/native-preview-${process.platform}-${process.arch}/package.json`,
      bin: `tsgo${ext}`,
    },
  ];
  for (const base of [tsconfig, import.meta.url]) {
    const req = createRequire(base);
    for (const candidate of candidates) {
      try {
        const parentPkg = req.resolve(candidate.parent);
        const platformPkg = createRequire(parentPkg).resolve(
          candidate.platform,
        );
        return resolve(dirname(platformPkg), 'lib', candidate.bin);
      } catch {
        // try next candidate
      }
    }
  }
  throw new Error(
    'disableTypeChecking: false requires TypeScript 7 (typescript@^7.0.0), @typescript/native-preview, or TSNATIVE_BINARY_PATH.',
  );
}

// Run tsrs through its launcher, which selects the platform binary.
function resolveTsrs(tsconfig: string): TypeCheckerCommand {
  for (const base of [tsconfig, import.meta.url]) {
    try {
      const pkg = createRequire(base).resolve('tsrs/package.json');
      return {
        command: process.execPath,
        args: [resolve(dirname(pkg), 'bin', 'tsrs'), ...LSP_ARGS],
      };
    } catch {
      // try next base
    }
  }
  throw new Error("typeChecker: 'tsrs' requires the tsrs package.");
}

export function resolveTypeChecker(
  tsconfig: string,
  option: LspTypeCheckerOption,
): TypeCheckerCommand {
  if (typeof option === 'object') {
    return { command: option.command, args: option.args ?? LSP_ARGS };
  }
  if (option === 'tsrs') return resolveTsrs(tsconfig);
  return { command: resolveTsgoBinary(tsconfig), args: LSP_ARGS };
}

export async function createLspTypeChecker(
  tsconfig: string,
  option: LspTypeCheckerOption,
): Promise<TypeCheckerBackend> {
  const checker = new LspTypeChecker(tsconfig, option);
  try {
    await checker.ready;
    return checker;
  } catch (error) {
    await checker.close();
    throw error;
  }
}

class LspTypeChecker implements TypeCheckerBackend {
  private readonly proc: ChildProcessByStdio<Writable, Readable, null>;
  private readonly exited: Promise<void>;
  private seq = 1;
  private pending = new Map<
    number,
    { resolve: (value: any) => void; reject: (error: Error) => void }
  >();
  private versions = new Map<string, number>();
  private updates = 0;
  private buffer = Buffer.alloc(0);
  private exitError: Error | undefined;
  readonly ready: Promise<void>;

  constructor(tsconfig: string, option: LspTypeCheckerOption) {
    const cwd = dirname(tsconfig);
    const { command, args } = resolveTypeChecker(tsconfig, option);
    this.proc = spawn(command, args, {
      cwd,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    this.exited = new Promise((done) => {
      const finish = () => done();
      this.proc.once('exit', finish);
      // A failed spawn emits close without exit.
      this.proc.once('close', finish);
    });
    this.proc.stdout.on('data', (chunk: Buffer) => this.onData(chunk));
    const fail = (error: Error) => {
      this.exitError ??= error;
      for (const { reject } of this.pending.values()) reject(this.exitError);
      this.pending.clear();
    };
    this.proc.on('error', fail);
    this.proc.stdin.on('error', fail);
    this.proc.on('exit', (code) =>
      fail(new Error(`type checker exited with code ${code}`)),
    );
    const configFileName = basename(tsconfig);
    const rootUri = pathToFileURL(cwd).href;
    this.ready = this.request('initialize', {
      processId: process.pid,
      rootUri,
      capabilities: { textDocument: { diagnostic: {} } },
      workspaceFolders: [{ uri: rootUri, name: 'root' }],
      ...(configFileName !== 'tsconfig.json' && {
        initializationOptions: {
          userPreferences: { customConfigFileName: configFileName },
        },
      }),
    }).then(() => this.notify('initialized', {}));
  }

  private onData(chunk: Buffer) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (true) {
      const headerEnd = this.buffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) break;
      const match = /Content-Length: (\d+)/i.exec(
        this.buffer.subarray(0, headerEnd).toString('utf8'),
      );
      if (!match) break;
      const bodyStart = headerEnd + 4;
      const bodyEnd = bodyStart + Number(match[1]);
      if (this.buffer.length < bodyEnd) break;
      const msg = JSON.parse(
        this.buffer.subarray(bodyStart, bodyEnd).toString('utf8'),
      );
      this.buffer = this.buffer.subarray(bodyEnd);
      if (msg.id !== undefined && msg.method !== undefined) {
        this.send({ jsonrpc: '2.0', id: msg.id, result: null });
      } else if (msg.id !== undefined && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message));
        else entry.resolve(msg.result);
      }
    }
  }

  private send(payload: unknown) {
    const json = JSON.stringify(payload);
    this.proc.stdin.write(
      `Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}`,
    );
  }

  private notify(method: string, params: unknown) {
    this.send({ jsonrpc: '2.0', method, params });
  }

  private request(method: string, params: unknown): Promise<any> {
    if (this.exitError) return Promise.reject(this.exitError);
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.send({ jsonrpc: '2.0', id, method, params });
    });
  }

  async updateDocument(filePath: string, text: string) {
    const uri = pathToFileURL(filePath).href;
    if (!this.versions.has(uri)) {
      // tsgo 7.0.0-dev.20260412 ignores didOpen text once other documents are open
      this.versions.set(uri, 1);
      this.notify('textDocument/didOpen', {
        textDocument: { uri, languageId: 'typescript', version: 1, text },
      });
    }
    const version = this.versions.get(uri)! + 1;
    this.versions.set(uri, version);
    this.notify('textDocument/didChange', {
      textDocument: { uri, version },
      contentChanges: [{ text }],
    });
    // Give the language server time to process large bursts of overlay changes.
    if (++this.updates % BATCH_SIZE === 0) {
      await new Promise<void>((done) => setTimeout(done, 5));
    }
  }

  closeDocument(filePath: string) {
    const uri = pathToFileURL(filePath).href;
    if (this.versions.delete(uri)) {
      this.notify('textDocument/didClose', { textDocument: { uri } });
    }
  }

  notifyFileChanged(filePath: string, event: TypeCheckerFileChangeEvent) {
    this.notify('workspace/didChangeWatchedFiles', {
      changes: [
        { uri: pathToFileURL(filePath).href, type: FILE_CHANGE_TYPES[event] },
      ],
    });
  }

  private async pullDiagnostics(
    filePath: string,
  ): Promise<TypeCheckerDiagnostic[]> {
    const report = await this.request('textDocument/diagnostic', {
      textDocument: { uri: pathToFileURL(filePath).href },
    });
    return ((report?.items ?? []) as LspDiagnostic[]).map((item) => ({
      ...item.range.start,
      code: item.code ?? 'undefined',
      message: item.message,
      // The LSP checker has historically only reported explicit errors.
      severity: SEVERITIES[(item.severity ?? 0) - 1] ?? 'info',
    }));
  }

  async getDiagnostics(filePaths: readonly string[]) {
    this.updates = 0;
    const diagnostics = new Map<string, readonly TypeCheckerDiagnostic[]>();
    if (filePaths.length === 0) return diagnostics;

    // The first pull lets the server initialize its project before parallel pulls.
    diagnostics.set(filePaths[0], await this.pullDiagnostics(filePaths[0]));
    for (let i = 1; i < filePaths.length; i += BATCH_SIZE) {
      const batch = filePaths.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map((filePath) => this.pullDiagnostics(filePath)),
      );
      for (const [index, result] of results.entries()) {
        if (result.status === 'rejected') throw result.reason;
        diagnostics.set(batch[index], result.value);
      }
    }
    return diagnostics;
  }

  async close(): Promise<void> {
    this.proc.kill();
    const timeout = setTimeout(
      () => this.proc.kill('SIGKILL'),
      SHUTDOWN_TIMEOUT_MS,
    );
    try {
      await this.exited;
    } finally {
      clearTimeout(timeout);
    }
  }
}
