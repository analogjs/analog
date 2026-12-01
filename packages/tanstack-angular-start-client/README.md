# `@analogjs/tanstack-angular-start-client`

Client runtime for TanStack Start in Angular applications. Most apps consume this package indirectly through `@analogjs/tanstack-angular-start/client` and the default client entry provided by `@analogjs/tanstack-angular-start`.

## Exports

- **`StartClient`** — Standalone root Angular component that renders the hydrated router tree and keeps `document.head` (`<title>`, `<meta>`, `<link>`) synchronized during client-side navigation.
- **`hydrateStart()`** — Hydrates the client router state from SSR dehydration payloads before bootstrapping Angular.
- **`getClientStartProviders()`** — Loads `providers` and `clientProviders` configured in `createStart()` (`src/start.ts`).
- **`syncDocumentHead(matches)`** — Reconciles route `head()` descriptors with `document.head`.

## Custom Client Entry Example

If you need a custom `src/client.ts` instead of the default entry:

```ts
import { provideZonelessChangeDetection } from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration,
} from '@angular/platform-browser';
import { provideRouter } from '@analogjs/tanstack-angular-router';
import {
  StartClient,
  getClientStartProviders,
  hydrateStart,
} from '@analogjs/tanstack-angular-start/client';

async function bootstrap() {
  const [router, startProviders] = await Promise.all([
    hydrateStart(),
    getClientStartProviders(),
  ]);

  await bootstrapApplication(StartClient, {
    providers: [
      provideZonelessChangeDetection(),
      provideClientHydration(),
      ...startProviders,
      provideRouter(router),
    ],
  });
}

bootstrap();
```
