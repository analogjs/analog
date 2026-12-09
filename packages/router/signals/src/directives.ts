import { LocationStrategy } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectorRef,
  ComponentRef,
  computed,
  contentChildren,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  ErrorDetails,
  ErrorHandler,
  EventEmitter,
  HostAttributeToken,
  HostListener,
  inject,
  input,
  Input,
  InputSignal,
  InputSignalWithTransform,
  OnDestroy,
  OnInit,
  Output,
  Renderer2,
  signal,
  Signal,
  SimpleChanges,
  Type,
  untracked,
  ViewContainerRef,
} from '@angular/core';

import { ActivatedRoute, QueryParamsHandling } from './models';
import { OutletContext } from './outlet_context';
import { Router } from './router';
import {
  ERROR_BOUNDARY_HANDLER,
  INPUT_BINDER_FEATURE,
  ROUTER_OUTLET_DATA,
} from './tokens';
import {
  containsTree,
  exactMatchOptions,
  IsActiveMatchOptions,
  isUrlTree,
  Params,
  subsetMatchOptions,
  UrlTree,
} from './url';

declare const ngDevMode: boolean | undefined;

let warnedMissingErrorBoundaries = false;

@Directive({
  selector: 'router-outlet',
  exportAs: 'outlet',
})
export class RouterOutlet implements OnInit, OnDestroy {
  private _ref: ComponentRef<any> | null = null;
  private _route: ActivatedRoute | null = null;
  /** @internal */
  isErrorComponentActive = false;

  readonly routerOutletData: InputSignal<unknown> = input<unknown>();
  @Output('activate') activateEvents: EventEmitter<any> =
    new EventEmitter<any>();
  @Output('deactivate') deactivateEvents: EventEmitter<any> =
    new EventEmitter<any>();

  private readonly _ctx = inject(OutletContext);
  private readonly _vcr = inject(ViewContainerRef);
  private readonly _cdr = inject(ChangeDetectorRef);
  private readonly _ib = inject(INPUT_BINDER_FEATURE, { optional: true });
  private readonly _eb = inject(ERROR_BOUNDARY_HANDLER, { optional: true });

  get activatedComponentRef(): ComponentRef<any> | null {
    return this._ref;
  }
  get isActivated(): boolean {
    return !!this._ref;
  }
  get component(): object | null {
    return this._ref?.instance ?? null;
  }
  get activatedRoute(): ActivatedRoute | null {
    return this._route;
  }

  ngOnInit(): void {
    const c = this._ctx;
    c.outlet = this;
    if (!this._ref && c.route && c.injector) {
      this.activateWith(c.route, c.injector);
    }
  }

  ngOnDestroy(): void {
    if (this._ctx.outlet === this) this._ctx.outlet = null;
    this._ib?.unbind(this);
  }

  deactivate(): void {
    this._route = null;
    this.destroyActivatedComponent();
  }

  /** @internal */
  destroyActivatedComponent(): void {
    const ref = this._ref;
    if (!ref) return;
    const wasError = this.isErrorComponentActive;
    this._ib?.unbind(this);
    ref.destroy();
    this._ref = null;
    this.isErrorComponentActive = false;
    if (!wasError) {
      this.deactivateEvents.emit(ref.instance);
    }
  }

  /** @internal */
  activateComponent(
    component: Type<any>,
    route: ActivatedRoute,
    environmentInjector: EnvironmentInjector,
    onError?: (error: Error, details?: ErrorDetails) => void,
  ): ComponentRef<any> {
    const vcr = this._vcr;
    const parent = vcr.injector;
    const childCtx = this._ctx.getOrCreateChild();
    const outletData = this.routerOutletData;
    const ref = vcr.createComponent(component, {
      index: vcr.length,
      injector: {
        get: (t: any, nf?: any) =>
          t === ActivatedRoute
            ? route
            : t === OutletContext
              ? childCtx
              : t === ROUTER_OUTLET_DATA
                ? outletData
                : parent.get(t, nf),
      },
      environmentInjector,
      onError,
    });
    this._ref = ref;
    this._ib?.bind(this, parent);
    return ref;
  }

