import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  createCsrfMiddleware,
  createStart,
} from '@analogjs/tanstack-angular-start';
import { POSTS_API_BASE_URL } from './app/tokens/api-base-url.token';

const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
});

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware],
  providers: [
    provideHttpClient(withFetch()),
    {
      provide: POSTS_API_BASE_URL,
      useValue: 'https://jsonplaceholder.typicode.com',
    },
  ],
}));
