import { computed, inject } from '@angular/core';
import {
  CONTENT_ROUTER_ADAPTER,
  type ContentFileLoader,
  ContentRenderer,
  type ContentRouterAdapter,
  MarkdownRouteComponent,
  parseContentFile,
} from '@analogjs/content/signals';

import {
  ANALOG_EXTRA_ROUTE_FILE_SOURCES,
  type ExtraRouteFileSource,
} from '../../../src/lib/route-files';
import type { RouteExport } from '../../../signals/src/analog/models';
import type { RouterFeature } from '../../../signals/src/provide_router';
import { Router } from '../../../signals/src/router';

declare const Zone: any;
const isNgZoneEnabled = typeof Zone !== 'undefined' && !!Zone.root;

type RenderResult = string | { content: string };
type ContentRendererLike = {
  render: (content: string) => Promise<RenderResult>;
};

/**
 * This variable reference is replaced with a glob of all content routes by
 * `@analogjs/platform`'s router Vite plugin.
 */
export const ANALOG_CONTENT_ROUTE_FILES: Record<
  string,
  () => Promise<unknown>
> = {};

function toMarkdownModule(
  markdownFileFactory: ContentFileLoader,
): () => Promise<RouteExport> {
  return async () => {
    const markdownFile = await (isNgZoneEnabled
      ? Zone.root.run(markdownFileFactory)
      : markdownFileFactory());

    const { content, attributes } = await parseContentFile(markdownFile);
    const { title, meta, jsonLd } = attributes;

    return {
      default: MarkdownRouteComponent,
      routeMeta: {
        data: { _analogContent: content },
        title,
        meta,
        jsonLd,
        resolve: {
          renderedAnalogContent: async () => {
            const contentRenderer = inject<any>(
              ContentRenderer as any,
            ) as ContentRendererLike;
            const rendered = await contentRenderer.render(content);
            return typeof rendered === 'string' ? rendered : rendered.content;
          },
        },
      },
    };
  };
}

function createContentRouterAdapter(): ContentRouterAdapter {
  const router = inject(Router);
  const leaf = computed(() => {
    router.urlTree();
    let current = router.rootRoute;
    while (current.firstChild) {
      current = current.firstChild;
    }
    return current;
  });

  return {
    params: computed(() => leaf().params()),
    data: computed(() => leaf().data()),
    navigateByUrl: (url: string) => router.navigateByUrl(url),
  };
}

export function withContentRoutes(): RouterFeature<101> {
  return {
    ɵkind: 101,
    ɵproviders: [
      {
        provide: CONTENT_ROUTER_ADAPTER,
        useFactory: createContentRouterAdapter,
      },
      {
        provide: ANALOG_EXTRA_ROUTE_FILE_SOURCES,
        multi: true,
        useValue: {
          files: ANALOG_CONTENT_ROUTE_FILES,
          resolveModule: (
            filename: string,
            fileLoader: () => Promise<unknown>,
          ) =>
            (filename.endsWith('.md')
              ? toMarkdownModule(fileLoader as ContentFileLoader)
              : (fileLoader as () => Promise<RouteExport>)) as any,
        } satisfies ExtraRouteFileSource,
      },
    ],
  };
}
