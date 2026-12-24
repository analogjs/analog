import type { NitroEventHandler } from 'nitro/types';
import { normalizePath } from 'vite';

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
    route: `/api/_analog${replaceHyphensInParams(route, file)}`,
    lazy: true,
  }));
}

/**
 * Reads the param names from the file path, because the route doesn't show
 * where a name ends: `[id]-detail` and `[id-detail]` are both `:id-detail`.
 */
function replaceHyphensInParams(route: string, file: string): string {
  const pagePath = normalizePath(file).replace(/^.*?\/pages/, '');
  const names = Array.from(
    pagePath.matchAll(/\[(?:\.{3})?([\w-]+)\]/g),
    ([, name]) => name,
  );
  return route.replace(/:[\w-]+/g, (param) => {
    const name = names.shift() ?? '';
    return param.replace(name, name.replaceAll('-', '_'));
  });
}
