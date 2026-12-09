import {
  effect,
  EffectRef,
  inject,
  Injector,
  reflectComponentType,
  untracked,
} from '@angular/core';

import type { RouterOutlet } from '../directives';
import type { Data, RouteMatch } from '../models';
import {
  InputBinderImpl,
  ROUTER_RESOURCES_FEATURE,
  RouterResourcesFeatureImpl,
} from '../tokens';

export interface ComponentInputBindingOptions {
  queryParams?: boolean;
  unmatchedInputBehavior?: 'alwaysUndefined' | 'undefinedIfStale';
}

export function createInputBinder(
  options: ComponentInputBindingOptions = {},
  resourcesFeature: RouterResourcesFeatureImpl | null = inject(
    ROUTER_RESOURCES_FEATURE,
    { optional: true },
  ),
): InputBinderImpl {
  const incQ = options.queryParams ?? true;
  const alwaysUndef =
    (options.unmatchedInputBehavior ?? 'alwaysUndefined') === 'alwaysUndefined';
  const fx = new Map<RouterOutlet, EffectRef[]>();
  const seenMap = new Map<RouterOutlet, Set<string>>();

  const unbind = (o: RouterOutlet) => {
    const refs = fx.get(o);
    if (refs) {
      for (const ref of refs) ref.destroy();
    }
    fx.delete(o);
    seenMap.delete(o);
  };

  return {
    bind(outlet: RouterOutlet, injector: Injector): void {
      unbind(outlet);
      const route = outlet.activatedRoute;
      const initialRef = outlet.activatedComponentRef;
      if (!route || !initialRef) return;

      const createdEffects: EffectRef[] = [];
      let handledResourceKeys: Set<string> | null = null;
      if (resourcesFeature) {
        const res = resourcesFeature.bindOutletResources(
          initialRef,
          route,
          outlet.isErrorComponentActive,
        );
        createdEffects.push(...res.createdEffects);
        if (res.handledKeys.length) {
          handledResourceKeys = new Set(res.handledKeys);
        }
      }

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
          ...(m.resources ?? route.resources),
        };
        let seen = seenMap.get(outlet);
        if (!seen) seenMap.set(outlet, (seen = new Set()));
        for (const k of Object.keys(merged)) seen.add(k);
        for (const { templateName: k } of mirror.inputs) {
          if (outlet.isErrorComponentActive && k === 'error') continue;
          if (handledResourceKeys?.has(k)) continue;
          const v = merged[k];
          if (v !== undefined || alwaysUndef || seen.has(k)) {
            ref.setInput(k, v);
          }
        }
      };

      apply(route.snapshot);
      let init = true;
      createdEffects.push(
        effect(
          () => {
            const m = route._m();
            if (init) init = false;
            else untracked(() => apply(m));
          },
          { injector },
        ),
      );
      fx.set(outlet, createdEffects);
    },
    unbind,
  };
}
