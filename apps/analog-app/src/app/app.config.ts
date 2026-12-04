import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  provideContent,
  withMarkdownRenderer,
} from '@analogjs/content/signals';
import type { ApplicationConfig } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import {
  provideFileRouter,
  withExtraRoutes,
  withJsonLd,
  withMetaTags,
  withNavigationErrorHandler,
  withRequestContext,
  withTitleStrategy,
} from '@analogjs/router/signals';
import { withContentRoutes } from '@analogjs/router/content/signals';

const fallbackRoutes = [
  { path: 'about', loadComponent: () => import('./about') },
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideFileRouter(
      withRequestContext(),
      withTitleStrategy(),
      withMetaTags(),
      withJsonLd(),
      withNavigationErrorHandler(console.error),
      withContentRoutes(),
      withExtraRoutes(fallbackRoutes),
    ),
    provideHttpClient(withFetch()),
    provideContent(withMarkdownRenderer()),
    // Hydration must be configured for both server and client bootstraps so
    // SSR can serialize the metadata the browser uses to hydrate.
    provideClientHydration(withEventReplay()),
  ],
};
