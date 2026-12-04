import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CONTENT_ROUTER_ADAPTER } from '@analogjs/content/signals';
import { afterEach, describe, expect, it, vi } from 'vitest';

const {
  provideFileRouter,
  Router,
  RouterOutlet,
  withDisabledInitialNavigation,
  withExtraRoutes,
} = await vi.importActual<typeof import('../../../signals/src/index')>(
  '@analogjs/router/signals',
);

const { withContentRoutes } = await vi.importActual<typeof import('./index')>(
  '@analogjs/router/content/signals',
);

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
class ShellComponent {}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p id="post">Post</p>`,
})
class PostComponent {}

describe('@analogjs/router/content/signals', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('wires CONTENT_ROUTER_ADAPTER to the signals Router for params, data, and navigation', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideFileRouter(
          withDisabledInitialNavigation(),
          withContentRoutes(),
          withExtraRoutes([
            {
              path: 'blog/:slug',
              component: PostComponent,
              data: { renderedAnalogContent: '<p>Hello Markdown</p>' },
            },
          ]),
        ),
      ],
    });

    const fixture = TestBed.createComponent(ShellComponent);
    const router = TestBed.inject(Router);
    const adapter = TestBed.inject(CONTENT_ROUTER_ADAPTER);
    await fixture.whenStable();

    expect(await adapter.navigateByUrl('/blog/hello-signals')).toBe(true);
    await fixture.whenStable();

    expect(router.url()).toBe('/blog/hello-signals');
    expect(adapter.params()).toEqual({ slug: 'hello-signals' });
    expect(adapter.data()).toMatchObject({
      renderedAnalogContent: '<p>Hello Markdown</p>',
    });
  });
});
