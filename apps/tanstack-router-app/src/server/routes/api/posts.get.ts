import { defineEventHandler } from 'h3';

type UpstreamPost = {
  id: number;
  title: string;
  body: string;
};

export default defineEventHandler(async () => {
  console.info('Fetching posts...');
  const res = await fetch('https://jsonplaceholder.typicode.com/posts');
  if (!res.ok) {
    throw new Error('Failed to fetch posts');
  }

  const posts = (await res.json()) as Array<UpstreamPost>;
  return posts.slice(0, 10);
});
