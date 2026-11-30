export type PersonData = {
  name: string;
  randomNumber: number;
};

export async function fetchPerson(
  name: string,
  slow = false,
): Promise<PersonData> {
  const params = new URLSearchParams({ name });
  if (slow) {
    params.set('slow', 'true');
  }

  const res = await fetch(`/api/deferred?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Failed to fetch person');
  }

  return (await res.json()) as PersonData;
}
