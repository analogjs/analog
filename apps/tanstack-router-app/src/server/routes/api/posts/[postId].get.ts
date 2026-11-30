import { defineEventHandler, getRouterParam } from 'h3';

type UpstreamPost = {
  id: number;
  title: string;
  body: string;
};

export default defineEventHandler(async (event) => {
  const postId = getRouterParam(event, 'postId');
  console.info(`Fetching post with id ${postId}...`);

  const res = await fetch(
    `https://jsonplaceholder.typicode.com/posts/${postId}`,
  );
  if (!res.ok) {
    if (res.status === 404) {
      return Response.json({ error: 'Post not found' }, { status: 404 });
    }
    throw new Error('Failed to fetch post');
  }

  const post = (await res.json()) as UpstreamPost;
  return post;
});
