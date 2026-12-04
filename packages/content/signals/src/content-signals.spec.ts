import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CONTENT_FILES_TOKEN } from '../../src/lib/content-files-token';
import {
  AnchorNavigationDirective,
  CONTENT_FILE_LOADER,
  CONTENT_LIST_LOADER,
  CONTENT_ROUTER_ADAPTER,
  contentFileResource,
  contentFilesResource,
  ContentRenderer,
  injectContent,
  MarkdownRouteComponent,
  NoopContentRenderer,
  provideContent,
} from './index';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnchorNavigationDirective],
  template: `
    <div analogAnchorNavigation>
      <a id="internal" href="/docs/intro">Intro</a>
      <a id="external" href="https://analogjs.org">External</a>
    </div>
  `,
})
class AnchorHostComponent {}

describe('@analogjs/content/signals', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('loads content reactively via contentFileResource using CONTENT_ROUTER_ADAPTER', async () => {
    const params = signal<Record<string, unknown>>({ slug: 'first' });

    TestBed.configureTestingModule({
      providers: [
        provideContent({
          provide: ContentRenderer,
          useClass: NoopContentRenderer,
        }),
        {
          provide: CONTENT_ROUTER_ADAPTER,
          useValue: {
            params: params.asReadonly(),
            data: signal({}).asReadonly(),
            navigateByUrl: vi.fn(() => Promise.resolve(true)),
          },
        },
        {
          provide: CONTENT_FILE_LOADER,
          useValue: async () => ({
            '/src/content/first.md': async () => ({
              default: '# First Post',
              metadata: { title: 'First' },
            }),
            '/src/content/second.md': async () => ({
              default: '# Second Post',
              metadata: { title: 'Second' },
            }),
          }),
        },
      ],
    });

    const post = TestBed.runInInjectionContext(() =>
      contentFileResource<{ title: string }>(),
    );

    await vi.waitFor(() => {
      expect(post.value()?.attributes).toEqual({ title: 'First' });
      expect(post.value()?.content).toBe('# First Post');
    });

    params.set({ slug: 'second' });

    await vi.waitFor(() => {
      expect(post.value()?.attributes).toEqual({ title: 'Second' });
      expect(post.value()?.content).toBe('# Second Post');
    });
  });

  it('loads and filters content lists via contentFilesResource', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CONTENT_LIST_LOADER,
          useValue: async () => [
            {
              filename: '/src/content/a.md',
              slug: 'a',
              attributes: { published: true },
            },
            {
              filename: '/src/content/b.md',
              slug: 'b',
              attributes: { published: false },
            },
          ],
        },
      ],
    });

    const posts = TestBed.runInInjectionContext(() =>
      contentFilesResource<{ published: boolean }>(
        (f) => f.attributes.published,
      ),
    );

    await vi.waitFor(() => {
      expect(posts.value()?.map((p) => p.slug)).toEqual(['a']);
    });
  });

  it('resolves injectContent() from CONTENT_ROUTER_ADAPTER without @angular/router', async () => {
    const params = signal<Record<string, unknown>>({ slug: 'hello' });

    TestBed.configureTestingModule({
      providers: [
        provideContent({
          provide: ContentRenderer,
          useClass: NoopContentRenderer,
        }),
        {
          provide: CONTENT_ROUTER_ADAPTER,
          useValue: {
            params: params.asReadonly(),
            data: signal({}).asReadonly(),
            navigateByUrl: vi.fn(() => Promise.resolve(true)),
          },
        },
      ],
    });
    TestBed.overrideProvider(CONTENT_FILES_TOKEN, {
      useValue: {
        '/src/content/hello.md': async () => ({
          default: 'Hello world',
          metadata: { title: 'Hello' },
        }),
      },
    });

    const content$ = TestBed.runInInjectionContext(() =>
      injectContent<{ title: string }>(),
    );
    const file = await firstValueFrom(content$);
    expect(file).toEqual({
      filename: '/src/content/hello',
      slug: 'hello',
      attributes: { title: 'Hello' },
      content: 'Hello world',
      toc: [],
    });
  });

  it('renders MarkdownRouteComponent from CONTENT_ROUTER_ADAPTER data signal', async () => {
    const data = signal<Record<string, unknown>>({
      renderedAnalogContent: '<h1 id="md-title">Rendered</h1>',
    });

    TestBed.configureTestingModule({
      providers: [
        provideContent({
          provide: ContentRenderer,
          useClass: NoopContentRenderer,
        }),
        {
          provide: CONTENT_ROUTER_ADAPTER,
          useValue: {
            params: signal({}).asReadonly(),
            data: data.asReadonly(),
            navigateByUrl: vi.fn(() => Promise.resolve(true)),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(MarkdownRouteComponent);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#md-title')?.textContent).toBe(
      'Rendered',
    );
  });

  it('delegates internal anchor clicks to CONTENT_ROUTER_ADAPTER.navigateByUrl()', async () => {
    const navigateByUrl = vi.fn(() => Promise.resolve(true));

    TestBed.configureTestingModule({
      providers: [
        {
          provide: CONTENT_ROUTER_ADAPTER,
          useValue: {
            params: signal({}).asReadonly(),
            data: signal({}).asReadonly(),
            navigateByUrl,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AnchorHostComponent);
    await fixture.whenStable();

    const internal = fixture.nativeElement.querySelector(
      '#internal',
    ) as HTMLAnchorElement;
    internal.click();
    expect(navigateByUrl).toHaveBeenCalledWith('/docs/intro');

    navigateByUrl.mockClear();
    const external = fixture.nativeElement.querySelector(
      '#external',
    ) as HTMLAnchorElement;
    const extEvent = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
    });
    external.dispatchEvent(extEvent);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
