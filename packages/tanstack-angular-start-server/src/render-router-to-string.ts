import {
  provideZonelessChangeDetection,
  type EnvironmentProviders,
  type Provider,
  type Type,
} from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication,
} from '@angular/platform-server';
import {
  composeSsrBodyScripts,
  escapeHtml,
  getScriptPreloadAttrs,
  getSsrBodyScriptParts,
  resolveManifestCssLink,
  type AnyRouter,
  type RouterManagedTag,
} from '@tanstack/router-core';
import { renderSsrHtmlResponse } from '@tanstack/router-core/ssr/server';
import { provideRouter } from '@analogjs/tanstack-angular-router';
import {
  START_REQUEST,
  getConfiguredAngularServerProviders,
  getServerEnvironmentInjector,
} from './di-context';
import { StartServer } from './start-server';

const DEFAULT_DOCUMENT = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <base href="/" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>`;

export interface RenderRouterToStringOptions {
  router: AnyRouter;
  responseHeaders: Headers;
  App?: Type<unknown>;
  document?: string;
  providers?: Array<Provider | EnvironmentProviders>;
}

function renderTagAttributes(
  attrs: Record<string, unknown> | undefined,
): string {
  if (!attrs) return '';
  let out = '';
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false || value === null) continue;
    const attrName = key === 'className' ? 'class' : key;
    if (value === true) {
      out += ` ${attrName}`;
    } else {
      out += ` ${attrName}="${escapeHtml(String(value))}"`;
    }
  }
  return out;
}

function renderManagedTag(tag: RouterManagedTag): string {
  const attrs = renderTagAttributes(
    (tag as { attrs?: Record<string, unknown> }).attrs,
  );
  const children =
    typeof (tag as { children?: unknown }).children === 'string'
      ? (tag as { children: string }).children
      : '';

  if (tag.tag === 'meta' || tag.tag === 'link') {
    return `<${tag.tag}${attrs} />`;
  }
  if (tag.tag === 'title') {
    return `<title${attrs}>${escapeHtml(children)}</title>`;
  }
  return `<${tag.tag}${attrs}>${children}</${tag.tag}>`;
}

function getMetaKey(entry: Record<string, unknown>): string | null {
  if (typeof entry['name'] === 'string') return `name:${entry['name']}`;
  if (typeof entry['property'] === 'string')
    return `property:${entry['property']}`;
  if (typeof entry['httpEquiv'] === 'string')
    return `http-equiv:${entry['httpEquiv']}`;
  if (typeof entry['http-equiv'] === 'string')
    return `http-equiv:${entry['http-equiv']}`;
  return null;
}

function collectHeadTags(router: AnyRouter): Array<string> {
  const tags: Array<string> = [];
  const matches = router.stores.matches.get();
  const manifest = router.ssr?.manifest;
  const seenLinks = new Set<string>();
  let latestTitle: string | undefined;
  const keyedMetas = new Map<string, Record<string, unknown>>();
  const unkeyedMetas: Array<Record<string, unknown>> = [];

  if (manifest?.inlineStyle) {
    tags.push(
      renderManagedTag({
        tag: 'style',
        attrs: manifest.inlineStyle.attrs,
        children: manifest.inlineStyle.children,
      }),
    );
  }

  for (const match of matches) {
    const manifestRoute = manifest?.routes?.[match.routeId];
    if (manifestRoute?.css) {
      for (const cssLink of manifestRoute.css) {
        const resolved = resolveManifestCssLink(cssLink);
        const rendered = `<link${renderTagAttributes({
          rel: 'stylesheet',
          ...resolved,
        })} />`;
        if (!seenLinks.has(rendered)) {
          seenLinks.add(rendered);
          tags.push(rendered);
        }
      }
    }
    if (manifestRoute?.preloads) {
      for (const preload of manifestRoute.preloads) {
        const attrs = getScriptPreloadAttrs(manifest, preload);
        const rendered = `<link${renderTagAttributes(attrs)} />`;
        if (!seenLinks.has(rendered)) {
          seenLinks.add(rendered);
          tags.push(rendered);
        }
      }
    }

    const metaList = (match as { meta?: Array<Record<string, unknown>> }).meta;
    if (Array.isArray(metaList)) {
      for (const entry of metaList) {
        if (!entry) continue;
        if ('title' in entry && typeof entry['title'] === 'string') {
          latestTitle = entry['title'];
          continue;
        }
        const key = getMetaKey(entry);
        if (key) {
          keyedMetas.set(key, entry);
        } else {
          unkeyedMetas.push(entry);
        }
      }
    }

    const linkList = (match as { links?: Array<Record<string, unknown>> })
      .links;
    if (Array.isArray(linkList)) {
      for (const entry of linkList) {
        if (!entry) continue;
        const rendered = `<link${renderTagAttributes({
          ...entry,
          'data-tsr-head': '',
        })} />`;
        if (!seenLinks.has(rendered)) {
          seenLinks.add(rendered);
          tags.push(rendered);
        }
      }
    }

    const headScripts = (
      match as { headScripts?: Array<Record<string, unknown>> }
    ).headScripts;
    if (Array.isArray(headScripts)) {
      for (const entry of headScripts) {
        if (!entry) continue;
        const { children, ...rest } = entry;
        tags.push(
          `<script${renderTagAttributes(rest)}>${typeof children === 'string' ? children : ''}</script>`,
        );
      }
    }
  }

  if (latestTitle !== undefined) {
    tags.push(`<title>${escapeHtml(latestTitle)}</title>`);
  }
  for (const entry of [...keyedMetas.values(), ...unkeyedMetas]) {
    tags.push(
      `<meta${renderTagAttributes({ ...entry, 'data-tsr-head': '' })} />`,
    );
  }

  return tags;
}

function collectBodyScripts(router: AnyRouter): Array<string> {
  const matches = router.stores.matches.get();
  const bodyParts = getSsrBodyScriptParts(
    matches,
    router.ssr?.manifest,
    router.options.ssr?.nonce,
  );
  const initialHydration = router.serverSsr?.takeInitialHydrationScriptTags();
  const scripts = composeSsrBodyScripts(bodyParts, initialHydration);
  return scripts.map(renderManagedTag);
}

export async function renderRouterToString({
  router,
  responseHeaders,
  App = StartServer,
  document = DEFAULT_DOCUMENT,
  providers = [],
}: RenderRouterToStringOptions): Promise<Response> {
  return renderSsrHtmlResponse({
    router,
    responseHeaders,
    render: async () => {
      const requestInjector = getServerEnvironmentInjector();
      const activeRequest = requestInjector?.get(START_REQUEST, null);

      const renderedHtml = await renderApplication(
        (context) =>
          bootstrapApplication(
            App,
            {
              providers: [
                provideZonelessChangeDetection(),
                provideClientHydration(withEventReplay()),
                provideServerRendering(),
                provideRouter(router),
                ...(activeRequest
                  ? [{ provide: START_REQUEST, useValue: activeRequest }]
                  : []),
                ...getConfiguredAngularServerProviders(),
                ...providers,
              ],
            },
            context,
          ),
        {
          document,
          url: router.state.location.href || '/',
        },
      );

      const headTags = collectHeadTags(router).join('\n');
      const bodyScripts = collectBodyScripts(router).join('\n');

      let html = renderedHtml.replace(/^<!doctype html>\s*/i, '');
      if (headTags && html.includes('</head>')) {
        html = html.replace('</head>', `${headTags}\n</head>`);
      }
      if (bodyScripts && html.includes('</body>')) {
        html = html.replace('</body>', `${bodyScripts}\n</body>`);
      }

      return html;
    },
  });
}
