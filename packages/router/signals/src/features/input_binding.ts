import {
  effect,
  EffectRef,
  Injector,
  reflectComponentType,
  untracked,
} from '@angular/core';

import type { RouterOutlet } from '../directives';
import type { Data, RouteMatch } from '../models';
import type { InputBinderImpl } from '../tokens';

export interface ComponentInputBindingOptions {
  queryParams?: boolean;
  unmatchedInputBehavior?: 'alwaysUndefined' | 'undefinedIfStale';
}

export function createInputBinder(
  options: ComponentInputBindingOptions = {},
): InputBinderImpl {
  const incQ = options.queryParams ?? true;
  const alwaysUndef =
    (options.unmatchedInputBehavior ?? 'alwaysUndefined') === 'alwaysUndefined';
  const fx = new Map<RouterOutlet, EffectRef>();
  const seenMap = new Map<RouterOutlet, Set<string>>();

  const unbind = (o: RouterOutlet) => {
    fx.get(o)?.destroy();
    fx.delete(o);
    seenMap.delete(o);
  };

  return {
    bind(outlet: RouterOutlet, injector: Injector): void {
      unbind(outlet);
      const route = outlet.activatedRoute;
      if (!route) return;

      const apply = (m: RouteMatch) => {
        const ref = outlet.activatedComponentRef;
        if (!outlet.isActivated || !ref || outlet.activatedRoute !== route) {
          unbind(outlet);
          return;
        }
        const mirror = reflectComponentType(ref.componentType);
        if (!mirror) return;
        const merged: Data = {
          ...(incQ ? m.queryParams : undefined),
          ...m.params,
          ...m.data,
        };
        let seen = seenMap.get(outlet);
        if (!seen) seenMap.set(outlet, (seen = new Set()));
        for (const k of Object.keys(merged)) seen.add(k);
        for (const { templateName: k } of mirror.inputs) {
          const v = merged[k];
          if (v !== undefined || alwaysUndef || seen.has(k)) {
            ref.setInput(k, v);
          }
        }
      };

      apply(route.snapshot);
      let init = true;
      fx.set(
        outlet,
        effect(
          () => {
            const m = route._m();
            if (init) init = false;
            else untracked(() => apply(m));
          },
          { injector },
        ),
      );
    },
    unbind,
  };
}
