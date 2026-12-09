import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { createFileRoute } from '@analogjs/tanstack-angular-router';
import { firstValueFrom } from 'rxjs';
import { POSTS_API_BASE_URL } from '../../app/tokens/api-base-url.token';
import type { User } from '../../app/utils/users';

export const Route = createFileRoute('/api/users/$userId')({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        console.info(`Fetching user by id=${params.userId}... @`, request.url);
        const http = inject(HttpClient);
        const baseUrl = inject(POSTS_API_BASE_URL);
        try {
          const user = await firstValueFrom(
            http.get<User>(
              `${baseUrl}/users/${encodeURIComponent(params.userId)}`,
            ),
          );

          return Response.json({
            id: user.id,
            name: user.name,
            email: user.email,
          });
        } catch (error) {
          console.error(error);
          return Response.json({ error: 'User not found' }, { status: 404 });
        }
      },
    },
  },
});
