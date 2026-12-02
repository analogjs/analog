import { InjectionToken } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';
import {
  StartClient,
  getClientStartProviders,
  hydrateStart,
  syncDocumentHead,
} from '../src';

describe('tanstack-angular-start-client', () => {
  afterEach(() => {
    delete (globalThis as { __TSS_START_OPTIONS__?: unknown })
      .__TSS_START_OPTIONS__;
  });

  it('exports StartClient and hydrateStart', () => {
    expect(StartClient).toBeDefined();
    expect(typeof hydrateStart).toBe('function');
  });

  it('returns shared providers followed by clientProviders from start options', () => {
    const SHARED_TOKEN = new InjectionToken<string>('SHARED_TOKEN');
    const CLIENT_TOKEN = new InjectionToken<string>('CLIENT_TOKEN');

    expect(getClientStartProviders()).toEqual([]);

    const sharedProvider = { provide: SHARED_TOKEN, useValue: 'shared' };
    const clientProvider = { provide: CLIENT_TOKEN, useValue: 'client' };
    (globalThis as { __TSS_START_OPTIONS__?: unknown }).__TSS_START_OPTIONS__ =
      {
        providers: [sharedProvider],
        clientProviders: [clientProvider],
      };

    expect(getClientStartProviders()).toEqual([sharedProvider, clientProvider]);
  });

  it('syncs title, meta overrides, and links in document.head across navigations', () => {
    document.head.innerHTML =
      '<link rel="stylesheet" href="/assets/app.css" data-tsr-head="" />';

    syncDocumentHead(document, [
      {
        meta: [
          { title: 'Root Title' },
          { name: 'description', content: 'Root desc' },
        ],
        links: [{ rel: 'stylesheet', href: '/assets/app.css' }],
      },
      {
        meta: [
          { title: 'Posts | Root' },
          { name: 'description', content: 'Posts desc' },
          { property: 'og:type', content: 'article' },
        ],
        links: [{ rel: 'canonical', href: 'https://example.com/posts' }],
      },
    ]);

    expect(document.title).toBe('Posts | Root');
    expect(
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute('content'),
    ).toBe('Posts desc');
    expect(
      document
        .querySelector('meta[property="og:type"]')
        ?.getAttribute('content'),
    ).toBe('article');
    expect(document.querySelectorAll('link[rel="stylesheet"]').length).toBe(1);
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toBe('https://example.com/posts');

    // Navigate back to root: child meta/canonical removed, parent meta restored, stylesheet kept
    syncDocumentHead(document, [
      {
        meta: [
          { title: 'Root Title' },
          { name: 'description', content: 'Root desc' },
        ],
        links: [{ rel: 'stylesheet', href: '/assets/app.css' }],
      },
    ]);

    expect(document.title).toBe('Root Title');
    expect(
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute('content'),
    ).toBe('Root desc');
    expect(document.querySelector('meta[property="og:type"]')).toBeNull();
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelectorAll('link[rel="stylesheet"]').length).toBe(1);
  });
});
