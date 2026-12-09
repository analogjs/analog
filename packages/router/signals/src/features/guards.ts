import { EnvironmentInjector, runInInjectionContext } from '@angular/core';

import { RedirectError } from '../matcher';
import {
  ActivatedRoute,
  GuardResult,
  RedirectCommand,
  Route,
  RouteMatch,
} from '../models';
import type { OutletContext } from '../outlet_context';
import type { NavCtx, RouterHook } from '../tokens';
import { isUrlTree } from '../url';

function runList<T>(
  list: T[] | undefined,
  invoke: (fn: T) => any,
  unwrap: <R>(v: any, signal?: AbortSignal) => Promise<R>,
  signal?: AbortSignal,
): Promise<GuardResult> {
  if (!list?.length) return Promise.resolve(true);
  if (signal?.aborted) return Promise.resolve(false);

  return new Promise<GuardResult>((resolve, reject) => {
    const local = new AbortController();
    const slots: Array<{ done: boolean; val: GuardResult }> = list.map(() => ({
      done: false,
      val: true,
    }));
    let settled = false;

    const finish = (val: GuardResult) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      local.abort();
      resolve(val);
    };
    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      local.abort();
      reject(err);
    };
    const onAbort = () => finish(false);
    signal?.addEventListener('abort', onAbort, { once: true });

    const evalOrder = () => {
      for (const s of slots) {
        if (!s.done) return;
        if (s.val !== true) {
          finish(s.val);
          return;
        }
      }
      finish(true);
    };

    for (let i = 0; i < list.length; i++) {
      if (settled) break;
      let raw: any;
      try {
        raw = invoke(list[i]);
      } catch (err) {
        if (err instanceof RedirectCommand) {
          slots[i] = { done: true, val: err };
          evalOrder();
          continue;
        }
        fail(err);
        return;
      }
      unwrap<GuardResult>(raw, local.signal).then(
        (v) => {
          if (settled) return;
          slots[i] = { done: true, val: v };
          evalOrder();
        },
        (err) => {
          if (settled) return;
          if (err instanceof RedirectCommand) {
            slots[i] = { done: true, val: err };
            evalOrder();
          } else {
            fail(err);
          }
        },
      );
    }
  });
}

function findComponent(
  root: ActivatedRoute,
  rootCtx: OutletContext,
  target: ActivatedRoute,
): object | null {
  const chain: ActivatedRoute[] = [];
  for (let r: ActivatedRoute | null = target; r && r !== root; r = r.parent) {
    chain.unshift(r);
  }
  let ctx: OutletContext | null = rootCtx;
  for (const r of chain) {
    if (!r.snapshot.component) continue;
    if (!ctx) return null;
    if (r === target) return ctx.outlet?.component ?? null;
    ctx = ctx.child;
  }
  return null;
}

function handleResult(res: GuardResult): boolean {
  if (res instanceof RedirectCommand) {
    throw new RedirectError(res.redirectTo, res.navigationBehaviorOptions);
  }
  if (isUrlTree(res)) throw new RedirectError(res);
  return !!res;
}

export function createGuardsHook(): RouterHook {
  return {
    o: 2,
    k: 0,
    canMatch: (
      route: Route,
      segments: readonly string[],
      injector: EnvironmentInjector,
      unwrap: <T>(v: any, signal?: AbortSignal) => Promise<T>,
      signal?: AbortSignal,
    ) =>
      runList(
        route.canMatch,
        (g) => runInInjectionContext(injector, () => g(route, segments)),
        unwrap,
        signal,
      ),

    async afterMatch(ctx: NavCtx): Promise<boolean> {
      const { currRoot, root, finalUrl, rootCtx, signal, unwrap } = ctx;
      if (!root || !finalUrl) return true;

      const curr: ActivatedRoute[] = [];
      for (let c = currRoot.firstChild; c; c = c.firstChild) curr.push(c);
      const next: RouteMatch[] = [];
      for (
        let n: RouteMatch | undefined = root.children[0];
        n;
        n = n.children[0]
      ) {
        next.push(n);
      }

      let div = 0;
      while (
        div < curr.length &&
        div < next.length &&
        curr[div].routeConfig === next[div].route
      ) {
        div++;
      }

      // 1. canDeactivate bottom-up
      for (let i = curr.length - 1; i >= div; i--) {
        if (signal.aborted) return false;
        const ex = curr[i];
        const snap = ex.snapshot;
        const cmp = findComponent(currRoot, rootCtx, ex);
        const r = await runList(
          ex.routeConfig?.canDeactivate,
          (g) =>
            runInInjectionContext(snap.injector, () => g(cmp, snap, finalUrl)),
          unwrap,
          signal,
        );
        if (r !== true) return handleResult(r);
      }

      // 2. canActivateChild + canActivate top-down
      for (let i = div; i < next.length; i++) {
        if (signal.aborted) return false;
        const ent = next[i];
        for (let a = i - 1; a >= 0; a--) {
          const anc = next[a];
          const r = await runList(
            anc.route?.canActivateChild,
            (g) => runInInjectionContext(anc.injector, () => g(ent, finalUrl)),
            unwrap,
            signal,
          );
          if (r !== true) return handleResult(r);
        }
        const r = await runList(
          ent.route?.canActivate,
          (g) => runInInjectionContext(ent.injector, () => g(ent, finalUrl)),
          unwrap,
          signal,
        );
        if (r !== true) return handleResult(r);
      }
      return true;
    },
  };
}
