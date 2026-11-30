import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  Link,
  Outlet,
  createRootRoute,
} from 'tanstack-angular-router-experimental';
import { TanstackRouterDevtools } from 'tanstack-angular-router-devtools-experimental';
import appCss from '../../styles.css?url';
import { DefaultCatchBoundaryComponent } from '../components/default-catch-boundary.component';
import { NotFoundComponent } from '../components/not-found.component';

@Component({
  selector: 'app-root-layout',
  imports: [Link, Outlet, TanstackRouterDevtools],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2 flex gap-2 text-lg">
      <a link="/" [linkActive]="{ exact: true, class: 'font-bold' }">Home</a>
      <a link="/posts" linkActive="font-bold">Posts</a>
      <a link="/users" linkActive="font-bold">Users</a>
      <a link="/route-a" linkActive="font-bold">Pathless Layout</a>
      <a link="/deferred" linkActive="font-bold">Deferred</a>
      <a [link]="nonExistentRoute" linkActive="font-bold">
        This Route Does Not Exist
      </a>
    </div>
    <hr />
    <outlet />
    <tanstack-router-devtools position="bottom-right" />
  `,
})
export class RootLayoutComponent {
  protected readonly nonExistentRoute = '/this-route-does-not-exist' as never;
}

export const rootRoute = createRootRoute({
  head: () => ({
    meta: [
      {
        title:
          'TanStack Start for Angular | Type-Safe, Client-First, Full-Stack Angular Framework',
      },
      {
        name: 'description',
        content:
          'TanStack Start for Angular start-basic example powered by Vite, AnalogJS, and Nitro.',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
    ],
    scripts: [
      {
        src: '/customScript.js',
        type: 'text/javascript',
      },
    ],
  }),
  component: () => RootLayoutComponent,
  errorComponent: () => DefaultCatchBoundaryComponent,
  notFoundComponent: () => NotFoundComponent,
});
