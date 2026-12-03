export type TypeCheckerFileChangeEvent = 'create' | 'update' | 'delete';

export interface TypeCheckerDiagnostic {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 character offset. */
  character: number;
  code: number | string;
  message: string;
  /** Defaults to `'error'`. */
  severity?: 'error' | 'warning' | 'info' | 'hint';
}

export interface TypeCheckerContext {
  /** Resolved path to the project's TypeScript configuration. */
  tsconfig: string;
}

/**
 * NGP serializes all calls to a backend. All document updates and closes
 * before `getDiagnostics` are visible to that batch.
 * File paths passed to the backend are resolved absolute paths.
 */
export interface TypeCheckerBackend {
  /** Set to `false` to keep each template check block in its own file. Defaults to `true`. */
  relocateTcb?: boolean;
  updateDocument(filePath: string, text: string): void | Promise<void>;
  /** Discard an overlay if present, including after a failed update. */
  closeDocument(filePath: string): void | Promise<void>;
  notifyFileChanged?(
    filePath: string,
    event: TypeCheckerFileChangeEvent,
  ): void | Promise<void>;
  /**
   * Return diagnostics keyed by the supplied paths. During Vite builds,
   * additional resolved paths report plain source diagnostics from the program.
   * Dev transforms report diagnostics for the requested files.
   */
  getDiagnostics(
    filePaths: readonly string[],
  ): Promise<ReadonlyMap<string, readonly TypeCheckerDiagnostic[]>>;
  close(): void | Promise<void>;
}

export type TypeCheckerFactory = (
  context: TypeCheckerContext,
) => TypeCheckerBackend | Promise<TypeCheckerBackend>;

export type TypeCheckerOption =
  | 'tsgo'
  | 'tsrs'
  | { command: string; args?: string[] }
  | TypeCheckerFactory;