  activateWith(
    route: ActivatedRoute,
    environmentInjector: EnvironmentInjector,
  ): void {
    this._route = route;
    this.isErrorComponentActive = false;
    const eb = this._eb;
    if (
      (typeof ngDevMode === 'undefined' || ngDevMode) &&
      !eb &&
      route.snapshot.route?.errorComponent &&
      !warnedMissingErrorBoundaries
    ) {
      warnedMissingErrorBoundaries = true;
      console.warn(
        `[Analog] Route "${route.snapshot.route.path ?? ''}" defines an errorComponent, but withErrorBoundaries() is not configured. Add withErrorBoundaries() to provideFileRouter() / provideRouter().`,
      );
    }

    const onError = eb
      ? (error: Error, details?: ErrorDetails) =>
          eb.handleError(error, details, this, route, environmentInjector)
      : undefined;

    let ref: ComponentRef<any>;
    try {
      ref = this.activateComponent(
        route.snapshot.component!,
        route,
        environmentInjector,
        onError,
      );
    } catch (error: any) {
      if (onError) {
        onError(error);
        this._cdr.markForCheck();
        return;
      }
      throw error;
    }

    this._cdr.markForCheck();
    this.activateEvents.emit(ref.instance);
  }
}

@Directive({
  selector: '[routerLink]',
  host: {
    '[attr.href]': 'reactiveHref()',
    '[attr.target]': 'target()',
    '[attr.tabindex]': 'reactiveTabIndex()',
  },
})
export class RouterLink {
  readonly routerLink: InputSignal<
    readonly any[] | string | UrlTree | null | undefined
  > = input<readonly any[] | string | UrlTree | null | undefined>(undefined);
  readonly target: InputSignal<string | undefined> = input<string | undefined>(
    undefined,
  );
  readonly queryParams: InputSignal<Params | null | undefined> = input<
    Params | null | undefined
  >(undefined);
  readonly fragment: InputSignal<string | undefined> = input<
    string | undefined
  >(undefined);
  readonly queryParamsHandling: InputSignal<
    QueryParamsHandling | null | undefined
  > = input<QueryParamsHandling | null | undefined>(undefined);
  readonly state: InputSignal<Record<string, any> | undefined> = input<
    Record<string, any> | undefined
  >(undefined);
  readonly relativeTo: InputSignal<ActivatedRoute | null | undefined> = input<
    ActivatedRoute | null | undefined
  >(undefined);
  readonly preserveFragment: InputSignalWithTransform<boolean, unknown> = input(
    false,
    { transform: booleanAttribute },
  );
  readonly skipLocationChange: InputSignalWithTransform<boolean, unknown> =
    input(false, { transform: booleanAttribute });
  readonly replaceUrl: InputSignalWithTransform<boolean, unknown> = input(
    false,
    { transform: booleanAttribute },
  );

  /** @internal */
  _source?: Signal<{
    path: readonly any[] | null;
    queryParams: Params | null;
    fragment: string | undefined;
  } | null>;

  declare readonly urlTreeSignal: Signal<UrlTree | null>;
  declare protected readonly reactiveHref: Signal<string | null>;
  declare protected readonly reactiveTabIndex: Signal<string | null>;
  declare private readonly _click: (
    btn: number,
    ctrl: boolean,
    shift: boolean,
    alt: boolean,
    meta: boolean,
  ) => boolean;

  constructor() {
    const router = inject(Router);
    const route = inject(ActivatedRoute);
    const locStrat = inject(LocationStrategy, { optional: true });
    const errorHandler = inject(ErrorHandler);
    const hrefAttr = inject(new HostAttributeToken('href'), { optional: true });
    const tabAttr = inject(new HostAttributeToken('tabindex'), {
      optional: true,
    });
    const tag = inject(ElementRef).nativeElement.tagName?.toLowerCase();
    const isAnchor = tag === 'a' || tag === 'area';

    const treeSig = (this.urlTreeSignal = computed<UrlTree | null>(() => {
      const ov = this._source?.();
      const val = ov ? ov.path : this.routerLink();
      if (val == null) return null;
      if (isUrlTree(val)) return val;
      router.urlTree();
      return router.createUrlTree(Array.isArray(val) ? val : [val], {
        relativeTo: this.relativeTo() !== undefined ? this.relativeTo() : route,
        queryParams: ov ? ov.queryParams : this.queryParams(),
        fragment: ov ? ov.fragment : this.fragment(),
        queryParamsHandling: this.queryParamsHandling(),
        preserveFragment: this.preserveFragment(),
      });
    }));

    this.reactiveHref = computed<string | null>(() => {
      if (!isAnchor) return hrefAttr;
      const t = treeSig();
      return t && locStrat
        ? (locStrat.prepareExternalUrl(router.serializeUrl(t)) ?? '')
        : null;
    });

    this.reactiveTabIndex = computed<string | null>(() => {
      const ov = this._source?.();
      const val = ov ? ov.path : this.routerLink();
      return tabAttr != null || isAnchor ? tabAttr : val != null ? '0' : null;
    });

    this._click = (btn, ctrl, shift, alt, meta) => {
      const t = untracked(treeSig);
      if (!t) return true;
      if (isAnchor) {
        if (btn || ctrl || shift || alt || meta) return true;
        const tgt = untracked(this.target);
        if (tgt && tgt !== '_self') return true;
      }
      router
        .navigateByUrl(t, {
          skipLocationChange: untracked(this.skipLocationChange),
          replaceUrl: untracked(this.replaceUrl),
          state: untracked(this.state),
        })
        .catch((e) => errorHandler.handleError(e));
      return !isAnchor;
    };
  }

