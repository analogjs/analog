# Middleware

Analog supports server-side middleware that can be used to modify requests, check for authentication, send redirects, and more.

## Setting up Middleware

Middleware is automatically registered when placed in the `src/server/middleware` folder.

```treeview
src/
└── server/
    └── middleware/
        └── auth.ts
```

Also, if not present, add the middleware files to `include` array in the `tsconfig.app.json`.

```json
{
  // other config ...
  "include": [
    "src/**/*.d.ts",
    "src/app/pages/**/*.page.ts",
    "src/server/middleware/**/*.ts" <----
  ],
}
```

Middleware is defined using the `defineEventHandler` function.

```ts
import { defineEventHandler, sendRedirect, setResponseHeader } from 'h3';

export default defineEventHandler((event) => {
  if (event.path === '/checkout') {
    setResponseHeader(event, 'x-analog-checkout', 'true');
    return sendRedirect(event, '/cart', 302);
  }

  return undefined;
});
```

- Middleware can mutate the request/response context or return a response to stop request handling early.
- Middleware is run in order of the defined filenames. Prefix filenames with numbers to enforce a particular order.

## Filtering in Middleware

Middleware can be scoped to specific routes by checking the normalized request pathname with `getRequestURL(event).pathname`:

```ts
import { defineEventHandler, getCookie, getRequestURL, sendRedirect } from 'h3';

export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event);

  // Only execute for /admin routes
  if (pathname.startsWith('/admin')) {
    const isLoggedIn = getCookie(event, 'authToken');

    // check auth and redirect
    if (!isLoggedIn) {
      return sendRedirect(event, '/login', 302);
    }
  }
});
```

:::caution
Do not rely on path-prefix middleware alone to protect sensitive data or mutations:

- Pages with a `.server.ts` file serve `load` and `action` handlers through internal data endpoints outside the page's URL path, so a `pathname.startsWith('/admin')` check does not cover direct requests to those handlers.
- Angular Router also supports auxiliary outlet URL syntax such as `/(admin)`, which resolves to `/admin` during rendering without starting with `/admin`.
- Using `getRequestURL(event).pathname` instead of raw `event.path` avoids dot-segment bypasses (such as `/x/../admin` or `/%2e/admin`), but authorization should still be enforced directly inside your [server `load`](/docs/features/data-fetching/server-side-data-fetching#protecting-server-load-functions) and [form `action`](/docs/guides/forms#protecting-form-actions) handlers, API routes, and server functions.

Analog forwards the incoming `Cookie` header to internal page endpoints during SSR so session checks in `load` work during both server rendering and client navigation.
:::

## Accessing Environment Variables

Use the `process.env` global to access environment variables inside the middleware functions. Both server-only and publicly accessible environment variables defined in `.env` files can be read from the middleware.

```ts
import { defineEventHandler } from 'h3';

export default defineEventHandler((event) => {
  console.log('Path:', event.path);
  console.log(
    'Server Only Environment Variable:',
    process.env['SERVER_ONLY_VARIABLE'],
  );
  console.log(
    'Public Environment Variable:',
    process.env['VITE_EXAMPLE_VARIABLE'],
  );
});
```

Learn more about [environment variables](https://vite.dev/guide/env-and-mode.html#env-variables) in the Vite documentation.
