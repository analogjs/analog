/// <reference types="vite/client" />

import { computed, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { from, Observable, of } from 'rxjs';
import { finalize, map, switchMap, tap } from 'rxjs/operators';

import type { ContentFile } from '../../src/lib/content-file';
import { CONTENT_FILES_TOKEN } from '../../src/lib/content-files-token';
import {
  CONTENT_LOCALE,
  withLocaleCandidates,
} from '../../src/lib/content-locale';
import { ContentRenderer } from '../../src/lib/content-renderer';
import {
  type ContentFileLoader,
  type ContentFileModule,
  parseContentFile,
} from '../../src/lib/parse-content-file';
import { RenderTaskService } from '../../src/lib/render-task.service';
import { waitFor } from '../../src/lib/utils/zone-wait-for';
import { CONTENT_ROUTER_ADAPTER } from './router-adapter';

function getContentFile<
  Attributes extends Record<string, any> = Record<string, any>,
>(
  contentFiles: Record<string, ContentFileLoader>,
  prefix: string,
  slug: string,
  fallback: string,
  renderTaskService: RenderTaskService,
  contentRenderer: ContentRenderer,
  locale?: string | null,
): Observable<ContentFile<Attributes | Record<string, never>>> {
  const normalizedFiles: Record<string, ContentFileLoader> = {};
  for (const [key, resolver] of Object.entries(contentFiles)) {
    const normalizedKey = key
      .replace(/^(?:.*?)\/content(?=\/)/, '/src/content')
      .replace(/\/{2,}/g, '/');
    normalizedFiles[normalizedKey] = resolver;
  }

  const base = `/src/content/${prefix}${slug}`.replace(/\/{2,}/g, '/');
  const candidates = [`${base}.md`, `${base}/index.md`];
  const allCandidates = withLocaleCandidates(candidates, locale);
  const matchKey = allCandidates.find((k) => k in normalizedFiles);
  const contentFile = matchKey ? normalizedFiles[matchKey] : undefined;
  const resolvedBase = (matchKey || `${base}.md`).replace(/\.md$/, '');

  if (!contentFile) {
    return of({
      filename: resolvedBase,
      attributes: {},
      slug: '',
      content: fallback,
      toc: [],
    });
  }

  const contentTask = renderTaskService.addRenderTask();
  return new Observable<string | ContentFileModule>((observer) => {
    waitFor(contentFile()).then((content) => {
      observer.next(content);
      observer.complete();
      setTimeout(() => renderTaskService.clearRenderTask(contentTask), 10);
    });
  }).pipe(
    switchMap((file) => parseContentFile<Attributes>(file)),
    switchMap(({ content, attributes }) =>
      from(contentRenderer.render(content)).pipe(
        map((rendered) => ({
          filename: resolvedBase,
          slug,
          attributes,
          content,
          toc: rendered.toc ?? [],
        })),
      ),
    ),
    finalize(() => {
      if (import.meta.env.SSR !== true) {
        renderTaskService.clearRenderTask(contentTask);
      }
    }),
  );
}

export function injectContent<
  Attributes extends Record<string, any> = Record<string, any>,
>(
  param:
    | string
    | { param: string; subdirectory: string }
    | { customFilename: string } = 'slug',
  fallback = 'No Content Found',
): Observable<ContentFile<Attributes | Record<string, never>>> {
  const contentFiles = inject(CONTENT_FILES_TOKEN);
  const contentRenderer = inject(ContentRenderer);
  const renderTaskService = inject(RenderTaskService);
  const locale = inject(CONTENT_LOCALE, { optional: true });
  const task = renderTaskService.addRenderTask();

  if (typeof param === 'string' || 'param' in param) {
    const prefix = typeof param === 'string' ? '' : `${param.subdirectory}/`;
    const paramKey = typeof param === 'string' ? param : param.param;
    const router = inject(CONTENT_ROUTER_ADAPTER);
    const slugSignal = computed<string | null>(() => {
      const value = router.params()[paramKey];
      return value == null ? null : String(value);
    });

    return toObservable(slugSignal).pipe(
      switchMap((slug) => {
        if (slug) {
          return getContentFile<Attributes>(
            contentFiles,
            prefix,
            slug,
            fallback,
            renderTaskService,
            contentRenderer,
            locale,
          );
        }
        return of({
          filename: '',
          slug: '',
          attributes: {},
          content: fallback,
          toc: [],
        });
      }),
      tap(() => renderTaskService.clearRenderTask(task)),
    );
  }

  return getContentFile<Attributes>(
    contentFiles,
    '',
    param.customFilename,
    fallback,
    renderTaskService,
    contentRenderer,
    locale,
  ).pipe(tap(() => renderTaskService.clearRenderTask(task)));
}
