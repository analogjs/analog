import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { Link, createRoute } from 'tanstack-angular-router-experimental';
import { NotFoundComponent } from '../components/not-found.component';
import { PostErrorComponent } from '../components/post-error.component';
import { fetchPost } from '../utils/posts';
import { postsRoute } from './posts.route';

@Component({
  selector: 'app-post-not-found',
  imports: [NotFoundComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-not-found message="Post not found" />`,
})
export class PostNotFoundComponent {}

export const postRoute = createRoute({
  getParentRoute: () => postsRoute,
  path: '$postId',
  loader: ({ params: { postId } }) => fetchPost({ data: postId }),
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
export class PostComponent {
  protected readonly post = postRoute.loaderData();
  protected readonly postId = computed(() => String(this.post()?.id ?? ''));
}
