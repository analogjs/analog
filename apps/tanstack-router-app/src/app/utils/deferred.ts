import { createServerFn } from '@analogjs/tanstack-angular-start';

export type PersonData = {
  name: string;
  randomNumber: number;
};

export const personServerFn = createServerFn({ method: 'GET' })
  .validator((d: string) => d)
  .handler(({ data: name }): PersonData => {
    return { name, randomNumber: Math.floor(Math.random() * 100) };
  });

export const slowServerFn = createServerFn({ method: 'GET' })
  .validator((d: string) => d)
  .handler(async ({ data: name }): Promise<PersonData> => {
    await new Promise((r) => setTimeout(r, 1000));
    return { name, randomNumber: Math.floor(Math.random() * 100) };
  });
