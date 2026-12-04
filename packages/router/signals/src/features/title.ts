import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';

import { RouteMatch, RouteTitleKey } from '../models';
import type { TitleStrategyImpl } from '../tokens';

export abstract class TitleStrategy implements TitleStrategyImpl {
  abstract updateTitle(root: RouteMatch): void;

  buildTitle(root: RouteMatch): string | undefined {
    let t: string | undefined;
    for (let n: RouteMatch | undefined = root; n; n = n.children[0]) {
      const v = n.data[RouteTitleKey];
      if (v !== undefined) t = v;
    }
    return t;
  }
}

@Injectable()
export class DefaultTitleStrategy extends TitleStrategy {
  private readonly _t = inject(Title);

  override updateTitle(root: RouteMatch): void {
    const built = this.buildTitle(root);
    if (built !== undefined) this._t.setTitle(built);
  }
}
