import { DOCUMENT, Location } from '@angular/common';
import { Directive, ElementRef, HostListener, inject } from '@angular/core';

import { CONTENT_ROUTER_ADAPTER } from './router-adapter';

@Directive({
  selector: '[analogAnchorNavigation]',
  standalone: true,
})
export class AnchorNavigationDirective {
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly location = inject(Location);
  private readonly router = inject(CONTENT_ROUTER_ADAPTER, { optional: true });

  @HostListener('click', ['$event.target', '$event'])
  handleNavigation(target: EventTarget | null, event?: MouseEvent): boolean {
    if (event && shouldSkipClick(event)) {
      return true;
    }

    const element = target instanceof Element ? target.closest('a') : null;
    if (
      element &&
      this.host.nativeElement.contains(element) &&
      isInternalUrl(element, this.document) &&
      hasTargetSelf(element) &&
      !hasDownloadAttribute(element)
    ) {
      const { pathname, search, hash } = element;
      const isFragmentOnly = element.getAttribute('href')?.startsWith('#');
      const resolvedPathname = isFragmentOnly
        ? this.document.location.pathname
        : pathname;
      const resolvedSearch = isFragmentOnly
        ? this.document.location.search
        : search;
      const url = this.location.normalize(
        `${resolvedPathname}${resolvedSearch}${hash}`,
      );
      if (this.router) {
        void this.router.navigateByUrl(url);
        return false;
      }
    }

    return true;
  }
}

function shouldSkipClick(event: MouseEvent): boolean {
  return (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  );
}

function hasDownloadAttribute(anchorElement: HTMLAnchorElement): boolean {
  return anchorElement.getAttribute('download') !== null;
}

function hasTargetSelf(anchorElement: HTMLAnchorElement): boolean {
  return !anchorElement.target || anchorElement.target === '_self';
}

function isInternalUrl(
  anchorElement: HTMLAnchorElement,
  document: Document,
): boolean {
  return (
    anchorElement.host === document.location.host &&
    anchorElement.protocol === document.location.protocol
  );
}
