import { resolve } from 'node:path';
import { expect, it, vi } from 'vitest';
import type { TypeCheckerBackend, TypeCheckerDiagnostic } from '../../index.js';
import { NgpTypeChecker } from './ngp-type-checker.js';

const tsconfig = resolve('tsconfig.json');
const host = resolve('host.ts');
const component = resolve('component.ts');
const dependency = resolve('dependency.ts');
const extra = resolve('untransformed.ts');

it.each([undefined, false])(
  'reports source, template and whole-program diagnostics (relocateTcb: %s)',
  async (relocateTcb) => {
    const source = "export class Component {}\nconst value: number = 'text';";
    const tcb = `${source}\n/*tcb1*/\nfunction _tcb1(this: Component) {\n  (this).missing /*0,5*/;\n  const unused = 0;\n}\n`;
    const documents = new Map<string, string>();
    const getDiagnostics = vi.fn(async (paths: readonly string[]) => {
      const diagnostics = new Map<string, TypeCheckerDiagnostic[]>();
      for (const path of paths) {
        const items: TypeCheckerDiagnostic[] = [];
        const lines = (
          documents.get(path) ?? (path === component ? source : '')
        ).split('\n');
        for (const [line, text] of lines.entries()) {
          if (text.includes('missing')) {
            items.push({
              line,
              character: text.indexOf('missing'),
              code: 2339,
              message: 'Missing property',
            });
          }
          if (text.includes('const value')) {
            items.push({
              line,
              character: 6,
              code: 2322,
              message: 'Invalid assignment',
            });
          }
          if (text.includes('const unused')) {
            items.push({
              line,
              character: 8,
              code: 6133,
              message: 'Unused name',
            });
          }
        }
        diagnostics.set(path.replaceAll('\\', '/'), items);
      }
      diagnostics.set(extra, [
        { line: 3, character: 7, code: 2304, message: 'Unknown name' },
        {
          line: 5,
          character: 0,
          code: 6133,
          message: 'Unused name',
          severity: 'warning',
        },
      ]);
      return diagnostics;
    });
    const checker = new NgpTypeChecker(tsconfig, () => ({
      relocateTcb,
      updateDocument(path, text) {
        documents.set(path, text);
      },
      closeDocument: vi.fn(),
      getDiagnostics,
      close: vi.fn(),
    }));

    checker.queueFile(host, 'export class Host {}');
    checker.queueFile(component, source, tcb);
    const errors = await checker.flushQueue();
    await checker.close();

    expect(getDiagnostics).toHaveBeenCalledExactlyOnceWith([host, component]);
    expect(documents.get(relocateTcb === false ? component : host)).toContain(
      '(this).missing',
    );
    expect(documents.has(relocateTcb === false ? host : component)).toBe(false);
    expect(errors).toHaveLength(3);
    expect(errors).toEqual(
      expect.arrayContaining([
        `${component}:1:1 - error TS2339: Missing property`,
        `${component}:2:7 - error TS2322: Invalid assignment`,
        `${extra}:4:8 - error TS2304: Unknown name`,
      ]),
    );
  },
);

it('reports only source diagnostics from a template overlay retained from another build batch', async () => {
  const source = "export class Component {}\nconst value: number = 'text';";
  const tcb = `${source}\n/*tcb1*/\nfunction _tcb1(this: Component) {\n  this.missing;\n}\n`;
  const documents = new Map<string, string>();
  const checker = new NgpTypeChecker(tsconfig, () => ({
    updateDocument(path, text) {
      documents.set(path, text);
    },
    closeDocument(path) {
      documents.delete(path);
    },
    async getDiagnostics() {
      const lines = documents.get(component)?.split('\n');
      const generatedLine = lines?.findIndex((line) =>
        line.includes('missing'),
      );
      const items: TypeCheckerDiagnostic[] = [
        { line: 1, character: 6, code: 2322, message: 'Invalid assignment' },
      ];
      if (generatedLine !== undefined && generatedLine >= 0) {
        items.push({
          line: generatedLine,
          character: 7,
          code: 2339,
          message: 'Missing property',
        });
      } else {
        items.push({
          line: 8,
          character: 0,
          code: 2304,
          message: 'Error on disk',
        });
      }
      return new Map([[component, items]]);
    },
    close: vi.fn(),
  }));

  const sourceError = `${component}:2:7 - error TS2322: Invalid assignment`;
  checker.queueFile(component, source, tcb);
  expect(await checker.flushQueue()).toEqual([
    sourceError,
    `${component} (template): error TS2339: Missing property`,
  ]);

  checker.queueFile(host, 'export class Host {}');
  expect(await checker.flushQueue()).toEqual([sourceError]);

  await checker.notifyFileChanged(component, 'update');
  checker.queueFile(host, 'export class Host {}');
  expect(await checker.flushQueue()).toEqual([
    sourceError,
    `${component}:9:1 - error TS2304: Error on disk`,
  ]);
  await checker.close();
});

