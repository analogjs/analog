import { EnvironmentInjector, Injectable } from '@angular/core';
import type { RouterOutlet } from './directives';
import type { ActivatedRoute } from './models';

@Injectable({ providedIn: 'root' })
export class OutletContext {
  outlet: RouterOutlet | null = null;
  route: ActivatedRoute | null = null;
  injector: EnvironmentInjector | null = null;
  child: OutletContext | null = null;

  getOrCreateChild(): OutletContext {
    return (this.child ??= new OutletContext());
  }
}
