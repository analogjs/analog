import type { ApplicationConfig } from '@angular/core';
import { provideRouter } from 'tanstack-angular-router-experimental';
import { router } from './router';

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(router)],
};
