import {
  bootstrapApplication,
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import { provideRouter } from 'tanstack-angular-router-experimental';
import { StartClient, hydrateStart } from '@tanstack/angular-start/client';

void hydrateStart().then((router) =>
  bootstrapApplication(StartClient, {
    providers: [
      provideClientHydration(withEventReplay()),
      provideRouter(router),
    ],
  }),
);
