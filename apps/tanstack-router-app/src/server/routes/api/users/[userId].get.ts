import { defineEventHandler, getRouterParam } from 'h3';

type UpstreamUser = {
  id: number;
  name: string;
  email: string;
};

export default defineEventHandler(async (event) => {
  const userId = getRouterParam(event, 'userId');
  console.info(`Fetching user by id=${userId}... @`, event.path);

  try {
    const res = await fetch(
      `https://jsonplaceholder.typicode.com/users/${userId}`,
    );
    if (!res.ok) {
      throw new Error('Failed to fetch user');
    }

    const user = (await res.json()) as UpstreamUser;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
    };
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'User not found' }, { status: 404 });
  }
});
