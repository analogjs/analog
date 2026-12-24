import { Injectable, InjectionToken, Signal, signal } from '@angular/core';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { contentFileResource } from './content-file-resource';
import { CONTENT_FILE_LOADER } from '../../src/lib/content-file-loader';
import { ContentRenderer } from '../../src/lib/content-renderer';

const TEST_RESOURCE_TOKEN = new InjectionToken<
  ReturnType<typeof contentFileResource>
>('TEST_RESOURCE_TOKEN');

@Injectable()
class TestContentRenderer extends ContentRenderer {
  override async render(content: string) {
    const toc = [...content.matchAll(/^(#{1,6})\s+(.+?)\s*$/gm)].map(
      (match) => ({
        id: match[2]
          .trim()
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-'),
        level: match[1].length,
        text: match[2].trim(),
      }),
    );
    return { content, toc };
  }
}

describe('contentFileResource', () => {
  it('includes toc entries for markdown content', async () => {
    const contentFiles = {
      '/src/content/test.md': () =>
        Promise.resolve(`---
slug: 'test'
---
# Heading One
## Heading Two
Body content`),
    };
    setup({ routeParams: { slug: 'test' }, contentFiles });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/test',
      slug: 'test',
      attributes: { slug: 'test' },
      content: '# Heading One\n## Heading Two\nBody content',
      toc: [
        { id: 'heading-one', level: 1, text: 'Heading One' },
        { id: 'heading-two', level: 2, text: 'Heading Two' },
      ],
    });
  });

  it('waits for the content file loader instead of failing first', async () => {
    let resolveFiles!: (files: Record<string, () => Promise<string>>) => void;
    const files = new Promise<Record<string, () => Promise<string>>>(
      (resolve) => (resolveFiles = resolve),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ slug: 'test' })) },
        },
        { provide: ContentRenderer, useClass: TestContentRenderer },
        { provide: CONTENT_FILE_LOADER, useValue: () => files },
        {
          provide: TEST_RESOURCE_TOKEN,
          useFactory: () => contentFileResource(),
        },
      ],
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    result.value();
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));

    expect(result.error()).toBeUndefined();
    expect(result.status()).toBe('loading');

    resolveFiles({
      '/src/content/test.md': () => Promise.resolve('# Test'),
    });
    await settleResource(result);

    expect(result.value()?.content).toBe('# Test');
  });

  it('returns empty toc for module/object content', async () => {
    const contentFiles = {
      '/src/content/object-content.md': () =>
        Promise.resolve({
          default: '<h1>Heading</h1>',
          metadata: { slug: 'object-content' },
        }),
    };
    setup({ routeParams: { slug: 'object-content' }, contentFiles });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/object-content',
      slug: 'object-content',
      attributes: { slug: 'object-content' },
      content: '<h1>Heading</h1>',
      toc: [],
    });
  });

  it('returns fallback content with empty toc when file is missing', async () => {
    setup({
      routeParams: { slug: 'missing' },
      contentFiles: {},
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/missing',
      slug: '',
      attributes: {},
      content: 'No Content Found',
      toc: [],
    });
  });

  it('supports custom filename signal and includes toc', async () => {
    const contentFiles = {
      '/src/content/docs/index.md': () =>
        Promise.resolve(`---
slug: 'docs'
---
# Docs Heading`),
    };
    setup({
      routeParams: {},
      contentFiles,
      params: signal({ customFilename: 'docs' }),
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/docs/index',
      slug: 'docs',
      attributes: { slug: 'docs' },
      content: '# Docs Heading',
      toc: [{ id: 'docs-heading', level: 1, text: 'Docs Heading' }],
    });
  });

  it('finds a file by bare slug without path prefix', async () => {
    const contentFiles = {
      '/src/content/blog/my-post.md': () =>
        Promise.resolve(`---
slug: 'my-post'
---
# My Post`),
    };
    setup({
      routeParams: { slug: 'my-post' },
      contentFiles,
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/blog/my-post',
      slug: 'my-post',
      attributes: { slug: 'my-post' },
      content: '# My Post',
      toc: [{ id: 'my-post', level: 1, text: 'My Post' }],
    });
  });

  it.each([
    ['über-uns', '/src/content/%C3%BCber-uns.md'],
    // Bare slug of a file in a subdirectory
    ['my post', '/src/content/blog/my%20post.md'],
    // The URL-encoded slug from `injectContentFiles()`
    ['%C3%BCber-uns', '/src/content/%C3%BCber-uns.md'],
  ])(
    'finds the file for the slug "%s" when the key is URL-encoded',
    async (slug, key) => {
      setup({
        routeParams: { slug },
        contentFiles: { [key]: () => Promise.resolve('Body content') },
      });

      const result = TestBed.inject(TEST_RESOURCE_TOKEN);
      await settleResource(result);

      expect(result.value()?.content).toBe('Body content');
    },
  );

  it('prefers a real key over the decoded name of another file', async () => {
    setup({
      routeParams: { slug: 'my%20post' },
      contentFiles: {
        '/src/content/a/my%20post.md': () => Promise.resolve('First'),
        '/src/content/b/my%2520post.md': () => Promise.resolve('Second'),
      },
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()?.content).toBe('First');
  });

  it('resolves nested paths that include a content segment name', async () => {
    const contentFiles = {
      '/src/content/docs/reference/api/nested/content.md': () =>
        Promise.resolve(`---
slug: 'docs/reference/api/nested/content'
---
# Nested Content`),
    };
    setup({
      routeParams: { slug: 'docs/reference/api/nested/content' },
      contentFiles,
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/docs/reference/api/nested/content',
      slug: 'docs/reference/api/nested/content',
      attributes: { slug: 'docs/reference/api/nested/content' },
      content: '# Nested Content',
      toc: [{ id: 'nested-content', level: 1, text: 'Nested Content' }],
    });
  });

  it('supports async schema validation', async () => {
    const contentFiles = {
      '/src/content/blog/post.md': () =>
        Promise.resolve(`---
title: Hello World
---
# Blog Post`),
    };
    const schema: StandardSchemaV1<unknown, { title: string; slug: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: async (value) => {
          const frontmatter = value as { title: string };
          return {
            value: {
              title: frontmatter.title,
              slug: 'hello-world',
            },
          };
        },
      },
    };

    setup({
      routeParams: { slug: 'blog/post' },
      contentFiles,
      schema,
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/blog/post',
      slug: 'blog/post',
      attributes: { title: 'Hello World', slug: 'hello-world' },
      content: '# Blog Post',
      toc: [{ id: 'blog-post', level: 1, text: 'Blog Post' }],
    });
  });

  it('validates module metadata when a schema is provided', async () => {
    const contentFiles = {
      '/src/content/guides/intro.md': () =>
        Promise.resolve({
          default: '<h1>Intro</h1>',
          metadata: { title: 'Intro' },
        }),
    };
    const schema: StandardSchemaV1<unknown, { title: string; slug: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: async (value) => {
          const frontmatter = value as { title: string };
          return {
            value: {
              title: frontmatter.title,
              slug: 'intro',
            },
          };
        },
      },
    };

    setup({
      routeParams: { slug: 'guides/intro' },
      contentFiles,
      schema,
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);
    await settleResource(result);

    expect(result.value()).toEqual({
      filename: '/src/content/guides/intro',
      slug: 'guides/intro',
      attributes: { title: 'Intro', slug: 'intro' },
      content: '<h1>Intro</h1>',
      toc: [],
    });
  });

  it('throws FrontmatterValidationError for invalid module metadata', async () => {
    const contentFiles = {
      '/src/content/guides/intro.md': () =>
        Promise.resolve({
          default: '<h1>Intro</h1>',
          metadata: {},
        }),
    };
    const schema: StandardSchemaV1 = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: async () => ({
          issues: [{ message: 'Title is required', path: ['title'] }],
        }),
      },
    };

    setup({
      routeParams: { slug: 'guides/intro' },
      contentFiles,
      schema,
    });

    const result = TestBed.inject(TEST_RESOURCE_TOKEN);

    await expect(settleResource(result)).rejects.toThrow(
      '"guides/intro.md" frontmatter validation failed',
    );
  });
});

function setup(args: {
  routeParams: Record<string, any>;
  contentFiles: Record<
    string,
    () => Promise<string | { default: any; metadata: any }>
  >;
  params?: Signal<string | { customFilename: string }>;
  schema?: StandardSchemaV1;
}) {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ActivatedRoute,
        useValue: {
          paramMap: of(convertToParamMap(args.routeParams)),
        },
      },
      {
        provide: ContentRenderer,
        useClass: TestContentRenderer,
      },
      {
        provide: CONTENT_FILE_LOADER,
        useValue: async () =>
          args.contentFiles as Record<string, () => Promise<string>>,
      },
      {
        provide: TEST_RESOURCE_TOKEN,
        useFactory: () =>
          args.schema
            ? contentFileResource({ params: args.params, schema: args.schema })
            : contentFileResource(args.params),
      },
    ],
  });
}

async function settleResource(result: { value: () => unknown }) {
  const appRef = TestBed.inject(ApplicationRef);
  // Prime reads and wait for the app to stabilize to let resource loaders complete.
  result.value();
  await appRef.whenStable();
  result.value();
  await appRef.whenStable();
}
