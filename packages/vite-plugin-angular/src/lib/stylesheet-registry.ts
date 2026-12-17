import { createHash } from 'node:crypto';
import { dirname, normalize, resolve } from 'node:path';
import { normalizePath } from 'vite';
import {
  getComponentStyleWrapperId,
  isDirectComponentStyleSheet,
} from './encapsulation-plugin.js';
import type {
  StylePreprocessor,
  StylesheetDependency,
  StylesheetDiagnostic,
  StylesheetTransformResult,
  StylesheetTransformContext,
} from './style-preprocessor.js';
import { normalizeStylesheetTransformResult as normalizeTransformResult } from './style-preprocessor.js';

export interface AnalogStylesheetRecord {
  publicId: string;
  sourcePath?: string;
  ownerFile?: string;
  originalCode?: string;
  normalizedCode: string;
  dependencies?: StylesheetDependency[];
  diagnostics?: StylesheetDiagnostic[];
  tags?: string[];
}

export class AnalogStylesheetRegistry {
  private servedById = new Map<string, AnalogStylesheetRecord>();
  private servedAliasToId = new Map<string, string>();
  private externalRequestToSource = new Map<string, string>();
  /**
   * Maps a real source stylesheet path back to the generated public stylesheet
   * ids Analog serves for Angular. This is stable across requests and lets HMR
   * reason about "which virtual stylesheet came from this source file?"
   */
  private sourceToPublicIds = new Map<string, Set<string>>();
  private sourceToAliases = new Map<string, Set<string>>();
  private ownerToSources = new Map<string, Set<string>>();
  /**
   * Tracks the live request ids Vite/Angular have actually served for a source
   * stylesheet, including both `?direct&ngcomp=...` CSS modules and
   * `?ngcomp=...` JS wrapper modules. HMR must use these live request ids
   * because Angular component styles are no longer addressed by their original
   * file paths once externalized.
   */
  private sourceToRequestIds = new Map<string, Set<string>>();
  private sourceToDependencies = new Map<string, StylesheetDependency[]>();
  private sourceToDiagnostics = new Map<string, StylesheetDiagnostic[]>();
  private sourceToTags = new Map<string, string[]>();

