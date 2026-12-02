import type {
  EnvironmentProviders,
  Provider,
  ɵComponentType as ComponentType,
} from '@angular/core';
import {
  createComponent,
  reflectComponentType,
  provideZonelessChangeDetection,
  DOCUMENT,
} from '@angular/core';
import {
  provideServerRendering,
  renderApplication,
  ɵSERVER_CONTEXT,
  platformServer,
} from '@angular/platform-server';
import {
  createApplication,
  type BootstrapContext,
} from '@angular/platform-browser';
import {
  createInputBindings,
  getComponentElementTag,
  registerRootComponent,
} from './create-component.ts';
import { buildProjectableNodes } from './projection.ts';

function check(
  Component: ComponentType<unknown>,
  _props: Record<string, unknown>,
  _children: unknown,
): boolean {
  return !!reflectComponentType(Component);
}

async function renderToStaticMarkup(
  Component: ComponentType<unknown> & {
    renderProviders: (Provider | EnvironmentProviders)[];
  },
  props: Record<string, unknown>,
  children: unknown,
): Promise<{ html: string }> {
  const mirror = reflectComponentType(Component);

  if (!mirror) {
    // This should be unreachable: the `check` function verifies that Component is an Angular component.
    throw new Error(Component.name + ' is not an Angular component');
  }

  const elementTag = getComponentElementTag(mirror);

  // The SSR bundle can fold away platformServer's server-mode initialization.
  globalThis.ngServerMode = true;

  const platformRef = platformServer();
  const document = platformRef.injector.get(DOCUMENT);
  document.body.innerHTML = `<${elementTag}></${elementTag}>`;

  const hostElement = document.querySelector(elementTag) as Element;
  const projectableNodes = buildProjectableNodes(mirror, children, document);

  const bootstrap = async (context?: BootstrapContext) => {
    const appRef = await createApplication(
      {
        providers: [
          provideServerRendering(),
          { provide: ɵSERVER_CONTEXT, useValue: 'analog' },
          provideZonelessChangeDetection(),
          ...(Component.renderProviders || []),
        ],
      },
      context,
    );

    const componentRef = createComponent(Component, {
      environmentInjector: appRef.injector,
      hostElement,
      projectableNodes,
      bindings: createInputBindings(mirror, props),
    });

    registerRootComponent(appRef, componentRef);

    return appRef;
  };

  const html = await renderApplication(bootstrap, {
    document,
  });

  document.documentElement.innerHTML = html;
  let styleTags = '';

  document.head.childNodes.forEach((node) => {
    if (node.nodeName === 'STYLE') {
      styleTags += (node as HTMLElement).outerHTML;
    }
  });

  const correctedHtml = styleTags + document.body.innerHTML;

  // renderApplication may have already destroyed the platform.
  if (!platformRef.destroyed) {
    platformRef.destroy();
  }

  return { html: correctedHtml };
}

const renderer: {
  check: typeof check;
  renderToStaticMarkup: typeof renderToStaticMarkup;
} = {
  check: check,
  renderToStaticMarkup: renderToStaticMarkup,
};
export default renderer;
