import { ChangeDetectionStrategy, Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication,
} from '@angular/platform-server';
import { describe, expect, it } from 'vitest';
import {
  Link,
  Outlet,
  RouterRoot,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  provideRouter,
} from '../src';

describe('tanstack-angular-router SSR', () => {
  it('renders nested routes, loader data, and active link hrefs synchronously on the server', async () => {
    @Component({
      selector: 'ssr-root-layout',
      imports: [Link, Outlet],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `
        <nav>
          <a link="/" [linkActive]="{ exact: true, class: 'active-link' }">
            Home
          </a>
          <a link="/posts" linkActive="active-link">Posts</a>
        </nav>
        <main><outlet /></main>
      `,
    })
    class RootLayout {}

    const rootRoute = createRootRoute({
      component: () => RootLayout,
    });

    const postsRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/posts',
      loader: async () => [{ id: '1', title: 'Hello SSR' }],
      component: () => PostsLayout,
    });

    @Component({
      selector: 'ssr-posts',
      imports: [Outlet],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `
        <section>
          @for (post of posts(); track post.id) {
            <h2>{{ post.title }}</h2>
          }
          <outlet />
        </section>
      `,
    })
    class PostsLayout {
      protected readonly posts = postsRoute.loaderData();
    }

    const postDetailRoute = createRoute({
      getParentRoute: () => postsRoute,
      path: '$postId',
      loader: async ({ params }) => ({
        id: params.postId,
        body: `Body for post ${params.postId}`,
      }),
      component: () => PostDetail,
    });

    @Component({
      selector: 'ssr-post-detail',
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<p>{{ post()?.body }}</p>`,
    })
    class PostDetail {
      protected readonly post = postDetailRoute.loaderData();
    }

    const routeTree = rootRoute.addChildren([
      postsRoute.addChildren([postDetailRoute]),
    ]);

    const router = createRouter({
      routeTree,
      isServer: true,
      history: createMemoryHistory({ initialEntries: ['/posts/42'] }),
    });

    await router.load();

    @Component({
      selector: 'app-root',
      imports: [RouterRoot],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<router-root />`,
    })
    class AppRoot {}

    const html = await renderApplication(
      (context) =>
        bootstrapApplication(
          AppRoot,
          {
            providers: [provideServerRendering(), provideRouter(router)],
          },
          context,
        ),
      {
        document:
          '<!doctype html><html><body><app-root></app-root></body></html>',
        url: '/posts/42',
      },
    );

    expect(html).toContain('href="/posts"');
    expect(html).toContain('active-link');
    expect(html).toContain('Hello SSR');
    expect(html).toContain('Body for post 42');
  });
});
