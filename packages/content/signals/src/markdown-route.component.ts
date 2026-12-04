import {
  AfterViewChecked,
  Component,
  computed,
  inject,
  Input,
  Signal,
  ViewEncapsulation,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

import { ContentRenderer } from '../../src/lib/content-renderer';
import { AnchorNavigationDirective } from './anchor-navigation.directive';
import { CONTENT_ROUTER_ADAPTER } from './router-adapter';

@Component({
  selector: 'analog-markdown-route',
  standalone: true,
  imports: [],
  hostDirectives: [AnchorNavigationDirective],
  preserveWhitespaces: true,
  encapsulation: ViewEncapsulation.None,
  template: `<div [innerHTML]="content()" [class]="classes"></div>`,
})
export default class AnalogMarkdownRouteComponent implements AfterViewChecked {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(CONTENT_ROUTER_ADAPTER, { optional: true });
  contentRenderer: ContentRenderer = inject(ContentRenderer);

  protected readonly content: Signal<SafeHtml> = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      String(this.router?.data()['renderedAnalogContent'] ?? ''),
    ),
  );

  @Input() classes = 'analog-markdown-route';

  ngAfterViewChecked(): void {
    this.contentRenderer.enhance();
  }
}
