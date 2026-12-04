import { runInInjectionContext } from '@angular/core';

import { RedirectError } from '../matcher';
import {
  NavigationCancellationCode,
  RedirectCommand,
  ResolveFn,
  RouteMatch,
  RouteTitleKey,
} from '../models';
import { NavCtx, NO_EMISSION, RouterHook, unwrapAsyncOrEmpty } from '../tokens';

export function createResolversHook(): RouterHook {
  return {
    o: 3,
    k: 1,
    async afterMatch(ctx: NavCtx): Promise<boolean> {
      const { root, finalUrl, inheritAlways, signal } = ctx;
      if (!root || !finalUrl) return true;

      const visit = async (node: RouteMatch): Promise<boolean> => {
        if (signal.aborted) return false;
        const r = node.route;
        if (
          node.parent &&
          (inheritAlways ||
            r?.path === '' ||
            (!node.parent.component && !node.parent.route?.loadComponent))
        ) {
          node.data = { ...node.parent.data, ...r?.data, ...node.data };
        }

        const map: Record<string | symbol, ResolveFn<any>> = { ...r?.resolve };
        if (typeof r?.title === 'function') map[RouteTitleKey] = r.title;
        const keys: Array<string | symbol> = [
          ...Object.keys(map),
          ...Object.getOwnPropertySymbols(map),
        ];

        if (keys.length) {
          const res = await new Promise<
            Record<string | symbol, unknown> | typeof NO_EMISSION
          >((resolve, reject) => {
            const out: Record<string | symbol, unknown> = {};
            const local = new AbortController();
            let rem = keys.length;
            let done = false;

            const finish = (
              v: Record<string | symbol, unknown> | typeof NO_EMISSION,
            ) => {
              if (done) return;
              done = true;
              signal.removeEventListener('abort', onAbort);
              local.abort();
              resolve(v);
            };
            const fail = (e: unknown) => {
              if (done) return;
              done = true;
              signal.removeEventListener('abort', onAbort);
              local.abort();
              reject(e);
            };
            const onAbort = () => finish(NO_EMISSION);
            signal.addEventListener('abort', onAbort, { once: true });

            for (const k of keys) {
              if (done) break;
              let raw: any;
              try {
                raw = runInInjectionContext(node.injector, () =>
                  map[k](node, finalUrl),
                );
              } catch (e: any) {
                if (e?.name === 'EmptyError') finish(NO_EMISSION);
                else fail(e);
                return;
              }
              unwrapAsyncOrEmpty(raw, local.signal).then(
                (v) => {
                  if (done) return;
                  if (v === NO_EMISSION) {
                    finish(NO_EMISSION);
                    return;
                  }
                  if (v instanceof RedirectCommand) {
                    fail(
                      new RedirectError(
                        v.redirectTo,
                        v.navigationBehaviorOptions,
                      ),
                    );
                    return;
                  }
                  out[k] = v;
                  if (--rem === 0) finish(out);
                },
                (e: any) => {
                  if (done) return;
                  if (e?.name === 'EmptyError') finish(NO_EMISSION);
                  else fail(e);
                },
              );
            }
          });
          if (res === NO_EMISSION) {
            ctx.cancelCode = NavigationCancellationCode.NoDataFromResolver;
            return false;
          }
          node.data = { ...node.data, ...res };
        }

        for (const c of node.children) {
          if (!(await visit(c))) return false;
        }
        return true;
      };

      return visit(root);
    },
  };
}
