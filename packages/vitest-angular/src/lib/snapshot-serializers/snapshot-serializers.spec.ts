import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createAngularFixtureSnapshotSerializer,
  createHtmlCommentSnapshotSerializer,
  createNoNgAttributesSnapshotSerializer,
} from '../../../snapshot-serializers';

expect.addSnapshotSerializer(createAngularFixtureSnapshotSerializer());
expect.addSnapshotSerializer(createHtmlCommentSnapshotSerializer());
expect.addSnapshotSerializer(createNoNgAttributesSnapshotSerializer());

const ngbNavPanelPattern = /^ngb-nav-\d+-panel$/;

expect.addSnapshotSerializer({
  test(val) {
    return (
      typeof Element !== 'undefined' &&
      val instanceof Element &&
      ['id', 'aria-controls', 'aria-labelledby'].some((attr) =>
        ngbNavPanelPattern.test(val.getAttribute(attr) ?? ''),
      )
    );
  },
  serialize(val, config, indentation, depth, refs, printer) {
    const clone = val.cloneNode(true) as Element;
    for (const attr of ['id', 'aria-controls', 'aria-labelledby']) {
      if (ngbNavPanelPattern.test(clone.getAttribute(attr) ?? '')) {
        clone.removeAttribute(attr);
      }
    }
    return printer(clone, config, indentation, depth, refs);
  },
});

describe('@analogjs/vitest-angular/snapshot-serializers', () => {
  it('declares the ./snapshot-serializers subpath export in package.json', () => {
    const pkgJsonPath = resolve(import.meta.dirname, '../../../package.json');
    const pkgJson = JSON.parse(readFileSync(pkgJsonPath, 'utf-8')) as {
      exports?: Record<string, { types?: string; default?: string }>;
    };

    expect(pkgJson.exports?.['./snapshot-serializers']).toEqual({
      types: './dist/snapshot-serializers.d.ts',
      default: './dist/snapshot-serializers.js',
    });
  });

  it('exports all built-in snapshot serializer factories', () => {
    expect(typeof createAngularFixtureSnapshotSerializer).toBe('function');
    expect(typeof createHtmlCommentSnapshotSerializer).toBe('function');
    expect(typeof createNoNgAttributesSnapshotSerializer).toBe('function');
  });

  it('composes custom snapshot serializers with the built-in serializers via printer', () => {
    const nativeElement = Object.assign(document.createElement('app-tabs'), {
      innerHTML:
        '<div _ngcontent-a-c1="" id="ngb-nav-3-panel" aria-labelledby="ngb-nav-3"><!--container--><a id="ngb-nav-3" aria-controls="ngb-nav-3-panel" class="nav-link ng-star-inserted">Tab</a></div>',
    });

    class TabsComponent {
      static __annotations__ = [{ selector: 'app-tabs' }];
    }

    const fixture = {
      componentRef: {
        componentType: TabsComponent,
        location: { nativeElement },
      },
      componentInstance: {},
      nativeElement,
    };

    expect(fixture).toMatchInlineSnapshot(`
      <app-tabs>
        <div>

          <a
            class="nav-link"
          >
            Tab
          </a>
        </div>
      </app-tabs>
    `);
  });
});
