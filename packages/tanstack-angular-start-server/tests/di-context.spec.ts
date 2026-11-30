import { Injectable, inject } from '@angular/core';
import { describe, expect, it } from 'vitest';
import {
  START_REQUEST,
  runInStartInjectionContext,
  runWithAngularServerContext,
} from '../src';

@Injectable({ providedIn: 'root' })
class ServerGreetingService {
  greet(name: string) {
    return `Hello from Angular DI, ${name}!`;
  }
}

describe('tanstack-angular-start-server DI bridge', () => {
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
});
