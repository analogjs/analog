import { ChangeDetectionStrategy, Component } from '@angular/core';
import { createRoute } from 'tanstack-angular-router-experimental';
import { postsRoute } from './posts.route';

@Component({
  selector: 'app-posts-index',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div>Select a post.</div>`,
})
export class PostsIndexComponent {}

export const postsIndexRoute = createRoute({
  getParentRoute: () => postsRoute,
  path: '/',
  component: () => PostsIndexComponent,
});