it('serializes flushes, notifications and close while preserving each overlay snapshot', async () => {
  const factoryReady = Promise.withResolvers<TypeCheckerBackend>();
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const events: string[] = [];
  const inMemory = new Map([[dependency, 'first overlay']]);
  const documents = new Map<string, string>();
  const factory = vi.fn(() => factoryReady.promise);
  const checker = new NgpTypeChecker(tsconfig, factory, {
    inMemoryFiles: () => inMemory,
    mapLocation: (location) => location,
  });
  checker.queueFile(host, 'first source');
  const firstFlush = checker.flushQueue(true);
  checker.queueFile(component, 'second source');
  inMemory.set(dependency, 'second overlay');
  const fileChange = checker.notifyFileChanged(host, 'update');
  const secondFlush = checker.flushQueue(true);
  const close = checker.close();
  const closeAgain = checker.close();

  factoryReady.resolve({
    async updateDocument(path, text) {
      await Promise.resolve();
      documents.set(path, text);
      events.push(`open ${text}`);
    },
    async closeDocument(path) {
      await Promise.resolve();
      events.push(`close ${documents.get(path)}`);
      documents.delete(path);
    },
    notifyFileChanged(path, event) {
      events.push(`${event} ${documents.has(path) ? 'overlay' : 'disk'}`);
    },
    async getDiagnostics([path]) {
      events.push(
        `check ${documents.get(path)} with ${documents.get(dependency)}`,
      );
      if (path === host) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
        throw new Error('First check failed');
      }
      return new Map();
    },
    close() {
      events.push('close backend');
    },
  });

  await firstCheckStarted.promise;
  const eventsDuringFirstCheck = events.slice();
  firstCheck.resolve();
  await expect(firstFlush).rejects.toThrow('First check failed');
  await Promise.all([fileChange, secondFlush, close, closeAgain]);

  expect(eventsDuringFirstCheck).toEqual([
    'open first overlay',
    'open first source',
    'check first source with first overlay',
  ]);
  expect(factory).toHaveBeenCalledExactlyOnceWith({ tsconfig });
  expect(events.slice(3)).toEqual([
    'close first source',
    'update disk',
    'open second overlay',
    'open second source',
    'check second source with second overlay',
    'close backend',
  ]);
});

it('batches files checked during an earlier check and reports each its own errors', async () => {
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const checked: string[][] = [];
  const checker = new NgpTypeChecker(tsconfig, () => ({
    updateDocument: vi.fn(),
    closeDocument: vi.fn(),
    async getDiagnostics(paths) {
      checked.push([...paths]);
      if (paths.includes(host)) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
      }
      return new Map(
        paths
          .filter((path) => path === component)
          .map((path) => [
            path,
            [{ line: 0, character: 0, code: 2322, message: 'Invalid' }],
          ]),
      );
    },
    close: vi.fn(),
  }));

  const hostErrors = checker.checkFile(host, 'host source');
  await firstCheckStarted.promise;
  const componentErrors = checker.checkFile(component, 'component source');
  const dependencyErrors = checker.checkFile(dependency, 'dependency source');
  firstCheck.resolve();

  await expect(hostErrors).resolves.toEqual([]);
  await expect(componentErrors).resolves.toEqual([
    `${component}:1:1 - error TS2322: Invalid`,
  ]);
  await expect(dependencyErrors).resolves.toEqual([]);
  expect(checked).toEqual([[host], [component, dependency]]);
  await checker.close();
});

