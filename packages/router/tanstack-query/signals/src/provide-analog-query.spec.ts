import { Location } from '@angular/common';
import { SpyLocation } from '@angular/common/testing';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideTanStackQuery,
  QueryClient,
  dehydrate,
} from '@tanstack/angular-query';
import { describe, expect, it } from 'vitest';

import {
  provideRouter,
  Router,
  RouterOutlet,
  withDisabledInitialNavigation,
  withResolvers,
} from '../../../signals/src/index';
import { ANALOG_QUERIES_KEY, provideAnalogQuery } from './index';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
class ShellComponent {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p>posts</p>`,
})
class PostsComponent {}

describe('@analogjs/router/tanstack-query/signals provideAnalogQuery', () => {
  it('hydrates QueryClient from route load[ANALOG_QUERIES_KEY] during navigation', async () => {
    const serverClient = new QueryClient();
    serverClient.setQueryData(['posts'], [{ id: 1, title: 'Hello' }]);
    const dehydrated = dehydrate(serverClient);

    const browserClient = new QueryClient();

    TestBed.configureTestingModule({
      providers: [
        { provide: Location, useClass: SpyLocation },
        provideTanStackQuery(() => browserClient),
        provideAnalogQuery(),
        provideRouter(
          [
            {
              path: 'posts',
              component: PostsComponent,
              resolve: {
                load: async () => ({
                  [ANALOG_QUERIES_KEY]: dehydrated,
                }),
              },
            },
          ],
          withDisabledInitialNavigation(),
          withResolvers(),
        ),
      ],
    });

    const fixture = TestBed.createComponent(ShellComponent);
    const router = TestBed.inject(Router);
    await fixture.whenStable();

    await router.navigateByUrl('/posts');
    await fixture.whenStable();

    expect(browserClient.getQueryData(['posts'])).toEqual([
      { id: 1, title: 'Hello' },
    ]);
  });
});
