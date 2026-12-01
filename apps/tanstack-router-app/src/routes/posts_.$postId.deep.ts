import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Link, createFileRoute } from '@analogjs/tanstack-angular-router';
import { NotFoundComponent } from '../app/components/not-found.component';
import { PostErrorComponent } from '../app/components/post-error.component';
import { fetchPost } from '../app/utils/posts';

@Component({
  selector: 'app-post-deep-not-found',
  imports: [NotFoundComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-not-found message="Post not found" />`,
})
class PostDeepNotFoundComponent {}

export const Route = createFileRoute('/posts_/$postId/deep')({
  loader: ({ params: { postId } }) => fetchPost({ data: postId }),
  errorComponent: () => PostErrorComponent,
  notFoundComponent: () => PostDeepNotFoundComponent,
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
class PostDeepComponent {
  protected readonly post = Route.loaderData();
}