it('checks a file joined after a disk change behind that change, still batched', async () => {
  const extra = resolve('extra.ts');
  const gates = new Map(
    [host, component].map((path) => [
      path,
      {
        started: Promise.withResolvers<void>(),
        release: Promise.withResolvers<void>(),
      },
    ]),
  );
  const events: string[] = [];
  const checker = new NgpTypeChecker(tsconfig, () => ({
    updateDocument: vi.fn(),
    closeDocument: vi.fn(),
    notifyFileChanged(path, event) {
      events.push(`${event} ${path}`);
    },
    async getDiagnostics(paths) {
      events.push(`check ${paths.join(' ')}`);
      const gate = gates.get(paths[0]);
      gate?.started.resolve();
      await gate?.release.promise;
      return new Map();
    },
    close: vi.fn(),
  }));

  const results = [checker.checkFile(host, 'host source')];
  await gates.get(host)?.started.promise;
  results.push(checker.checkFile(component, 'component source'));
  results.push(checker.notifyFileChanged(dependency, 'create').then(() => []));
  results.push(checker.checkFile(dependency, 'dependency source'));
  gates.get(host)?.release.resolve();
  await gates.get(component)?.started.promise;
  results.push(checker.checkFile(extra, 'extra source'));
  gates.get(component)?.release.resolve();
  await Promise.all(results);

  expect(events).toEqual([
    `check ${host}`,
    `check ${component}`,
    `create ${dependency}`,
    `check ${dependency} ${extra}`,
  ]);
  await checker.close();
});

it('fails only the batched file whose update fails', async () => {
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const updated: string[] = [];
  const checker = new NgpTypeChecker(tsconfig, () => ({
    async updateDocument(path) {
      updated.push(path);
      if (path === dependency) throw new Error('update failed');
    },
    closeDocument: vi.fn(),
    async getDiagnostics(paths) {
      if (paths.includes(host)) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
      }
      return new Map();
    },
    close: vi.fn(),
  }));

  const hostErrors = checker.checkFile(host, 'host source');
  await firstCheckStarted.promise;
  const componentErrors = checker.checkFile(component, 'component source');
  const dependencyErrors = checker.checkFile(dependency, 'dependency source');
  firstCheck.resolve();

  await expect(hostErrors).resolves.toEqual([]);
  await expect(componentErrors).resolves.toEqual([]);
  await expect(dependencyErrors).rejects.toThrow('update failed');
  // One round: the failure is the dependency's alone, so no file is synced twice.
  expect(updated).toEqual([host, component, dependency]);
  await checker.close();
});

it('checks each file alone after a batch failure no one file caused', async () => {
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const checker = new NgpTypeChecker(tsconfig, () => ({
    updateDocument: vi.fn(),
    closeDocument: vi.fn(),
    async getDiagnostics(paths) {
      if (paths.length > 1) throw new Error('batch failed');
      if (paths.includes(host)) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
      }
      return new Map(
        paths
          .filter((path) => path === component)
          .map((path) => [
            path,
            [{ line: 0, character: 0, code: 2322, message: 'Invalid' }],
          ]),
      );
    },
    close: vi.fn(),
  }));

  const hostErrors = checker.checkFile(host, 'host source');
  await firstCheckStarted.promise;
  const componentErrors = checker.checkFile(component, 'component source');
  const dependencyErrors = checker.checkFile(dependency, 'dependency source');
  firstCheck.resolve();

  await expect(hostErrors).resolves.toEqual([]);
  await expect(componentErrors).resolves.toEqual([
    `${component}:1:1 - error TS2322: Invalid`,
  ]);
  await expect(dependencyErrors).resolves.toEqual([]);
  await checker.close();
});

it('does not retry a failed batch with text a disk change superseded', async () => {
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const events: string[] = [];
  const checker = new NgpTypeChecker(tsconfig, () => ({
    async updateDocument(path, content) {
      events.push(`update ${path} ${content}`);
    },
    closeDocument: vi.fn(),
    notifyFileChanged(path, event) {
      events.push(`${event} ${path}`);
    },
    async getDiagnostics(paths) {
      if (paths.includes(dependency)) throw new Error('diagnostics failed');
      if (paths.includes(host)) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
      }
      return new Map();
    },
    close: vi.fn(),
  }));

  const hostErrors = checker.checkFile(host, 'host source');
  await firstCheckStarted.promise;
  const componentErrors = checker.checkFile(component, 'old source');
  const dependencyErrors = checker.checkFile(dependency, 'dependency source');
  const fileChange = checker.notifyFileChanged(component, 'delete');
  firstCheck.resolve();

  await expect(hostErrors).resolves.toEqual([]);
  await expect(componentErrors).rejects.toThrow('diagnostics failed');
  await expect(dependencyErrors).rejects.toThrow('diagnostics failed');
  await fileChange;
  const deleted = events.indexOf(`delete ${component}`);
  expect(deleted).toBeGreaterThan(-1);
  expect(events.slice(deleted)).not.toContain(`update ${component} old source`);
  await checker.close();
});

