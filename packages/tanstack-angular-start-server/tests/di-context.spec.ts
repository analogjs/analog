import { Injectable, InjectionToken, inject } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';
import {
  START_REQUEST,
  configureAngularServerProviders,
  runInStartInjectionContext,
  runWithAngularServerContext,
} from '../src';
import { setStartEntryServerProviders } from '../src/di-context';

@Injectable({ providedIn: 'root' })
class ServerGreetingService {
  greet(name: string) {
    return `Hello from Angular DI, ${name}!`;
  }
}

const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
const OVERRIDDEN_TOKEN = new InjectionToken<string>('OVERRIDDEN_TOKEN');

describe('tanstack-angular-start-server DI bridge', () => {
  afterEach(() => {
    setStartEntryServerProviders([]);
    configureAngularServerProviders([]);
  });

  it('resolves root services and per-request START_REQUEST inside runWithAngularServerContext', async () => {
    const req = new Request('http://localhost/api/test', {
      headers: { 'x-test-user': 'Brandon' },
    });

    const result = await runWithAngularServerContext(req, async () => {
      // Simulate crossing an async boundary (e.g. middleware -> serverFn)
      await Promise.resolve();
      return runInStartInjectionContext(() => {
        const svc = inject(ServerGreetingService);
        const request = inject(START_REQUEST);
        const user = request.headers.get('x-test-user') ?? 'Guest';
        return svc.greet(user);
      });
    });

    expect(result).toBe('Hello from Angular DI, Brandon!');
  });

  it('merges start-entry shared providers with explicit server providers', async () => {
    setStartEntryServerProviders([
      { provide: API_BASE_URL, useValue: 'https://api.example.com' },
      { provide: OVERRIDDEN_TOKEN, useValue: 'from-start-entry' },
    ]);
    configureAngularServerProviders([
      { provide: OVERRIDDEN_TOKEN, useValue: 'from-server-config' },
    ]);

    const result = await runWithAngularServerContext(
      new Request('http://localhost/posts'),
      () => ({
        baseUrl: inject(API_BASE_URL),
        overridden: inject(OVERRIDDEN_TOKEN),
      }),
    );

    expect(result).toEqual({
      baseUrl: 'https://api.example.com',
      overridden: 'from-server-config',
    });
  });
});