  /**
   * Canonicalizes browser-facing stylesheet request ids so Vite timestamp
   * variants (`?t=...`) and path-shape variants (`abc.css?...` vs
   * `/abc.css?...`) all collapse onto one logical module identity.
   *
   * This is critical for Angular component stylesheet HMR because the browser
   * can keep both timestamped and non-timestamped requests alive for the same
   * externalized stylesheet. If Analog tracks them as distinct resources, HMR
   * can update one module while the browser continues rendering another stale
   * module for the same public stylesheet id.
   */
  private normalizeRequestId(requestId: string): string {
    const [rawPathname, rawSearch = ''] = requestId.split('?');
    const normalizedPathname = rawPathname.replace(/^\//, '');

    if (!rawSearch) {
      return normalizedPathname;
    }

    // Preserve bare query flags like `?direct&ngcomp=...` exactly. Using
    // URLSearchParams reserializes `direct` as `direct=`, which changes the
    // module identity and breaks Vite module-graph lookups for Angular's
    // externalized component stylesheet requests.
    const normalizedSearch = rawSearch
      .split('&')
      .filter((segment) => segment.length > 0)
      .filter((segment) => {
        const [key] = segment.split('=');
        return key !== 't';
      })
      .join('&');

    return normalizedSearch
      ? `${normalizedPathname}?${normalizedSearch}`
      : normalizedPathname;
  }

  get servedCount(): number {
    return this.servedById.size;
  }

  get externalCount(): number {
    return this.externalRequestToSource.size;
  }

  hasServed(requestId: string): boolean {
    return this.resolveServedRecord(requestId) !== undefined;
  }

  getServedContent(requestId: string): string | undefined {
    return this.resolveServedRecord(requestId)?.normalizedCode;
  }

  getServedSourcePath(requestId: string): string | undefined {
    return this.resolveServedRecord(requestId)?.sourcePath;
  }

  resolveExternalSource(requestId: string): string | undefined {
    const normalizedRequestId = this.normalizeRequestId(requestId);
    return this.externalRequestToSource.get(normalizedRequestId);
  }

  getPublicIdsForSource(sourcePath: string): string[] {
    return [...(this.sourceToPublicIds.get(sourcePath) ?? [])];
  }

  getRequestIdsForSource(sourcePath: string): string[] {
    return [...(this.sourceToRequestIds.get(sourcePath) ?? [])];
  }

  /** Synthetic inline stylesheet sources registered for a component file. */
  getSourcesForOwner(ownerFile: string): string[] {
    const normalizedOwner = normalizePath(normalize(ownerFile.split('?')[0]));
    return [...(this.ownerToSources.get(normalizedOwner) ?? [])];
  }

  getDependenciesForSource(sourcePath: string): StylesheetDependency[] {
    return [...(this.sourceToDependencies.get(sourcePath) ?? [])];
  }

  getDiagnosticsForSource(sourcePath: string): StylesheetDiagnostic[] {
    return [...(this.sourceToDiagnostics.get(sourcePath) ?? [])];
  }

  getTagsForSource(sourcePath: string): string[] {
    return [...(this.sourceToTags.get(sourcePath) ?? [])];
  }

  registerExternalRequest(requestId: string, sourcePath: string): void {
    this.externalRequestToSource.set(
      this.normalizeRequestId(requestId),
      sourcePath,
    );
  }

  registerActiveRequest(requestId: string): void {
    // Requests arrive in multiple shapes depending on who asked for the
    // stylesheet (`abc123.css?...` vs `/abc123.css?...`). Normalize both back to
    // the source file so later HMR events for `/src/...component.css` can find
    // the currently active virtual requests.
    const normalizedRequestId = this.normalizeRequestId(requestId);
    const requestPath = normalizedRequestId.split('?')[0];
    const sourcePath =
      this.resolveExternalSource(requestPath) ??
      this.resolveExternalSource(requestPath.replace(/^\//, '')) ??
      this.getServedSourcePath(requestPath) ??
      this.getServedSourcePath(requestPath.replace(/^\//, ''));
    if (!sourcePath) {
      return;
    }

    const requestIds = this.sourceToRequestIds.get(sourcePath) ?? new Set();
    requestIds.add(normalizedRequestId);
    // Angular component styles are served through both a direct CSS request
    // (`?direct&ngcomp=...`) and a JS wrapper request (`?ngcomp=...`). The
    // browser can already have the wrapper loaded even when Vite's live module
    // graph only surfaces the direct request during a CSS-only edit. Track the
    // derived wrapper id eagerly so HMR can reason about the browser-visible
    // stylesheet identity without waiting for that wrapper request to be
    // observed later in the session.
    if (isDirectComponentStyleSheet(normalizedRequestId)) {
      requestIds.add(getComponentStyleWrapperId(normalizedRequestId));
    }
    this.sourceToRequestIds.set(sourcePath, requestIds);
  }

  registerServedStylesheet(
    record: AnalogStylesheetRecord,
    aliases: string[] = [],
  ): void {
    const publicId = this.normalizeRequestId(record.publicId);
    const normalizedSource = record.sourcePath
      ? normalizePath(record.sourcePath)
      : undefined;
    const normalizedOwner = record.ownerFile
      ? normalizePath(record.ownerFile)
      : undefined;

    // Inline styles share a deterministic synthetic sourcePath per
    // (containingFile, className, order) slot while each content edit produces
    // a new hashed publicId. Retire obsolete publicIds for that slot so
    // retained dev registries don't grow unboundedly across edits.
    if (normalizedSource && normalizedOwner) {
      const existingPublicIds = this.sourceToPublicIds.get(normalizedSource);
      if (existingPublicIds) {
        for (const existingId of [...existingPublicIds]) {
          if (existingId === publicId) {
            continue;
          }
          const current = this.servedById.get(existingId);
          if (
            !current ||
            !current.sourcePath ||
            normalizePath(current.sourcePath) === normalizedSource
          ) {
            this.servedById.delete(existingId);
            if (this.servedAliasToId.get(existingId) === existingId) {
              this.servedAliasToId.delete(existingId);
            }
          }
          existingPublicIds.delete(existingId);
        }
      }
    }

    this.servedById.set(publicId, {
      ...record,
      publicId,
      ...(normalizedOwner ? { ownerFile: normalizedOwner } : {}),
    });
    this.servedAliasToId.set(publicId, publicId);

    const normalizedAliases = aliases.map((alias) =>
      this.normalizeRequestId(alias),
    );
    for (const normalizedAlias of normalizedAliases) {
      this.servedAliasToId.set(normalizedAlias, publicId);
    }

    if (record.sourcePath && normalizedSource) {
      const publicIds =
        this.sourceToPublicIds.get(record.sourcePath) ?? new Set();
      publicIds.add(publicId);
      this.sourceToPublicIds.set(record.sourcePath, publicIds);

      const trackedAliases =
        this.sourceToAliases.get(normalizedSource) ?? new Set();
      for (const normalizedAlias of normalizedAliases) {
        trackedAliases.add(normalizedAlias);
      }
      this.sourceToAliases.set(normalizedSource, trackedAliases);

      if (normalizedOwner) {
        const ownedSources =
          this.ownerToSources.get(normalizedOwner) ?? new Set();
        ownedSources.add(normalizedSource);
        this.ownerToSources.set(normalizedOwner, ownedSources);
      }

      this.recomputeSourceMetadata(record.sourcePath);
    }
  }

  removeSource(sourcePath: string): void {
    const normalizedSource = normalizePath(sourcePath.split('?')[0]);

    // When a component TS file is unlinked, also evict any synthetic inline
    // stylesheet sources owned by it.
    const ownedSources = this.ownerToSources.get(normalizedSource);
    if (ownedSources) {
      this.ownerToSources.delete(normalizedSource);
      for (const ownedSource of ownedSources) {
        if (ownedSource !== normalizedSource) {
          this.removeSource(ownedSource);
        }
      }
    }

    const publicIds = this.sourceToPublicIds.get(normalizedSource);
    if (publicIds) {
      for (const publicId of publicIds) {
        const current = this.servedById.get(publicId);
        const currentOwner = current?.sourcePath
          ? normalizePath(current.sourcePath)
          : undefined;
        // Preserve records that now belong to a different active source
        // sharing the same content-hashed publicId.
        if (!current || !currentOwner || currentOwner === normalizedSource) {
          this.servedById.delete(publicId);
          for (const [alias, id] of this.servedAliasToId) {
            if (id === publicId) {
              this.servedAliasToId.delete(alias);
            }
          }
        }
      }
      this.sourceToPublicIds.delete(normalizedSource);
    }

    const trackedAliases = this.sourceToAliases.get(normalizedSource);
    if (trackedAliases) {
      for (const alias of trackedAliases) {
        const mappedId = this.servedAliasToId.get(alias);
        const current = mappedId ? this.servedById.get(mappedId) : undefined;
        const currentOwner = current?.sourcePath
          ? normalizePath(current.sourcePath)
          : undefined;
        if (
          !current ||
          !currentOwner ||
          currentOwner === normalizedSource ||
          alias === normalizedSource ||
          alias === normalizedSource.replace(/^\//, '')
        ) {
          this.servedAliasToId.delete(alias);
        }
      }
      this.sourceToAliases.delete(normalizedSource);
    }

    for (const [requestId, mappedSource] of this.externalRequestToSource) {
      if (normalizePath(mappedSource) === normalizedSource) {
        this.externalRequestToSource.delete(requestId);
      }
    }

    this.sourceToRequestIds.delete(normalizedSource);
    this.sourceToDependencies.delete(normalizedSource);
    this.sourceToDiagnostics.delete(normalizedSource);
    this.sourceToTags.delete(normalizedSource);
  }

  private recomputeSourceMetadata(sourcePath: string): void {
    const dependencies = new Map<string, StylesheetDependency>();
    const diagnostics = new Map<string, StylesheetDiagnostic>();
    const tags = new Set<string>();

    for (const publicId of this.sourceToPublicIds.get(sourcePath) ?? []) {
      const record = this.servedById.get(publicId);
      if (!record) {
        continue;
      }

      for (const dependency of record.dependencies ?? []) {
        const key = `${dependency.kind ?? 'unknown'}:${dependency.id}:${dependency.owner ?? ''}`;
        dependencies.set(key, dependency);
      }

      for (const diagnostic of record.diagnostics ?? []) {
        const key = `${diagnostic.severity}:${diagnostic.code}:${diagnostic.message}`;
        diagnostics.set(key, diagnostic);
      }

      for (const tag of record.tags ?? []) {
        tags.add(tag);
      }
    }

    this.sourceToDependencies.set(sourcePath, [...dependencies.values()]);
    this.sourceToDiagnostics.set(sourcePath, [...diagnostics.values()]);
    this.sourceToTags.set(sourcePath, [...tags]);
  }

  private resolveServedRecord(
    requestId: string,
  ): AnalogStylesheetRecord | undefined {
    const normalizedRequestId = this.normalizeRequestId(requestId);
    const publicId =
      this.servedAliasToId.get(normalizedRequestId) ??
      this.servedAliasToId.get(normalizedRequestId.split('?')[0]) ??
      normalizedRequestId.split('?')[0];
    return this.servedById.get(publicId);
  }
}

export function preprocessStylesheet(
  code: string,
  filename: string,
  stylePreprocessor?: StylePreprocessor,
  context?: StylesheetTransformContext,
): string {
  return preprocessStylesheetResult(code, filename, stylePreprocessor, context)
    .code;
}

export function preprocessStylesheetResult(
  code: string,
  filename: string,
  stylePreprocessor?: StylePreprocessor,
  context?: StylesheetTransformContext,
): StylesheetTransformResult {
  return normalizeTransformResult(
    stylePreprocessor?.(code, filename, context),
    code,
  );
}

export function rewriteRelativeCssImports(
  code: string,
  filename: string,
): string {
  const cssDir = dirname(filename);
  return code.replace(
    /@import\s+(?:url\(\s*(["']?)(\.[^'")\s;]+)\1\s*\)|(["'])(\.[^'"]+)\3)/g,
    (_match, urlQuote, urlPath, stringQuote, stringPath) => {
      const relPath = urlPath ?? stringPath;
      const absPath = resolve(cssDir, relPath);

      if (typeof urlPath === 'string') {
        return `@import url(${urlQuote}${absPath}${urlQuote})`;
      }

      return `@import ${stringQuote}${absPath}${stringQuote}`;
    },
  );
}

function normalizeInlineStylesExtension(
  inlineStylesExtension?: string,
): string {
  return (inlineStylesExtension ?? '').replace(/^\./, '') || 'css';
}

export function getInlineStylesheetPath({
  containingFile,
  className,
  order,
  inlineStylesExtension,
}: {
  containingFile: string;
  className?: string | null;
  order?: number;
  inlineStylesExtension?: string;
}): string {
  const extension = normalizeInlineStylesExtension(inlineStylesExtension);
  const classToken = encodeURIComponent(className || 'inline');
  return `${containingFile}.${classToken}-${order ?? 0}.${extension}`;
}

export function registerStylesheetContent(
  registry: AnalogStylesheetRegistry,
  {
    code,
    dependencies,
    diagnostics,
    tags,
    containingFile,
    className,
    order,
    inlineStylesExtension,
    resourceFile,
  }: {
    code: string;
    dependencies?: StylesheetDependency[];
    diagnostics?: StylesheetDiagnostic[];
    tags?: string[];
    containingFile: string;
    className?: string;
    order?: number;
    inlineStylesExtension: string;
    resourceFile?: string;
  },
): string {
  const id = createHash('sha256')
    .update(containingFile)
    .update(className ?? '')
    .update(String(order ?? 0))
    .update(code)
    .digest('hex');
  const extension = normalizeInlineStylesExtension(inlineStylesExtension);
  const stylesheetId = `${id}.${extension}`;
  // Inline styles have no file of their own; anchor their synthetic source path
  // to containingFile, className, and order so they never collide with a
  // sibling external stylesheet or another inline style in the same file.
  const sourcePath =
    resourceFile ??
    getInlineStylesheetPath({
      containingFile,
      className,
      order,
      inlineStylesExtension: extension,
    });
  const normalizedSourcePath = normalizePath(normalize(sourcePath));

  // Avoid basename-only aliases here: shared filenames like `index.css`
  // can collide across components and break HMR lookups.
  const aliases = [
    sourcePath,
    normalizedSourcePath,
    sourcePath.replace(/^\//, ''),
    normalizedSourcePath.replace(/^\//, ''),
  ];

  const normalizedOwnerFile = resourceFile
    ? undefined
    : normalizePath(normalize(containingFile));

  registry.registerServedStylesheet(
    {
      publicId: stylesheetId,
      sourcePath: normalizedSourcePath,
      ...(normalizedOwnerFile ? { ownerFile: normalizedOwnerFile } : {}),
      normalizedCode: code,
      dependencies,
      diagnostics,
      tags,
    },
    aliases,
  );

  return stylesheetId;
}
