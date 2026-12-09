import { ɵHTTP_ROOT_INTERCEPTOR_FNS as HTTP_ROOT_INTERCEPTOR_FNS } from '@angular/common/http';
import { APP_BOOTSTRAP_LISTENER } from '@angular/core';

import { cookieInterceptor } from '../../../src/lib/cookie-interceptor';
import {
  deactivateTransferCacheWhenStable,
  requestContextInterceptor,
} from '../../../src/lib/request-context';
import { RouterFeature, RouterFeatureKind } from '../provide_router';

/**
 * Registers Analog's SSR/prerender `HttpClient` interceptors (`requestContextInterceptor`
 * and `cookieInterceptor`) and transfer-cache deactivation listener.
 *
 * Only needed when using Angular's `HttpClient` with relative URLs (`/api/...`)
 * during SSR/prerendering or forwarding request cookies to `/_analog/` endpoints.
 */
export function withRequestContext(): RouterFeature<
  typeof RouterFeatureKind.RequestContext
> {
  return {
    ɵkind: RouterFeatureKind.RequestContext,
    ɵproviders: [
      {
        provide: HTTP_ROOT_INTERCEPTOR_FNS,
        multi: true,
        useValue: requestContextInterceptor,
      },
      {
        provide: APP_BOOTSTRAP_LISTENER,
        multi: true,
        useFactory: deactivateTransferCacheWhenStable,
      },
      {
        provide: HTTP_ROOT_INTERCEPTOR_FNS,
        multi: true,
        useValue: cookieInterceptor,
      },
    ],
  };
}
