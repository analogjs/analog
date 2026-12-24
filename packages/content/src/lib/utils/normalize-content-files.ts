import type { ContentFileLoader } from '../parse-content-file';

/**
 * Normalizes the keys of the content files, so both "/src/content/..." and
 * "/<project>/src/content/..." resolve.
 *
 * `CONTENT_FILES_TOKEN` builds its keys from URL-encoded slugs, while route
 * params and custom filenames are usually decoded. Files with an encoded slug
 * are therefore available under both names.
 */
export function normalizeContentFiles(
  contentFiles: Record<string, ContentFileLoader>,
): Record<string, ContentFileLoader> {
  const normalizedFiles: Record<string, ContentFileLoader> = {};

  for (const [key, resolver] of Object.entries(contentFiles)) {
    const normalizedKey = key
      // replace any prefix up to the content directory with /src/content
      // use a non-greedy match so nested paths containing "/content" are preserved
      .replace(/^(?:.*?)\/content(?=\/)/, '/src/content')
      // normalize duplicate slashes
      .replace(/\/{2,}/g, '/');
    normalizedFiles[normalizedKey] = resolver;
  }

  // Add the decoded names last, so they never take precedence over a real key
  for (const [key, resolver] of Object.entries(normalizedFiles)) {
    normalizedFiles[decode(key)] ??= resolver;
  }

  return normalizedFiles;
}

function decode(key: string): string {
  try {
    return decodeURI(key);
  } catch {
    return key;
  }
}
