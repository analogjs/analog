import { notFound } from 'tanstack-angular-router-experimental';

export type PostType = {
  id: number;
  title: string;
  body: string;
};

export async function fetchPosts(): Promise<Array<PostType>> {
  const res = await fetch('/api/posts');
  if (!res.ok) {
    throw new Error('Failed to fetch posts');
  }

  return (await res.json()) as Array<PostType>;
}

export async function fetchPost(postId: string): Promise<PostType> {
  const res = await fetch(`/api/posts/${encodeURIComponent(postId)}`);
  if (!res.ok) {
    if (res.status === 404) {
      throw notFound();
    }

    throw new Error('Failed to fetch post');
  }

  return (await res.json()) as PostType;
}
