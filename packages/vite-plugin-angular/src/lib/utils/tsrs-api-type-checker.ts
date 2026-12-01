import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { createFileSystemLayer } from 'tsrs/fs';
import type { Diagnostic, FileNotifications } from 'tsrs/proto';
import type { API, Snapshot } from 'tsrs/sync';
import {
  TypeChecker,
  type FileChangeType,
  type TypeCheckerDiagnostic,
  type TypeCheckerHost,
} from './type-checker.js';

async function loadTsrs(tsconfig: string) {
  for (const base of [tsconfig, import.meta.url]) {
    const require = createRequire(base);
    let sync: string;
    let fs: string;
    try {
      sync = require.resolve('tsrs/sync');
      fs = require.resolve('tsrs/fs');
    } catch {
      continue;
    }

    const [api, fileSystem]: [
      typeof import('tsrs/sync'),
      typeof import('tsrs/fs'),
    ] = await Promise.all([
      import(pathToFileURL(sync).href),
      import(pathToFileURL(fs).href),
    ]);
    return {
      api: new api.API({ cwd: dirname(tsconfig) }),
      createLayer: fileSystem.createFileSystemLayer,
    };
  }
  throw new Error(
    "typeChecker: 'tsrs-api' requires tsrs 0.20.0-ts7.1.0-beta or a newer release that exports tsrs/sync and tsrs/fs.",
  );
}

function flattenMessage(diagnostic: Diagnostic, depth = 0): string {
  let message = diagnostic.text;
  for (const child of diagnostic.messageChain ?? []) {
    message += '\n' + '  '.repeat(depth + 1) + flattenMessage(child, depth + 1);
  }
  return message;
}

// Translate TypeScript's warning, error, suggestion and message categories.
const LSP_SEVERITIES = [2, 1, 4, 3];
// Match tsrs LSP style-check severity. Some unnecessary-code diagnostics,
// including unused declaration groups, remain errors.
const LSP_STYLE_CHECK_CODES = new Set([
  6133, 6138, 6192, 6196, 7027, 7028, 7029, 7030,
]);

function toCheckerDiagnostic(diagnostic: Diagnostic): TypeCheckerDiagnostic {
  return {
    code: diagnostic.code,
    message: flattenMessage(diagnostic),
    severity:
      diagnostic.category === 1 && LSP_STYLE_CHECK_CODES.has(diagnostic.code)
        ? 2
        : (LSP_SEVERITIES[diagnostic.category] ?? 3),
    range: { start: diagnostic.startPosition ?? { line: 0, character: 0 } },
  };
}

export class TsrsApiTypeChecker extends TypeChecker {
  private readonly client: Promise<{
    api: API;
    createLayer: typeof createFileSystemLayer;
  }>;
  readonly ready: Promise<void>;

  private snapshot?: Snapshot;
  private readonly tsconfig: string;
  private readonly overlay = new Map<string, string>();
  private readonly changed = new Map<string, string>();
  private notifications: FileNotifications = {};
  private readonly removed = new Set<string>();
  private pendingFlush = Promise.resolve();

  constructor(tsconfig: string, host?: TypeCheckerHost) {
    super(host);
    this.tsconfig = resolve(tsconfig);
    this.client = loadTsrs(this.tsconfig);
    this.ready = this.client.then(() => {});
    this.ready.catch(() => {});
  }

  protected isDocumentOpen(filePath: string): boolean {
    return this.overlay.has(resolve(filePath));
  }

  updateDocument(filePath: string, text: string): void {
    const path = resolve(filePath);
    if (this.overlay.get(path) === text) return;
    this.removed.delete(path);
    this.overlay.set(path, text);
    this.changed.set(path, text);
  }

  protected closeDocument(filePath: string): void {
    const path = resolve(filePath);
    if (this.overlay.delete(path)) this.removed.add(path);
    this.changed.delete(path);
  }

  notifyFileChanged(filePath: string, type: FileChangeType): void {
    this.pendingFlush = this.pendingFlush.then(() => {
      this.closeDocument(filePath);
      const change =
        type === 1 ? 'created' : type === 2 ? 'changed' : 'deleted';
      (this.notifications[change] ??= []).push(resolve(filePath));
    });
  }

  // Keep the document overlays stable while their diagnostics are mapped.
  protected override runFlush(
    flush: () => Promise<string[]>,
  ): Promise<string[]> {
    const result = this.pendingFlush.then(flush);
    this.pendingFlush = result.then(
      () => {},
      () => {},
    );
    return result;
  }

  private replaceSnapshot(next: Snapshot): Snapshot {
    const previous = this.snapshot;
    this.snapshot = next;
    if (previous !== next) previous?.dispose();
    return next;
  }

  private currentSnapshot({
    api,
    createLayer,
  }: Awaited<typeof this.client>): Snapshot {
    if (
      this.snapshot &&
      this.removed.size === 0 &&
      this.changed.size === 0 &&
      Object.keys(this.notifications).length === 0
    ) {
      return this.snapshot;
    }

    // An update's layer retains files from the previous snapshot. Rebuild
    // when a closed document has no replacement overlay.
    const next =
      !this.snapshot || this.removed.size > 0
        ? api.createSnapshot({
            openProjects: [this.tsconfig],
            openFiles: [...this.overlay.keys()],
            fileSystem: createLayer([...this.overlay]),
            fileNotifications: this.notifications,
          })
        : this.snapshot.update({
            openFiles: [...this.changed.keys()],
            fileSystem: this.changed.size
              ? createLayer([...this.changed])
              : undefined,
            fileNotifications: this.notifications,
            // Refresh programs that depend on changed files before diagnostics.
            ensurePrograms: true,
          });

    this.changed.clear();
    this.notifications = {};
    this.removed.clear();
    return this.replaceSnapshot(next);
  }

  protected async diagnostics(
    filePath: string,
  ): Promise<TypeCheckerDiagnostic[]> {
    let snapshot = this.currentSnapshot(await this.client);
    let program = snapshot.getDefaultProjectForFile(filePath)?.program;
    if (!program) {
      // Files outside loaded projects need to be opened for the inferred project.
      snapshot = this.replaceSnapshot(
        snapshot.update({ openFiles: [filePath] }),
      );
      program = snapshot.getDefaultProjectForFile(filePath)?.program;
    }
    if (!program) return [];

    const options = program.getCompilerOptions();
    return [
      ...program.getSyntacticDiagnostics(filePath),
      ...program.getSemanticDiagnostics(filePath),
      ...(options.declaration || options.composite
        ? program.getDeclarationDiagnostics(filePath)
        : []),
    ].map(toCheckerDiagnostic);
  }

  close(): void {
    void this.pendingFlush
      .then(() => this.client)
      .then(({ api }) => api.close())
      .catch(() => {});
  }
}
