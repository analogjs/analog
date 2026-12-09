import { describe, expect, it } from 'vitest';
import type { Plugin } from 'vite';
import { encapsulateStyle } from '@angular/compiler';
import {
  loadComponentStyle,
  resolveComponentStyleId,
} from './angular-build-context';
import { angular } from './angular-vite-plugin';
import {
  encapsulationPlugin as encapsulateComponentStylesPlugin,
  encapsulateViteCssOutput,
  getComponentStyleSheetMeta,
  getComponentStyleWrapperId,
  isComponentStyleSheet,
  isComponentStyleWrapper,
  isDirectComponentStyleSheet,
} from './encapsulation-plugin';
import {
  AnalogStylesheetRegistry,
  registerStylesheetContent,
} from './stylesheet-registry';

const HOST_CSS = ':host { display: block; }\n.wrapper { color: red; }';
const COMPONENT_ID = 'ng-c3153525609';
const EMULATED_ID = `/src/app/card.component.scss?direct&ngcomp=${COMPONENT_ID}&e=0`;

function runTransform(plugin: Plugin, code: string, id: string) {
  const hook = plugin.transform;
  if (!hook) {
    throw new Error('expected transform hook');
  }
  const handler = typeof hook === 'function' ? hook : hook.handler;
  return handler.call({} as ThisParameterType<typeof handler>, code, id);
}

describe('component stylesheet id helpers', () => {
  it('detects liveReload component stylesheet ids', () => {
    expect(isComponentStyleSheet(EMULATED_ID)).toBe(true);
    expect(isComponentStyleSheet('/src/app/card.component.scss')).toBe(false);
    expect(isComponentStyleSheet('/src/app/card.component.ts')).toBe(false);
  });

  it('detects stylesheet ids that carry ngcomp without a component id', () => {
    expect(isComponentStyleSheet('/abc123.css?ngcomp&e=2')).toBe(true);
    expect(isComponentStyleSheet('/abc123.css?direct&ngcomp&e=3')).toBe(true);
    expect(isComponentStyleSheet('/abc123.css?e=2&ngcomp')).toBe(true);
    expect(isComponentStyleSheet('/abc123.css?ngcompat=1')).toBe(false);
    expect(isComponentStyleSheet('/abc123.css?x=ngcomp&e=2')).toBe(false);
  });

  it('derives the wrapper id from a direct stylesheet id with or without a component id', () => {
    expect(isDirectComponentStyleSheet('/abc123.css?direct&ngcomp&e=2')).toBe(
      true,
    );
    expect(isDirectComponentStyleSheet(EMULATED_ID)).toBe(true);
    expect(isDirectComponentStyleSheet('/abc123.css?direct&ngcompat=1')).toBe(
      false,
    );
    expect(isComponentStyleWrapper('/abc123.css?ngcomp&e=2')).toBe(true);
    expect(isComponentStyleWrapper('/abc123.css?ngcomp=ng-c1&e=0')).toBe(true);
    expect(isComponentStyleWrapper('/abc123.css?direct&ngcomp&e=2')).toBe(
      false,
    );
    expect(isComponentStyleWrapper('/abc123.css?ngcompat=1')).toBe(false);
    expect(getComponentStyleWrapperId('/abc123.css')).toBe('/abc123.css');
    expect(getComponentStyleWrapperId('/abc123.css?direct&ngcomp&e=2')).toBe(
      '/abc123.css?ngcomp&e=2',
    );
    expect(getComponentStyleWrapperId(EMULATED_ID)).toBe(
      `/src/app/card.component.scss?ngcomp=${COMPONENT_ID}&e=0`,
    );
  });

  it('serves a stylesheet requested without a component id', () => {
    const registry = new AnalogStylesheetRegistry();
    const stylesheetId = registerStylesheetContent(registry, {
      code: '.demo { color: red; }',
      containingFile: '/project/src/app/demo.component.ts',
      className: 'DemoComponent',
      order: 0,
      inlineStylesExtension: 'css',
    });
    const request = `/${stylesheetId}?ngcomp&e=2`;

    expect(resolveComponentStyleId(request, registry)).toBe(
      '/project/src/app/demo.component.ts.DemoComponent-0.css?ngcomp&e=2',
    );
    expect(loadComponentStyle(request, registry)).toBe('.demo { color: red; }');
  });

  it('maps Angular ViewEncapsulation numbers from the e query param', () => {
    expect(getComponentStyleSheetMeta(EMULATED_ID)).toEqual({
      componentId: COMPONENT_ID,
      encapsulation: 'emulated',
    });
    expect(
      getComponentStyleSheetMeta(
        `/src/app/card.component.scss?ngcomp=${COMPONENT_ID}&e=2`,
      ),
    ).toEqual({
      componentId: COMPONENT_ID,
      encapsulation: 'none',
    });
    expect(
      getComponentStyleSheetMeta(
        `/src/app/card.component.scss?ngcomp=${COMPONENT_ID}&e=3`,
      ),
    ).toEqual({
      componentId: COMPONENT_ID,
      encapsulation: 'shadow',
    });
  });

  it('leaves encapsulation undefined when e is missing or unknown', () => {
    expect(
      getComponentStyleSheetMeta(
        `/src/app/card.component.scss?ngcomp=${COMPONENT_ID}`,
      ).encapsulation,
    ).toBeUndefined();
    expect(
      getComponentStyleSheetMeta(
        `/src/app/card.component.scss?ngcomp=${COMPONENT_ID}&e=9`,
      ).encapsulation,
    ).toBeUndefined();
  });

  it('decodes percent-encoded ^ in the Angular component id', () => {
    expect(
      getComponentStyleSheetMeta(
        '/src/app/card.component.scss?direct&ngcomp=ng%5Ec123&e=0',
      ).componentId,
    ).toBe('ng^c123');
    expect(
      getComponentStyleSheetMeta(
        '/src/app/card.component.scss?direct&ngcomp=ng%255Ec123&e=0',
      ).componentId,
    ).toBe('ng^c123');
  });
});

