import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';
import { createMiddleware } from '@analogjs/tanstack-angular-start';
import { getRequestHeaders } from '@analogjs/tanstack-angular-start/server';
import { firstValueFrom } from 'rxjs';
import { POSTS_API_BASE_URL } from '../../app/tokens/api-base-url.token';
import type { User } from '../../app/utils/users';

const userLoggerMiddleware = createMiddleware().server(async ({ next }) => {
  console.info('In: /users');
  const headers = getRequestHeaders();
  console.info('Request Accept:', headers.get('accept') ?? '*/*');
  const result = await next();
  result.response.headers.set('x-users', 'true');
  console.info('Out: /users');
  return result;
});

const testParentMiddleware = createMiddleware().server(async ({ next }) => {
  console.info('In: testParentMiddleware');
  const result = await next();
  result.response.headers.set('x-test-parent', 'true');
  console.info('Out: testParentMiddleware');
  return result;
});

const testMiddleware = createMiddleware()
  .middleware([testParentMiddleware])
  .server(async ({ next }) => {
    console.info('In: testMiddleware');
    const result = await next();
    result.response.headers.set('x-test', 'true');
    console.info('Out: testMiddleware');
    return result;
  });

export const Route = createFileRoute('/api/users')({
  server: {
    middleware: [testMiddleware, userLoggerMiddleware],
    handlers: {
      GET: async ({ request }) => {
        console.info('GET /api/users @', request.url);
        const http = inject(HttpClient);
        const baseUrl = inject(POSTS_API_BASE_URL);
        const data = await firstValueFrom(
          http.get<Array<User>>(`${baseUrl}/users`),
        );

        const list = data.slice(0, 10);

        return Response.json(
          list.map((u) => ({ id: u.id, name: u.name, email: u.email })),
        );
      },
    },
  },
});
