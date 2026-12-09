import { provideZonelessChangeDetection } from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import { provideRouter } from '@analogjs/tanstack-angular-router';
import {
  StartClient,
  getClientStartProviders,
  hydrateStart,
} from '@analogjs/tanstack-angular-start/client';

void hydrateStart().then((router) =>
  bootstrapApplication(StartClient, {
    providers: [
      provideZonelessChangeDetection(),
      provideClientHydration(withEventReplay()),
      provideRouter(router),
      ...getClientStartProviders(),
    ],
  }),
);
