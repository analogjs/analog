import { isPlatformBrowser } from '@angular/common';
import {
  AfterViewChecked,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  InputSignal,
  NgZone,
  PLATFORM_ID,
  signal,
  Signal,
  ViewEncapsulation,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { ContentRenderer } from '../../src/lib/content-renderer';
import { MERMAID_IMPORT_TOKEN } from '../../src/lib/provide-content';
import { AnchorNavigationDirective } from './anchor-navigation.directive';
import { CONTENT_ROUTER_ADAPTER } from './router-adapter';

@Component({
  selector: 'analog-markdown',
  standalone: true,
  hostDirectives: [AnchorNavigationDirective],
  preserveWhitespaces: true,
  encapsulation: ViewEncapsulation.None,
  template: ` <div [innerHTML]="htmlContent()" [class]="classes()"></div> `,
})
export default class AnalogMarkdownComponent implements AfterViewChecked {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(CONTENT_ROUTER_ADAPTER, { optional: true });
  private readonly zone = inject(NgZone);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mermaidImport = inject(MERMAID_IMPORT_TOKEN, {
    optional: true,
  });
  private mermaid: typeof import('mermaid') | undefined;

  private readonly renderedSource = signal<SafeHtml | string | undefined>(
    undefined,
  );
  readonly content: InputSignal<string | object | null | undefined> = input<
    string | object | null
  >();
  readonly classes: InputSignal<string> = input('analog-markdown');
  readonly contentRenderer: ContentRenderer = inject(ContentRenderer);

  readonly htmlContent: Signal<SafeHtml | string | undefined> = computed(() => {
    const inputContent = this.content();
    if (inputContent) {
      return this.sanitizer.bypassSecurityTrustHtml(inputContent as string);
    }
    return this.renderedSource();
  });

  constructor() {
    let destroyed = false;
    this.destroyRef.onDestroy(() => {
      destroyed = true;
    });

    effect(() => {
      const raw = String(this.router?.data()['_analogContent'] ?? '');
      if (!raw) {
        this.renderedSource.set(undefined);
        return;
      }
      this.renderContent(raw)
        .then((html) => {
          if (!destroyed) {
            this.renderedSource.set(
              this.sanitizer.bypassSecurityTrustHtml(html),
            );
          }
        })
        .catch((e) => {
          if (!destroyed) {
            this.renderedSource.set(`There was an error ${e}`);
          }
        });
    });

    if (isPlatformBrowser(this.platformId) && this.mermaidImport) {
      this.zone.runOutsideAngular(() => {
        this.mermaidImport!.then((mermaid) => {
          if (destroyed) return;
          this.mermaid = mermaid;
          this.mermaid.default.initialize({ startOnLoad: false });
          this.mermaid.default.run();
        });
      });
    }
  }

  async renderContent(content: string): Promise<string> {
    const rendered = await this.contentRenderer.render(content);
    return rendered.content;
  }

  ngAfterViewChecked(): void {
    this.contentRenderer.enhance();
    this.zone.runOutsideAngular(() => this.mermaid?.default.run());
  }
}
