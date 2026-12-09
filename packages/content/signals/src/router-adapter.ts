import { InjectionToken, Signal } from '@angular/core';

export interface ContentRouterAdapter {
  readonly params: Signal<Record<string, any>>;
  readonly data: Signal<Record<string | symbol, any>>;
  navigateByUrl(url: string): Promise<boolean>;
}

export const CONTENT_ROUTER_ADAPTER: InjectionToken<ContentRouterAdapter> =
  /* @__PURE__ */ new InjectionToken<ContentRouterAdapter>(
    '@analogjs/content/signals CONTENT_ROUTER_ADAPTER',
  );