  get href(): string | null {
    return untracked(this.reactiveHref);
  }
  get urlTree(): UrlTree | null {
    return untracked(this.urlTreeSignal);
  }

  @HostListener('click', [
    '$event.button',
    '$event.ctrlKey',
    '$event.shiftKey',
    '$event.altKey',
    '$event.metaKey',
  ])
  onClick(
    btn: number,
    ctrl: boolean,
    shift: boolean,
    alt: boolean,
    meta: boolean,
  ): boolean {
    return this._click(btn, ctrl, shift, alt, meta);
  }
}

@Directive({
  selector: '[routerLinkActive]',
  exportAs: 'routerLinkActive',
})
export class RouterLinkActive {
  readonly links: Signal<readonly RouterLink[]> = contentChildren(RouterLink, {
    descendants: true,
  });
  @Input() routerLinkActiveOptions:
    | { exact: boolean }
    | Partial<IsActiveMatchOptions>
    | null
    | undefined = { exact: false };
  @Input() ariaCurrentWhenActive?:
    | 'page'
    | 'step'
    | 'location'
    | 'date'
    | 'time'
    | true
    | false;
  @Output() readonly isActiveChange: EventEmitter<boolean> =
    new EventEmitter<boolean>();

  private _cls: string[] = [];
  private _act = false;
  private readonly _ver = signal(0);
  private readonly _el = inject(ElementRef).nativeElement;
  private readonly _ren = inject(Renderer2);

  get isActive(): boolean {
    return this._act;
  }

  @Input()
  set routerLinkActive(data: string[] | string | null | undefined) {
    const next =
      data == null
        ? []
        : (Array.isArray(data) ? data : data.split(' ')).filter(Boolean);
    for (const c of this._cls) {
      if (!next.includes(c)) this._ren.removeClass(this._el, c);
    }
    this._cls = next;
    this._ver.update((v) => v + 1);
  }

  ngOnChanges(_changes: SimpleChanges): void {
    this._ver.update((v) => v + 1);
  }

  constructor() {
    const router = inject(Router);
    const own = inject(RouterLink, { optional: true });
    const cdr = inject(ChangeDetectorRef);
    const el = this._el;
    const ren = this._ren;

    effect(() => {
      const cur = router.urlTree();
      this._ver();
      const kids = this.links();
      for (const l of kids) l.urlTreeSignal();
      own?.urlTreeSignal();

      untracked(() => {
        if (!router.navigated) return;
        const opts = this.routerLinkActiveOptions;
        if (opts === null && !this._act) return;
        const mo =
          opts == null
            ? opts === null
              ? null
              : subsetMatchOptions
            : 'exact' in opts
              ? opts.exact
                ? exactMatchOptions
                : subsetMatchOptions
              : opts;
        const check = (l: RouterLink) => {
          const t = l.urlTree;
          return !!t && !!mo && containsTree(cur, t, mo);
        };
        const active = (own ? check(own) : false) || kids.some(check);
        for (const c of this._cls) {
          if (active) {
            ren.addClass(el, c);
          } else {
            ren.removeClass(el, c);
          }
        }
        if (active && this.ariaCurrentWhenActive !== undefined) {
          ren.setAttribute(el, 'aria-current', '' + this.ariaCurrentWhenActive);
        } else {
          ren.removeAttribute(el, 'aria-current');
        }
        if (this._act !== active) {
          this._act = active;
          cdr.markForCheck();
          this.isActiveChange.emit(active);
        }
      });
    });
  }
}
