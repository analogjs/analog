# `@analogjs/tanstack-angular-router`

Type-safe Angular adapter for [TanStack Router](https://tanstack.com/router), built on standalone components, Angular Signals, RxJS interop, and Angular Dependency Injection.

## Features

- **Full type safety** for route paths, params, search params, route context, and loader data
- **File-based & code-based routing** (`createFileRoute`, `createRootRoute`, `createRoute`, `lazyRouteComponent`)
- **Signal and Observable APIs** (`loaderData` / `loaderData$`, `params` / `params$`, `search` / `search$`, `routeContext` / `routeContext$`, `location` / `location$`, `routerState` / `routerState$`)
- **Angular DI in route lifecycles** — `inject()` works in `beforeLoad`, `loader`, `shouldReload`, and TanStack Start `server.handlers`
- **SSR & hydration ready** — compatible with `@analogjs/tanstack-angular-start`

## Quick Start

Define a root route and child routes:

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  Link,
  Outlet,
  createFileRoute,
  createRootRoute,
} from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-root-layout',
  imports: [Link, Outlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav>
      <a link="/" [linkActive]="{ exact: true, class: 'font-bold' }">Home</a>
      <a link="/posts" linkActive="font-bold">Posts</a>
    </nav>
    <outlet />
  `,
})
class RootLayoutComponent {}

export const Route = createRootRoute({
  component: () => RootLayoutComponent,
});
```

Create and provide the router in your Angular application:

```ts
import { createRouter, provideRouter } from '@analogjs/tanstack-angular-router';
import { routeTree } from './routeTree.gen';

const router = createRouter({ routeTree });

declare module '@analogjs/tanstack-angular-router' {
  interface Register {
    router: typeof router;
  }
}

// In ApplicationConfig providers:
// providers: [provideRouter(router)]
```

Read loader data or params in a route component using signals:

```ts
@Component({
  selector: 'app-post',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (post(); as currentPost) {
      <h1>{{ currentPost.title }}</h1>
      <p>{{ currentPost.body }}</p>
    }
  `,
})
class PostComponent {
  protected readonly post = Route.loaderData();
}
```
