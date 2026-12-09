import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  Link,
  Outlet,
  createFileRoute,
} from '@analogjs/tanstack-angular-router';
import { fetchPosts } from '../app/utils/posts';

export const Route = createFileRoute('/posts')({
  head: () => ({
    meta: [
      { title: 'Posts | TanStack Start for Angular' },
      { name: 'description', content: 'Browse posts loaded via Angular DI.' },
    ],
  }),
  loader: () => fetchPosts(),
  component: () => PostsComponent,
});

@Component({
  selector: 'app-posts',
  imports: [Link, Outlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-2 flex gap-2">
      <ul class="list-disc pl-4">
        @for (post of postsWithMissing(); track post.id) {
          <li class="whitespace-nowrap">
            <a
              [link]="{ to: '/posts/$postId', params: { postId: post.postId } }"
              linkActive="text-black font-bold"
              class="block py-1 text-blue-800 hover:text-blue-600"
            >
              <div>{{ post.title.substring(0, 20) }}</div>
            </a>
          </li>
        }
      </ul>
      <hr />
      <outlet />
    </div>
  `,
})
class PostsComponent {
  private readonly posts = Route.loaderData();
  protected readonly postsWithMissing = computed(() => [
    ...(this.posts() ?? []).map((post) => ({
      ...post,
      postId: String(post.id),
    })),
    {
      id: 'i-do-not-exist',
      postId: 'i-do-not-exist',
      title: 'Non-existent Post',
    },
  ]);
}
