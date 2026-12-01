import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { notFound } from '@analogjs/tanstack-angular-router';
import { firstValueFrom } from 'rxjs';
import { POSTS_API_BASE_URL } from '../tokens/api-base-url.token';

export type PostType = {
  id: number;
  title: string;
  body: string;
};

@Injectable({ providedIn: 'root' })
export class PostsApiService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(POSTS_API_BASE_URL);

  async listPosts(limit = 10): Promise<Array<PostType>> {
    const posts = await firstValueFrom(
      this.http.get<Array<PostType>>(`${this.apiBaseUrl}/posts`),
    );
    return posts.slice(0, limit);
  }

  async getPost(postId: string): Promise<PostType> {
    try {
      return await firstValueFrom(
        this.http.get<PostType>(
          `${this.apiBaseUrl}/posts/${encodeURIComponent(postId)}`,
        ),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        throw notFound();
      }
      throw new Error('Failed to fetch post');
    }
  }
}
