import { defineEventHandler, setResponseHeader } from 'h3';

type UpstreamUser = {
  id: number;
  name: string;
  email: string;
};

export default defineEventHandler(async (event) => {
  console.info('GET /api/users @', event.path);
  setResponseHeader(event, 'x-test-parent', 'true');
  setResponseHeader(event, 'x-test', 'true');
  setResponseHeader(event, 'x-users', 'true');

  const res = await fetch('https://jsonplaceholder.typicode.com/users');
  if (!res.ok) {
    throw new Error('Failed to fetch users');
  }

  const data = (await res.json()) as Array<UpstreamUser>;
  const list = data.slice(0, 10);

  return list.map((u) => ({ id: u.id, name: u.name, email: u.email }));
});
