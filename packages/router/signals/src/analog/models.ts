import type { Type } from '@angular/core';
import type { ResolveFn, Route } from '../models';
import type { AnalogJsonLdDocument, JsonLd } from './json-ld';
import type { MetaTag } from './meta-tags';

export type RedirectRouteMeta = {
  redirectTo: NonNullable<Route['redirectTo']>;
  pathMatch?: Route['pathMatch'];
  canMatch?: Route['canMatch'];
};

export type DefaultRouteMeta = Omit<
  Route,
  | 'path'
  | 'matcher'
  | 'component'
  | 'loadComponent'
  | 'redirectTo'
  | 'children'
  | 'loadChildren'
> & {
  meta?: MetaTag[] | ResolveFn<MetaTag[]>;
  jsonLd?:
    | AnalogJsonLdDocument
    | JsonLd
    | ResolveFn<AnalogJsonLdDocument | JsonLd>;
};

export type RouteMeta = DefaultRouteMeta | RedirectRouteMeta;

export interface RouteExport {
  default?: Type<any>;
  routeMeta?: RouteMeta;
}

export type LoadResult<T> = T extends (...args: any[]) => any
  ? Awaited<ReturnType<T>>
  : T;
