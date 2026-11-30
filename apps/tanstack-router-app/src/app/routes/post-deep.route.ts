import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Link, createRoute } from 'tanstack-angular-router-experimental';
import { PostErrorComponent } from '../components/post-error.component';
import { fetchPost } from '../utils/posts';
import { PostNotFoundComponent } from './post.route';
import { rootRoute } from './root.route';

export const postDeepRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/posts/$postId/deep',
  loader: ({ params: { postId } }) => fetchPost({ data: postId }),
  errorComponent: () => PostErrorComponent,
  notFoundComponent: () => PostNotFoundComponent,
  component: () => PostDeepComponent,
});

@Component({
  selector: 'app-post-deep',
  imports: [Link],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (post(); as currentPost) {
      <div class="p-2 space-y-2">
        <a link="/posts" class="block py-1 text-blue-800 hover:text-blue-600">
          ← All Posts
        </a>
        <h4 class="text-xl font-bold underline">{{ currentPost.title }}</h4>
        <div class="text-sm">{{ currentPost.body }}</div>
      </div>
    }
  `,
})
export class PostDeepComponent {
  protected readonly post = postDeepRoute.loaderData();
}
