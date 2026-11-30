import { inject } from '@angular/core';
import { createServerFn } from '@analogjs/tanstack-angular-start';
import { START_REQUEST } from '@analogjs/tanstack-angular-start/server';
import { PostsApiService, type PostType } from '../services/posts-api.service';
import { logMiddleware } from './logging-middleware';

export type { PostType };

export const fetchPost = createServerFn({ method: 'POST' })
  .validator((d: string) => d)
  .handler(async ({ data }) => {
    const postsApi = inject(PostsApiService);
    const request = inject(START_REQUEST, { optional: true });
    console.info(
      `Fetching post with id ${data}...`,
      request ? `(${request.method} ${new URL(request.url).pathname})` : '',
    );
    return postsApi.getPost(data);
  });

export const fetchPosts = createServerFn({ method: 'GET' })
  .middleware([logMiddleware])
  .handler(async () => {
    const postsApi = inject(PostsApiService);
    console.info('Fetching posts via Angular DI PostsApiService...');
    return postsApi.listPosts(10);
  });
