# `tanstack-router-app`

Full-stack **TanStack Start for Angular** example application (port of upstream TanStack Start `start-basic`) powered by `@analogjs/tanstack-angular-start`, `@analogjs/tanstack-angular-router`, `@analogjs/vite-plugin-angular`, Tailwind CSS, and Nitro.

## Demonstrated Features

- **File-based routing & code-splitting** (`src/routes/` → `src/routeTree.gen.ts`)
- **SSR + Angular hydration** with dynamic `<head>` management (`/` , `/posts`, `/posts/$postId`, `/posts/$postId/deep`)
- **Shared Angular providers via `createStart()`** (`src/start.ts` configuring `provideHttpClient(withFetch())`, `POSTS_API_BASE_URL`, and `createCsrfMiddleware`)
- **Server Functions & Middleware with Angular DI** (`createServerFn`, `createMiddleware`, `inject(PostsApiService)`, `inject(HttpClient)`, `inject(START_REQUEST)`)
- **File-based Server Routes** (`/api/users`, `/api/users/$userId`, `/customScript.js`) with chained route middleware headers and client-bundle pruning
- **Pathless nested layouts** (`/route-a`, `/route-b`), **redirects** (`/redirect`), **deferred loader data** (`/deferred`), and **error / not-found boundaries**

## Commands

Run from the monorepo root:

```bash
# Development server (Vite + SSR)
pnpm --dir apps/tanstack-router-app exec vite

# Production build (client + Nitro SSR server)
pnpm nx build tanstack-router-app

# Unit tests (Vitest)
pnpm nx test tanstack-router-app

# Typecheck
pnpm nx typecheck tanstack-router-app

# Playwright E2E tests against the production SSR server
pnpm nx e2e tanstack-router-app-e2e-playwright
```
