import { createServerFn } from '@analogjs/tanstack-angular-start';

export type User = {
  id: number;
  name: string;
  email: string;
};

type UpstreamUser = {
  id: number;
  name: string;
  email: string;
};

export const fetchUsers = createServerFn({ method: 'GET' }).handler(
  async (): Promise<Array<User>> => {
    const res = await fetch('https://jsonplaceholder.typicode.com/users');
    if (!res.ok) {
      throw new Error('Unexpected status code');
    }

    const data = (await res.json()) as Array<UpstreamUser>;
    return data.slice(0, 10).map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
    }));
  },
);

export const fetchUser = createServerFn({ method: 'GET' })
  .validator((userId: string) => userId)
  .handler(async ({ data: userId }): Promise<User> => {
    try {
      const res = await fetch(
        `https://jsonplaceholder.typicode.com/users/${encodeURIComponent(userId)}`,
      );
      if (!res.ok) {
        throw new Error('Unexpected status code');
      }

      const user = (await res.json()) as UpstreamUser;
      return {
        id: user.id,
        name: user.name,
        email: user.email,
      };
    } catch {
      throw new Error('Failed to fetch user');
    }
  });
