import type { NitroEventHandler } from 'nitro/types';

import { getPageEndpoints } from '../get-page-endpoints.js';

/**
 * Nitro event handlers for server-side page routes: each discovered page
 * endpoint, mounted under `/api/_analog`.
 *
 * Nitro v3 param names can't contain hyphens, so `[product-id]` is available as
 * `params.product_id`, the same as in Nitro's own file routes.
 */
export function getPageHandlers(
  args: Parameters<typeof getPageEndpoints>[0],
): NitroEventHandler[] {
  return getPageEndpoints(args).map(({ file, route }) => ({
    handler: file,
    route: `/api/_analog${route.replace(/:[\w-]+/g, (param) => param.replaceAll('-', '_'))}`,
    lazy: true,
  }));
}
