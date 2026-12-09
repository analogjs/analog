import { encapsulateStyle } from '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { encapsulationPlugin } from './encapsulation-plugin.js';

const transform = (code: string, id: string) => {
  const hook = encapsulationPlugin().transform as any;
  return (typeof hook === 'function' ? hook : hook.handler)(code, id) as
    | { code: string }
    | undefined;
};

describe('encapsulationPlugin', () => {
  it('rewrites :host for emulated component stylesheet requests', () => {
    const result = transform(
      ':host { display: block; }',
      '/abc123.css?direct&ngcomp=ng-c1&e=0',
    );

    expect(result?.code).toContain('[_nghost-ng-c1]');
    expect(result?.code).not.toContain(':host');
  });

  it('scopes a selector written across lines like its one-line form', () => {
    const result = transform(
      '.a\n  > .b { color: red; }',
      '/abc123.css?direct&ngcomp=ng-c1&e=0',
    );

    expect(result?.code).toBe(
      encapsulateStyle('.a > .b { color: red; }', 'ng-c1'),
    );
  });

  it('leaves requests without a component id untouched', () => {
    expect(transform(':host { display: block; }', '/abc123.css')).toBe(
      undefined,
    );
    expect(
      transform(':host { display: block; }', '/abc123.css?ngcomp=ng-c1&e=2'),
    ).toBe(undefined);
  });
});