describe('encapsulateViteCssOutput', () => {
  it('rewrites :host in a Vite CSS JS module without touching surrounding code', () => {
    const input = [
      'import.meta.hot.accept();',
      `const __vite__css = ${JSON.stringify(HOST_CSS)}`,
      'export default __vite__css;',
    ].join('\n');

    const result = encapsulateViteCssOutput(input, COMPONENT_ID);
    const match = /const __vite__css = (".*")/.exec(result);

    expect(match).toBeTruthy();
    const css = JSON.parse(match![1]) as string;
    expect(css).toBe(encapsulateStyle(HOST_CSS, COMPONENT_ID));
    expect(css).not.toContain(':host {');
    expect(css).toContain(COMPONENT_ID);
    expect(result.startsWith('import.meta.hot.accept();\n')).toBe(true);
    expect(result.endsWith('export default __vite__css;')).toBe(true);
  });

  it('rewrites :host in raw CSS from a ?direct stylesheet request', () => {
    const result = encapsulateViteCssOutput(HOST_CSS, COMPONENT_ID);

    expect(result).toBe(encapsulateStyle(HOST_CSS, COMPONENT_ID));
    expect(result).not.toContain(':host {');
    expect(result).toContain('.wrapper');
  });
});

describe('encapsulateComponentStylesPlugin', () => {
  const plugin = encapsulateComponentStylesPlugin();

  it('runs after Vite CSS compilation', () => {
    expect(plugin.name).toBe('@analogjs/vite-plugin-angular:encapsulation');
    expect(plugin.enforce).toBe('post');
  });

  it('encapsulates emulated component styles so :host is valid CSS', () => {
    const code = `const __vite__css = ${JSON.stringify(HOST_CSS)}`;
    const result = runTransform(plugin, code, EMULATED_ID);

    expect(result).toEqual({
      code: encapsulateViteCssOutput(code, COMPONENT_ID),
      map: null,
    });
    if (result && typeof result === 'object' && 'code' in result) {
      expect(result.code).not.toContain(':host {');
    }
  });

  it('leaves non-component CSS untouched', () => {
    expect(runTransform(plugin, HOST_CSS, '/src/styles.scss')).toBeUndefined();
  });

  it('skips ShadowDom and None encapsulation', () => {
    const noneId = `/src/app/card.component.scss?direct&ngcomp=${COMPONENT_ID}&e=2`;
    const shadowId = `/src/app/card.component.scss?direct&ngcomp=${COMPONENT_ID}&e=3`;

    expect(runTransform(plugin, HOST_CSS, noneId)).toBeUndefined();
    expect(runTransform(plugin, HOST_CSS, shadowId)).toBeUndefined();
  });

  it('skips stylesheets without a component id', () => {
    expect(
      runTransform(
        plugin,
        HOST_CSS,
        '/src/app/card.component.scss?ngcomp=&e=0',
      ),
    ).toBeUndefined();
  });
});

describe('angular() plugin composition', () => {
  it('registers the encapsulate plugin when liveReload is requested', () => {
    const plugins = angular({ liveReload: true });

    expect(
      plugins.some(
        (plugin) =>
          plugin?.name === '@analogjs/vite-plugin-angular:encapsulation',
      ),
    ).toBe(true);
  });

  it('registers encapsulation for styles requested through analog.setup', () => {
    const plugins = angular();

    expect(
      plugins.some(
        (plugin) =>
          plugin?.name === '@analogjs/vite-plugin-angular:encapsulation',
      ),
    ).toBe(true);
  });
});
