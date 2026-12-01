import { spawn, type ChildProcessByStdio } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';
import {
  TypeChecker,
  type FileChangeType,
  type TypeCheckerDiagnostic,
  type TypeCheckerHost,
  type TypeCheckerOption,
} from './type-checker.js';

export type LspTypeCheckerOption = Exclude<TypeCheckerOption, 'tsrs-api'>;

interface TypeCheckerCommand {
  command: string;
  args: string[];
}

const LSP_ARGS = ['--lsp', '--stdio'];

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

export class LspTypeChecker extends TypeChecker {
  protected override readonly documentUpdateDelay = 5;
  private proc: ChildProcessByStdio<Writable, Readable, null>;
  private seq = 1;
  private pending = new Map<
    number,
    { resolve: (value: any) => void; reject: (error: Error) => void }
  >();
  private versions = new Map<string, number>();
  private buffer = Buffer.alloc(0);
  private exitError: Error | undefined;
  readonly ready: Promise<void>;

  constructor(
    tsconfig: string,
    option: LspTypeCheckerOption = 'tsgo',
    host?: TypeCheckerHost,
  ) {
    super(host);
    const cwd = dirname(tsconfig);
    const { command, args } = resolveTypeChecker(tsconfig, option);
    this.proc = spawn(command, args, {
      cwd,
      stdio: ['pipe', 'pipe', 'ignore'],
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
    const rootUri = pathToFileURL(cwd).href;
    this.ready = this.request('initialize', {
      processId: process.pid,
      rootUri,
      capabilities: { textDocument: { diagnostic: {} } },
      workspaceFolders: [{ uri: rootUri, name: 'root' }],
    }).then(() => this.notify('initialized', {}));
    this.ready.catch(() => {});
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

  updateDocument(filePath: string, text: string): void {
    const uri = pathToFileURL(resolve(filePath)).href;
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
  }

  protected isDocumentOpen(filePath: string): boolean {
    return this.versions.has(pathToFileURL(resolve(filePath)).href);
  }

  protected closeDocument(filePath: string): void {
    const uri = pathToFileURL(resolve(filePath)).href;
    if (this.versions.delete(uri)) {
      this.notify('textDocument/didClose', { textDocument: { uri } });
    }
  }

  protected async diagnostics(
    filePath: string,
  ): Promise<TypeCheckerDiagnostic[]> {
    const diag = await this.request('textDocument/diagnostic', {
      textDocument: { uri: pathToFileURL(filePath).href },
    });
    return diag?.items ?? [];
  }

  /** Reports a change on disk; an open copy is closed so the checker rereads the file. */
  notifyFileChanged(filePath: string, type: FileChangeType): void {
    const uri = pathToFileURL(resolve(filePath)).href;
    const wasOpen = this.versions.delete(uri);
    this.ready.then(
      () => {
        if (wasOpen)
          this.notify('textDocument/didClose', { textDocument: { uri } });
        this.notify('workspace/didChangeWatchedFiles', {
          changes: [{ uri, type }],
        });
      },
      () => {},
    );
  }

  close(): void {
    this.proc.kill();
  }
}