it('keeps a file update failure from a batch-mate whose text was superseded', async () => {
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const checker = new NgpTypeChecker(tsconfig, () => ({
    async updateDocument(path) {
      if (path === dependency) throw new Error('update failed');
    },
    closeDocument: vi.fn(),
    async getDiagnostics(paths) {
      if (paths.includes(host)) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
      }
      return new Map();
    },
    close: vi.fn(),
  }));

  const hostErrors = checker.checkFile(host, 'host source');
  await firstCheckStarted.promise;
  const firstComponentErrors = checker.checkFile(component, 'first source');
  const dependencyErrors = checker.checkFile(dependency, 'dependency source');
  const laterComponentErrors = checker.checkFile(component, 'later source');
  firstCheck.resolve();

  await expect(hostErrors).resolves.toEqual([]);
  await expect(firstComponentErrors).resolves.toEqual([]);
  await expect(dependencyErrors).rejects.toThrow('update failed');
  await expect(laterComponentErrors).resolves.toEqual([]);
  await checker.close();
});

it('checks each call for a waiting file against the text it submitted', async () => {
  const firstCheck = Promise.withResolvers<void>();
  const firstCheckStarted = Promise.withResolvers<void>();
  const text = new Map<string, string>();
  const checked: string[] = [];
  const checker = new NgpTypeChecker(tsconfig, () => ({
    async updateDocument(path, content) {
      text.set(path, content);
    },
    closeDocument: vi.fn(),
    async getDiagnostics(paths) {
      checked.push(...paths.map((path) => text.get(path) ?? ''));
      if (paths.includes(host)) {
        firstCheckStarted.resolve();
        await firstCheck.promise;
      }
      return new Map(
        paths
          .filter((path) => text.get(path) === 'invalid source')
          .map((path) => [
            path,
            [{ line: 0, character: 0, code: 2322, message: 'Invalid' }],
          ]),
      );
    },
    close: vi.fn(),
  }));

  const hostErrors = checker.checkFile(host, 'host source');
  await firstCheckStarted.promise;
  const validErrors = checker.checkFile(component, 'valid source');
  const sameErrors = checker.checkFile(component, 'valid source');
  const invalidErrors = checker.checkFile(component, 'invalid source');
  firstCheck.resolve();

  await expect(hostErrors).resolves.toEqual([]);
  await expect(validErrors).resolves.toEqual([]);
  await expect(sameErrors).resolves.toEqual([]);
  await expect(invalidErrors).resolves.toEqual([
    `${component}:1:1 - error TS2322: Invalid`,
  ]);
  expect(checked).toEqual(['host source', 'valid source', 'invalid source']);
  await checker.close();
});

it('closes a changed overlay even without a disk notification hook', async () => {
  const closeDocument = vi.fn();
  const checker = new NgpTypeChecker(tsconfig, () => ({
    updateDocument: vi.fn(),
    closeDocument,
    async getDiagnostics() {
      return new Map();
    },
    close: vi.fn(),
  }));
  checker.queueFile(host, 'overlay');
  await checker.flushQueue(true);
  await checker.notifyFileChanged(host, 'delete');
  await checker.notifyFileChanged(host, 'create');
  await checker.close();

  expect(closeDocument).toHaveBeenCalledExactlyOnceWith(host);
});

it.each([false, true])(
  'discards a rejected overlay before notifying a disk change (first close rejects: %s)',
  async (closeRejects) => {
    const documents = new Map<string, string>();
    const closeDocument = vi.fn(async (path: string) => {
      documents.delete(path);
    });
    if (closeRejects) {
      closeDocument.mockRejectedValueOnce(new Error('Overlay close failed'));
    }
    const notifyFileChanged = vi.fn((path: string) => {
      expect(documents.has(path)).toBe(false);
    });
    const checker = new NgpTypeChecker(tsconfig, () => ({
      async updateDocument(path, text) {
        documents.set(path, text);
        if (path === dependency) throw new Error('Overlay update failed');
      },
      closeDocument,
      notifyFileChanged,
      async getDiagnostics() {
        expect(documents.has(dependency)).toBe(false);
        return new Map();
      },
      close: vi.fn(),
    }));

    checker.queueFile(dependency, 'stale overlay');
    await expect(checker.flushQueue(true)).rejects.toThrow(
      'Overlay update failed',
    );
    expect(documents.has(dependency)).toBe(closeRejects);
    await checker.notifyFileChanged(dependency, 'update');
    expect(notifyFileChanged).toHaveBeenCalledExactlyOnceWith(
      dependency,
      'update',
    );
    expect(closeDocument).toHaveBeenCalledTimes(closeRejects ? 2 : 1);
    checker.queueFile(host, 'import "./dependency";');
    await expect(checker.flushQueue(true)).resolves.toEqual([]);
    await checker.close();
  },
);
