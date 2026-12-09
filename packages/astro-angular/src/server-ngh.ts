import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import type { EnvironmentProviders, Provider, Type } from '@angular/core';
import {
  createComponent,
  reflectComponentType,
  provideZonelessChangeDetection,
  DOCUMENT,
  APP_ID,
} from '@angular/core';
import {
  provideServerRendering,
  renderApplication,
  ɵSERVER_CONTEXT,
  platformServer,
} from '@angular/platform-server';
import {
  createApplication,
  type HydrationFeature,
  type HydrationFeatureKind,
  provideClientHydration,
  type BootstrapContext,
} from '@angular/platform-browser';
import type { AstroComponentMetadata, SSRLoadedRendererValue } from 'astro';
import { getContext, incrementId, type RendererContext } from './context.ts';
import { ID_PROP_NAME } from './id.ts';
import {
  createInputBindings,
  getComponentElementTag,
  registerRootComponent,
} from './create-component.ts';
import { buildProjectableNodes, markProjectableNodes } from './projection.ts';

const require = createRequire(import.meta.url);
let jsActionContractScript: string | undefined = undefined;

const HYDRATION_SCRIPT_ID = 'ng-event-dispatch-contract';

function getHydrationScript(): string {
  jsActionContractScript ??=
    `<script type="text/javascript" id="${HYDRATION_SCRIPT_ID}">` +
    readFileSync(
      require.resolve('@angular/core/event-dispatch-contract.min.js'),
      'utf-8',
    ) +
    '</script>';
  return jsActionContractScript;
}

async function check(Component: Type<unknown>) {
  return !!reflectComponentType(Component);
}

async function renderToStaticMarkup(
  this: RendererContext,
  Component: Type<unknown> & {
    renderProviders?: (Provider | EnvironmentProviders)[];
    hydrationFeatures?: () => HydrationFeature<HydrationFeatureKind>[];
  },
  props: Record<string, unknown>,
  children: unknown,
  metadata?: AstroComponentMetadata,
) {
  const mirror = reflectComponentType(Component);

  if (!mirror) {
    // This should be unreachable: the `check` function verifies that Component is an Angular component.
    throw new Error(
      (metadata?.displayName || '<unknown component>') +
        ' is not an Angular component',
    );
  }

  const elementTag = getComponentElementTag(mirror);
  const ngAppId = props?.[ID_PROP_NAME] || incrementId(getContext(this.result));

  // When the platform ref is destroyed, it will reset ngServerMode back to `undefined` if it was not defined when it is
  // created. See https://github.com/angular/angular/blob/2ce0e98f79a02ddc550d00580e8e232cfed3bfb2/packages/platform-server/src/server.ts#L138
  globalThis.ngServerMode = true;

  const platformRef = platformServer();
  const document = platformRef.injector.get(DOCUMENT);

  // Incremental hydration requires the event dispatch script to be present.
  document.body.innerHTML = `${getHydrationScript()}<${elementTag} ${ID_PROP_NAME}="${ngAppId}"></${elementTag}>`;

  const hostElement = document.querySelector(elementTag) as Element;
  let projectableNodes = buildProjectableNodes(mirror, children, document);

  if (metadata?.hydrate && projectableNodes) {
    projectableNodes = markProjectableNodes(
      projectableNodes,
      String(ngAppId),
      document,
    );
  }

  const bootstrap = async (context?: BootstrapContext) => {
    const appRef = await createApplication(
      {
        providers: [
          provideServerRendering(),
          { provide: ɵSERVER_CONTEXT, useValue: 'analog' },
          provideZonelessChangeDetection(),
          metadata?.hydrate
            ? provideClientHydration(...(Component.hydrationFeatures?.() || []))
            : [],
          {
            provide: APP_ID,
            useValue: ngAppId,
          },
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

  // Remove the hydration script, so only one is present on the page.
  document.getElementById(HYDRATION_SCRIPT_ID)?.remove();

  const correctedHtml = styleTags + document.body.innerHTML;

  // renderApplication may have already destroyed the platform.
  if (!platformRef.destroyed) {
    platformRef.destroy();
  }

  return { html: correctedHtml };
}

export default {
  check,
  renderToStaticMarkup,
  renderHydrationScript: () => getHydrationScript(),
} satisfies SSRLoadedRendererValue;
