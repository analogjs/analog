import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';

@Component({
  selector: 'app-posts-index',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>Select a post.</div>`,
})
class PostsIndexComponent {}

export const Route = createFileRoute('/posts/')({
  component: () => PostsIndexComponent,
});
