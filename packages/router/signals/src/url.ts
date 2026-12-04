import { computed, Signal } from '@angular/core';
import type { Router } from './router';

export type Params = Record<string, any>;

export interface ParamMap {
  has(name: string): boolean;
  get(name: string): string | null;
  getAll(name: string): string[];
  readonly keys: string[];
}

export function convertToParamMap(p: Params = {}): ParamMap {
  const has = (k: string): boolean => Object.hasOwn(p, k);
  return {
    has,
    get: (k: string): string | null =>
      has(k) ? (Array.isArray(p[k]) ? p[k][0] : p[k]) : null,
    getAll: (k: string): string[] =>
      has(k) ? (Array.isArray(p[k]) ? p[k] : [p[k]]) : [],
    get keys(): string[] {
      return Object.keys(p);
    },
  };
}

export class UrlTree {
  constructor(
    public segments: readonly string[] = [],
    public queryParams: Params = {},
    public fragment: string | null = null,
  ) {}

  get queryParamMap(): ParamMap {
    return convertToParamMap(this.queryParams);
  }

  toString(): string {
    return serializeUrl(this);
  }
}

export const isUrlTree: (v: unknown) => v is UrlTree = (
  v: unknown,
): v is UrlTree => v instanceof UrlTree;

const safeDecode = (s: string): string => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export function parseUrl(url: string): UrlTree {
  const h = url.indexOf('#');
  const f = h < 0 ? null : safeDecode(url.slice(h + 1));
  const noH = h < 0 ? url : url.slice(0, h);
  const q = noH.indexOf('?');
  const qp: Params = {};
  if (q >= 0) {
    for (const [k, v] of new URLSearchParams(noH.slice(q + 1))) {
      const c = qp[k];
      qp[k] = c === undefined ? v : Array.isArray(c) ? [...c, v] : [c, v];
    }
  }
  return new UrlTree(
    (q < 0 ? noH : noH.slice(0, q)).split('/').filter(Boolean).map(safeDecode),
    qp,
    f,
  );
}

export function serializeUrl(tree: UrlTree): string {
  let path = '/' + tree.segments.map(encodeURIComponent).join('/');
  if (path[1] === '/' || path[1] === '\\') path = '/';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(tree.queryParams)) {
    if (v != null) {
      if (Array.isArray(v)) for (const i of v) sp.append(k, '' + i);
      else sp.set(k, '' + v);
    }
  }
  const q = sp.toString();
  return (
    path +
    (q ? '?' + q : '') +
    (tree.fragment != null ? '#' + encodeURIComponent(tree.fragment) : '')
  );
}

export function createUrlTree(
  base: readonly string[],
  cmds: readonly any[],
  qp: Params | null = null,
  frag: string | null = null,
): UrlTree {
  const q: Params = {};
  if (qp) {
    for (const [k, v] of Object.entries(qp)) {
      if (v != null) q[k] = Array.isArray(v) ? v.map(String) : '' + v;
    }
  }
  let res = [...base];
  for (let i = 0; i < cmds.length; i++) {
    const s = '' + cmds[i];
    if (i === 0 && s[0] === '/') res = [];
    for (const p of i === 0 ? s.split('/').filter(Boolean) : s ? [s] : []) {
      if (p === '..') res.pop();
      else if (p !== '.') res.push(p);
    }
  }
  return new UrlTree(res, q, frag);
}

export interface IsActiveMatchOptions {
  paths: 'exact' | 'subset';
  queryParams: 'exact' | 'subset' | 'ignored';
  fragment: 'exact' | 'ignored';
}

export const exactMatchOptions: IsActiveMatchOptions = {
  paths: 'exact',
  queryParams: 'exact',
  fragment: 'ignored',
};

export const subsetMatchOptions: IsActiveMatchOptions = {
  paths: 'subset',
  queryParams: 'subset',
  fragment: 'ignored',
};

export function containsTree(
  a: UrlTree,
  b: UrlTree,
  opts?: Partial<IsActiveMatchOptions>,
): boolean {
  const pm = opts?.paths ?? 'subset';
  const qm = opts?.queryParams ?? 'subset';
  if (
    pm === 'exact'
      ? a.segments.length !== b.segments.length
      : a.segments.length < b.segments.length
  ) {
    return false;
  }
  for (let i = 0; i < b.segments.length; i++) {
    if (a.segments[i] !== b.segments[i]) return false;
  }
  if (qm !== 'ignored') {
    const bk = Object.keys(b.queryParams);
    const ak = Object.keys(a.queryParams);
    if (qm === 'exact' ? bk.length !== ak.length : bk.length > ak.length) {
      return false;
    }
    for (const k of bk) {
      if ('' + a.queryParams[k] !== '' + b.queryParams[k]) return false;
    }
  }
  return opts?.fragment !== 'exact' || a.fragment === b.fragment;
}

export function isActive(
  url: string | UrlTree,
  router: Router,
  opts?: Partial<IsActiveMatchOptions>,
): Signal<boolean> {
  const target = isUrlTree(url) ? url : router.parseUrl(url);
  return computed(() => containsTree(router.urlTree(), target, opts));
}
