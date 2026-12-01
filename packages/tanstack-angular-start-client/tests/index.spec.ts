import { InjectionToken } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';
import { StartClient, getClientStartProviders, hydrateStart } from '../src';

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
});
