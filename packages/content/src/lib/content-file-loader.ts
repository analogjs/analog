import { InjectionToken, Provider } from '@angular/core';
import { inject } from '@angular/core';

import { injectContentFilesMap } from './inject-content-files';
import type { ContentFileLoader } from './parse-content-file';

type ContentFileLoaderFunction = () => Promise<
  Record<string, ContentFileLoader>
>;

export const CONTENT_FILE_LOADER: InjectionToken<ContentFileLoaderFunction> =
  /* @__PURE__ */ new InjectionToken<ContentFileLoaderFunction>(
    '@analogjs/content/resource File Loader',
  );

export function injectContentFileLoader() {
  return inject(CONTENT_FILE_LOADER) as ContentFileLoaderFunction;
}

export function withContentFileLoader(): Provider {
  return {
    provide: CONTENT_FILE_LOADER,
    useFactory() {
      const files = injectContentFilesMap();
      return async () => files;
    },
  };
}
