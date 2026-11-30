import { Injectable } from '@angular/core';
import { notFound } from 'tanstack-angular-router-experimental';

export type PostType = {
  id: number;
  title: string;
  body: string;
};

@Injectable({ providedIn: 'root' })
export class PostsApiService {
  async listPosts(limit = 10): Promise<Array<PostType>> {
    const res = await fetch('https://jsonplaceholder.typicode.com/posts');
    if (!res.ok) {
      throw new Error('Failed to fetch posts');
    }

    const posts = (await res.json()) as Array<PostType>;
    return posts.slice(0, limit);
  }

  async getPost(postId: string): Promise<PostType> {
    const res = await fetch(
      `https://jsonplaceholder.typicode.com/posts/${encodeURIComponent(postId)}`,
    );
    if (!res.ok) {
      if (res.status === 404) {
        throw notFound();
      }

      throw new Error('Failed to fetch post');
    }

    return (await res.json()) as PostType;
  }
}
