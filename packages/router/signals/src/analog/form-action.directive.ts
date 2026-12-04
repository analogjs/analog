import {
  booleanAttribute,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  InputSignal,
  InputSignalWithTransform,
  output,
  OutputEmitterRef,
  Renderer2,
  runInInjectionContext,
  signal,
} from '@angular/core';

import { ANALOG_META_KEY } from '../../../src/lib/endpoints';
import { injectAPIPrefix } from '../../../tokens/src/index.js';
import { ActivatedRoute } from '../models';
import { Router } from '../router';
import type { Params } from '../url';
import { injectRouteEndpointURL } from './route-builder';

export type FormActionState =
  | 'submitting'
  | 'error'
  | 'redirect'
  | 'success'
  | 'navigate';

@Directive({
  selector: 'form[action],form[method],form[enhanceForm]',
  host: {
    '(submit)': 'submitted($event)',
  },
  standalone: true,
})
export class FormAction {
  action: InputSignal<string> = input<string>('');
  enhanceForm: InputSignalWithTransform<boolean, unknown> = input(true, {
    transform: booleanAttribute,
  });
  onSuccess: OutputEmitterRef<unknown> = output<unknown>();
  onError: OutputEmitterRef<unknown> = output<unknown>();
  state: OutputEmitterRef<FormActionState> = output<FormActionState>();

  private currentState = signal<FormActionState | 'idle'>('idle');
  private injector = inject(Injector);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private apiPrefix = injectAPIPrefix();
  private path = this._getPath();

  constructor() {
    const form = inject(ElementRef<HTMLFormElement>).nativeElement;
    const renderer = inject(Renderer2);
    effect((onCleanup) => {
      if (!this.enhanceForm()) {
        return;
      }

      const previous = {
        'data-state': form.getAttribute('data-state'),
        'aria-busy': form.getAttribute('aria-busy'),
      };
      const state = this.currentState();
      renderer.setAttribute(form, 'data-state', state);
      if (state === 'submitting') {
        renderer.setAttribute(form, 'aria-busy', 'true');
      } else {
        renderer.removeAttribute(form, 'aria-busy');
      }
      onCleanup(() => {
        for (const [name, value] of Object.entries(previous)) {
          if (value === null) {
            renderer.removeAttribute(form, name);
          } else {
            renderer.setAttribute(form, name, value);
          }
        }
      });
    });
  }

  submitted($event: any): void {
    $event.preventDefault();

    this._emitState('submitting');
    const body = new FormData($event.target);

    if (this.enhanceForm()) {
      const form = $event.target as HTMLFormElement;
      try {
        const action =
          this.action().trim() || form.getAttribute('action')?.trim();
        if (form.method.toUpperCase() === 'GET') {
          this._handleEnhancedGet(body, action || this.router.url());
        } else {
          const path = action
            ? new URL(action, window.location.href).toString()
            : this._getPath();
          void this._handleEnhancedPost(body, path, form.method);
        }
      } catch {
        this._emitState('error');
      }
      return;
    }

    if ($event.target.method.toUpperCase() === 'GET') {
      this._handleGet(body, this.router.url());
    } else {
      this._handlePost(body, this.path, $event);
    }
  }

  private _handleGet(body: FormData, path: string): void {
    const params: Params = {};
    body.forEach((formVal, formKey) => (params[formKey] = formVal));

    this._emitState('navigate');
    const url = path.split('?')[0];
    void this.router.navigate([url], {
      queryParams: params,
      onSameUrlNavigation: 'reload',
    });
  }

  private _handlePost(
    body: FormData,
    path: string,
    $event: { target: HTMLFormElement } & Event,
  ): void {
    fetch(path, {
      method: $event.target.method,
      body,
    })
      .then((res) => {
        if (res.ok) {
          if (res.redirected) {
            const redirectUrl = new URL(res.url).pathname;
            this._emitState('redirect');
            void this.router.navigate([redirectUrl]);
          } else if (this._isJSON(res.headers.get('Content-type'))) {
            res.json().then((result) => {
              this.onSuccess.emit(result);
              this._emitState('success');
            });
          } else {
            res.text().then((result) => {
              this.onSuccess.emit(result);
              this._emitState('success');
            });
          }
        } else if (res.headers.get('X-Analog-Errors')) {
          res.json().then((errors: unknown) => {
            this.onError.emit(errors);
            this._emitState('error');
          });
        } else {
          this._emitState('error');
        }
      })
      .catch(() => {
        this._emitState('error');
      });
  }

  private _getPath(): string {
    const snapshot = this.route.snapshot;
    if (snapshot.route && ANALOG_META_KEY in snapshot.route) {
      return runInInjectionContext(this.injector, () =>
        injectRouteEndpointURL(snapshot),
      ).pathname;
    }
    return `/${this.apiPrefix}/_analog/pages${
      typeof window !== 'undefined' ? window.location.pathname : ''
    }`;
  }

  private _handleEnhancedGet(body: FormData, path: string): void {
    const url = new URL(path, window.location.href);
    const params = new URLSearchParams(url.search);
    body.forEach((_value, key) => params.delete(key));
    body.forEach((value, key) => {
      params.append(key, value instanceof File ? value.name : value);
    });
    url.search = params.toString();

    this._emitState('navigate');
    this._navigateTo(url);
  }

  private async _handleEnhancedPost(
    body: FormData,
    path: string,
    method: string,
  ): Promise<void> {
    try {
      const response = await fetch(path, { method, body });
      if (response.ok) {
        if (response.redirected) {
          this._emitState('redirect');
          this._navigateTo(new URL(response.url, window.location.href));
        } else {
          const result = this._isJSON(response.headers.get('Content-type'))
            ? await response.json()
            : await response.text();
          this.onSuccess.emit(result);
          this._emitState('success');
        }
      } else {
        if (response.headers.get('X-Analog-Errors')) {
          this.onError.emit(await response.json());
        }
        this._emitState('error');
      }
    } catch {
      this._emitState('error');
    }
  }

  private _emitState(state: FormActionState): void {
    this.currentState.set(state);
    this.state.emit(state);
  }

  private _navigateTo(url: URL): void {
    if (url.origin === window.location.origin) {
      void this.router.navigateByUrl(
        `${url.pathname}${url.search}${url.hash}`,
        { onSameUrlNavigation: 'reload' },
      );
      return;
    }
    window.location.assign(url.toString());
  }

  private _isJSON(contentType: string | null): boolean {
    const mime = contentType ? contentType.split(';') : [];
    return mime[0] === 'application/json';
  }
}
