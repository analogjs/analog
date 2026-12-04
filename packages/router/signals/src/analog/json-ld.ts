import { DOCUMENT, inject } from '@angular/core';
import type { Graph, Thing, WithContext } from 'schema-dts';

import type { RouteMatch } from '../models';
import { ROUTE_JSON_LD_KEY, type RouterHook } from '../tokens';

export { ROUTE_JSON_LD_KEY };

export type JsonLdObject = Record<string, unknown>;
export type JsonLd = JsonLdObject | JsonLdObject[];
export type AnalogJsonLdDocument =
  | WithContext<Thing>
  | Graph
  | WithContext<Thing>[];

const JSON_LD_SCRIPT_SELECTOR = 'script[data-analog-json-ld]';

export function isJsonLdObject(value: unknown): value is JsonLdObject {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function normalizeJsonLd(value: unknown): JsonLdObject[] {
  if (Array.isArray(value)) {
    return value.filter(isJsonLdObject);
  }
  return isJsonLdObject(value) ? [value] : [];
}

export function serializeJsonLd(entry: JsonLdObject): string | null {
  try {
    return JSON.stringify(entry)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
  } catch {
    return null;
  }
}

function getJsonLdEntries(root: RouteMatch): JsonLdObject[] {
  const entries: JsonLdObject[] = [];
  let prev: unknown;

  for (
    let current: RouteMatch | undefined = root;
    current;
    current = current.children[0]
  ) {
    const val = current.data[ROUTE_JSON_LD_KEY];
    if (val !== undefined && val !== prev) {
      entries.push(...normalizeJsonLd(val));
      prev = val;
    }
  }

  return entries;
}

function applyJsonLdToDocument(
  document: Document,
  entries: JsonLdObject[],
): void {
  document.querySelectorAll(JSON_LD_SCRIPT_SELECTOR).forEach((element) => {
    element.remove();
  });

  if (entries.length === 0) {
    return;
  }

  const head = document.head || document.getElementsByTagName('head')[0];
  if (!head) {
    return;
  }

  entries.forEach((entry, index) => {
    const serialized = serializeJsonLd(entry);
    if (!serialized) {
      return;
    }

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-analog-json-ld', 'true');
    script.setAttribute('data-analog-json-ld-index', String(index));
    script.textContent = serialized;
    head.appendChild(script);
  });
}

export function createJsonLdHook(): RouterHook {
  const document = inject(DOCUMENT, { optional: true });
  return {
    o: 7,
    k: 12,
    afterActivate: (ctx) => {
      if (!document || !ctx.root) return;
      applyJsonLdToDocument(document, getJsonLdEntries(ctx.root));
    },
  };
}
