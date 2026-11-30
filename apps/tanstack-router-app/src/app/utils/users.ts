export type User = {
  id: number;
  name: string;
  email: string;
};

export async function fetchUsers(): Promise<Array<User>> {
  const res = await fetch('/api/users');
  if (!res.ok) {
    throw new Error('Unexpected status code');
  }

  return (await res.json()) as Array<User>;
}

export async function fetchUser(userId: string): Promise<User> {
  try {
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}`);
    if (!res.ok) {
      throw new Error('Unexpected status code');
    }

    return (await res.json()) as User;
  } catch {
    throw new Error('Failed to fetch user');
  }
}
