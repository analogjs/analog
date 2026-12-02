import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createMemoryHistory } from '@tanstack/history';
import { describe, expect, it, vi } from 'vitest';
import {
  RouterRoot,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  provideRouter,
} from '../src';

@Component({
  selector: 'test-lazy-page',
  template: `<h1>Loaded Lazily!</h1>`,
})
class LazyPageComponent {}

@Component({
  selector: 'test-host',
  imports: [RouterRoot],
  template: `<router-root />`,
})
class TestHostComponent {}

describe('lazyRouteComponent', () => {
  it('preloads and unwraps factory exports from code-split route modules', async () => {
    const importer = vi.fn(async () => ({
      component: () => LazyPageComponent,
    }));

    const lazyComp = lazyRouteComponent(importer, 'component');
    expect(lazyComp()).toBeUndefined();

    const first = await lazyComp.preload?.();
    const second = await lazyComp.preload?.();

    expect(importer).toHaveBeenCalledTimes(1);
    expect(first).toBe(LazyPageComponent);
    expect(second).toBe(LazyPageComponent);
    expect(lazyComp()).toBe(LazyPageComponent);
  });

  it('evicts a rejected preload promise so a subsequent preload retries', async () => {
    let attempts = 0;
    const importer = vi.fn(async () => {
      attempts++;
      if (attempts === 1) {
        throw new Error('transient network error');
      }
      return { component: () => LazyPageComponent };
    });

    const lazyComp = lazyRouteComponent(importer, 'component');
    await expect(lazyComp.preload?.()).rejects.toThrow(
      'transient network error',
    );
    const recovered = await lazyComp.preload?.();

    expect(importer).toHaveBeenCalledTimes(2);
    expect(recovered).toBe(LazyPageComponent);
  });

  it('preloads and renders lazy route components inside RouterRoot', async () => {
    const rootRoute = createRootRoute({});
    const lazyRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/',
      component: lazyRouteComponent(
        async () => ({ component: () => LazyPageComponent }),
        'component',
      ),
    });
    const router = createRouter({
      routeTree: rootRoute.addChildren([lazyRoute]),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    });

    await render(TestHostComponent, {
      providers: [provideRouter(router)],
    });

    expect(await screen.findByText('Loaded Lazily!')).toBeInTheDocument();
  });
});
