import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { Link, createFileRoute } from '@analogjs/tanstack-angular-router';
import { NotFoundComponent } from '../app/components/not-found.component';
import { PostErrorComponent } from '../app/components/post-error.component';
import { fetchPost } from '../app/utils/posts';

@Component({
  selector: 'app-post-not-found',
  imports: [NotFoundComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-not-found message="Post not found" />`,
})
class PostNotFoundComponent {}

export const Route = createFileRoute('/posts/$postId')({
  loader: ({ params: { postId } }) => fetchPost({ data: postId }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.title} | Posts`
          : 'Post | TanStack Start for Angular',
      },
    ],
  }),
  errorComponent: () => PostErrorComponent,
  notFoundComponent: () => PostNotFoundComponent,
  component: () => PostComponent,
});

@Component({
  selector: 'app-post',
  imports: [Link],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (post(); as currentPost) {
      <div class="space-y-2">
        <h4 class="text-xl font-bold underline">{{ currentPost.title }}</h4>
        <div class="text-sm">{{ currentPost.body }}</div>
        <a
          [link]="{ to: '/posts/$postId/deep', params: { postId: postId() } }"
          linkActive="text-black font-bold"
          class="inline-block py-1 text-blue-800 hover:text-blue-600"
        >
          Deep View
        </a>
      </div>
    }
  `,
})
class PostComponent {
  protected readonly post = Route.loaderData();
  protected readonly postId = computed(() => String(this.post()?.id ?? ''));
}
