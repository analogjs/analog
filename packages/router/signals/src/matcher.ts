import {
  createEnvironmentInjector,
  EnvironmentInjector,
  runInInjectionContext,
  Type,
} from '@angular/core';

import {
  RedirectCommand,
  RedirectFunction,
  Route,
  RouteMatch,
  Routes,
  RouteTitleKey,
} from './models';
import { RouterHook, unwrapDefault } from './tokens';
import { isUrlTree, parseUrl, UrlTree } from './url';

export class RedirectError {
  constructor(
    readonly url: UrlTree,
    readonly options?: RedirectCommand['navigationBehaviorOptions'] | undefined,
  ) {}
}

export async function matchUrl(
  config: Routes,
  urlTree: UrlTree,
  rootInjector: EnvironmentInjector,
  rootComponent: Type<any> | null,
  inheritAlways: boolean,
  signal: AbortSignal,
  canMatchHook: RouterHook['canMatch'] | undefined,
  unwrap: <T>(v: any, signal?: AbortSignal) => Promise<T>,
): Promise<{ root: RouteMatch; tree: UrlTree }> {
  let tree = urlTree;
  let redirects = 0;

  const matchPath = (s: readonly string[], r: Route) => {
    if (r.matcher) {
      const m = r.matcher(s, r);
      return m ? { c: m.consumed, p: m.posParams ?? {} } : null;
    }
    const path = r.path ?? '';
    if (!path) {
      return r.pathMatch === 'full' && s.length
        ? null
        : { c: [] as string[], p: {} };
    }
    if (path === '**') return { c: s, p: {} };
    const parts = path.split('/').filter(Boolean);
    if (
      parts.length > s.length ||
      (r.pathMatch === 'full' && parts.length < s.length)
    ) {
      return null;
    }
    const p: Record<string, string> = {};
    for (let i = 0; i < parts.length; i++) {
      if (parts[i][0] === ':') p[parts[i].slice(1)] = s[i];
      else if (parts[i] !== s[i]) return null;
    }
    return { c: s.slice(0, parts.length), p };
  };

  const visit = async (
    routes: Routes,
    segs: readonly string[],
    prefix: readonly string[],
    parent: RouteMatch,
    parentInj: EnvironmentInjector,
  ): Promise<RouteMatch | UrlTree | null> => {
    for (const r of routes) {
      if (signal.aborted) return null;
      const m = matchPath(segs, r);
      if (!m) continue;

      const rem = segs.slice(m.c.length);
      const inj = r.providers?.length
        ? (r._injector ??= createEnvironmentInjector(r.providers, parentInj))
        : parentInj;

      if (canMatchHook && r.canMatch?.length) {
        const res = await canMatchHook(r, segs, inj, unwrap, signal);
        if (res instanceof RedirectCommand) {
          throw new RedirectError(
            res.redirectTo,
            res.navigationBehaviorOptions,
          );
        }
        if (isUrlTree(res)) throw new RedirectError(res);
        if (!res) continue;
      }

      const inh =
        inheritAlways ||
        r.path === '' ||
        (!parent.component && !parent.route?.loadComponent);
      const data = inh ? { ...parent.data, ...r.data } : { ...r.data };
      if (typeof r.title === 'string') data[RouteTitleKey] = r.title;

      const node: RouteMatch = {
        route: r,
        url: m.c,
        params: inh ? { ...parent.params, ...m.p } : { ...m.p },
        queryParams: parent.queryParams,
        fragment: parent.fragment,
        data,
        component: r.component ?? r._loadedComponent ?? null,
        injector: inj,
        parent,
        children: [],
      };

      if (r.redirectTo !== undefined) {
        const t =
          typeof r.redirectTo === 'function'
            ? await unwrap<string | UrlTree | RedirectCommand>(
                runInInjectionContext(inj, () =>
                  (r.redirectTo as RedirectFunction)(node),
                ),
                signal,
              )
            : r.redirectTo;
        if (t instanceof RedirectCommand) {
          throw new RedirectError(t.redirectTo, t.navigationBehaviorOptions);
        }
        if (isUrlTree(t)) return t;

        const sub = t
          .split('/')
          .map((s) => (s[0] === ':' && m.p[s.slice(1)] ? m.p[s.slice(1)] : s))
          .join('/');
        const next = parseUrl(
          sub[0] === '/'
            ? sub
            : '/' +
                [...prefix, ...sub.split('/').filter(Boolean), ...rem].join(
                  '/',
                ),
        );
        if (!Object.keys(next.queryParams).length) {
          next.queryParams = tree.queryParams;
        }
        if (next.fragment === null) next.fragment = tree.fragment;
        return next;
      }

      let kids = r.children ?? r._loadedRoutes;
      if (!kids && r.loadChildren) {
        kids = r._loadedRoutes = unwrapDefault(
          await unwrap(
            runInInjectionContext(inj, () => r.loadChildren!()),
            signal,
          ),
        );
      }
      if (kids) {
        const sub = await visit(kids, rem, [...prefix, ...m.c], node, inj);
        if (isUrlTree(sub)) return sub;
        if (sub) {
          node.children = [sub];
          return node;
        }
        if (!rem.length && (r.component || r.loadComponent)) return node;
        continue;
      }
      if (!rem.length) return node;
    }
    return null;
  };

  while (true) {
    const root: RouteMatch = {
      route: null,
      url: [],
      params: {},
      queryParams: { ...tree.queryParams },
      fragment: tree.fragment,
      data: {},
      component: rootComponent,
      injector: rootInjector,
      parent: null,
      children: [],
    };
    const res = await visit(config, tree.segments, [], root, rootInjector);
    if (isUrlTree(res)) {
      if (++redirects > 31) throw new Error(`Too many redirects: '${urlTree}'`);
      tree = res;
      continue;
    }
    if (!res) throw new Error(`Cannot match '${tree}'`);
    root.children = [res];
    return { root, tree };
  }
}
