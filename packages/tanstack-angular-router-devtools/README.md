# `@analogjs/tanstack-angular-router-devtools`

Angular Devtools directive for `@analogjs/tanstack-angular-router`, wrapping `@tanstack/router-devtools-core`.

## Usage

Import `TanstackRouterDevtools` into your root layout component and place `<tanstack-router-devtools />` in the template. By default it only renders in development mode (`isDevMode()`).

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Outlet } from '@analogjs/tanstack-angular-router';
import { TanstackRouterDevtools } from '@analogjs/tanstack-angular-router-devtools';

@Component({
  selector: 'app-root-layout',
  imports: [Outlet, TanstackRouterDevtools],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <outlet />
    <tanstack-router-devtools position="bottom-right" />
  `,
})
export class RootLayoutComponent {}
```

## Inputs

| Input           | Type                                                           | Default         | Description                                    |
| --------------- | -------------------------------------------------------------- | --------------- | ---------------------------------------------- |
| `position`      | `'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'bottom-left'` | Corner placement of the floating toggle button |
| `initialIsOpen` | `boolean`                                                      | `false`         | Open the devtools panel initially              |
| `show`          | `boolean`                                                      | `isDevMode()`   | Control whether devtools mount                 |
| `router`        | `NgRouter`                                                     | Injected router | Optional explicit router instance              |
