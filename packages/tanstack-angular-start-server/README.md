# `@analogjs/tanstack-angular-start-server`

Server runtime, SSR renderer, and Angular DI bridge for TanStack Start in Angular applications. Most apps consume this package through `@analogjs/tanstack-angular-start/server`.

## Exports

- **`createStartHandler(handler)`** — Wraps TanStack Start's server request handler in a per-request Angular `EnvironmentInjector` (`AsyncLocalStorage`) seeded with `START_REQUEST`, `createStart()` providers (`providers` + `serverProviders`), and any extra providers registered via `configureAngularServerProviders()`.
- **`defaultRenderHandler`** — Default SSR handler that renders `StartServer` with Angular's `renderApplication()`, deduplicates `<title>` / `<meta>` tags, and injects dehydrated router state and assets.
- **`renderRouterToString(options)`** — Lower-level helper for custom SSR rendering with `StartServer` or a custom root component.
- **`StartServer`** — Standalone root Angular component for server-side rendering.
- **`START_REQUEST`** — `InjectionToken<Request>` providing the active Web `Request` inside server functions, middleware, SSR route loaders, and server route handlers.
- **`configureAngularServerProviders(providers)`** — Registers additional server-side Angular providers programmatically.
- **`runWithAngularServerContext(request, fn)`** / **`runInStartInjectionContext(fn)`** / **`getServerEnvironmentInjector()`** — Low-level DI context helpers for custom server adapters and unit tests.

## Custom Server Entry Example

If you need a custom `src/server.ts` instead of the default entry:

```ts
import {
  createStartHandler,
  defaultRenderHandler,
} from '@analogjs/tanstack-angular-start/server';

export default {
  fetch: createStartHandler(defaultRenderHandler),
};
```
