import { describe, expect, it } from 'vitest';
import { StartClient, hydrateStart } from '../src';

describe('tanstack-angular-start-client', () => {
  it('exports StartClient and hydrateStart', () => {
    expect(StartClient).toBeDefined();
    expect(typeof hydrateStart).toBe('function');
  });
});
