import { defineEventHandler, getQuery } from 'h3';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const name = typeof query['name'] === 'string' ? query['name'] : 'Unknown';
  const slow = query['slow'] === 'true';

  if (slow) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  return {
    name,
    randomNumber: Math.floor(Math.random() * 100),
  };
});
