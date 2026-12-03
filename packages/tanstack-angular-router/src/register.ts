import type { AnyRouter, LinkOptions, RoutePaths } from '@tanstack/router-core';

export interface Register {}

export type RegisteredRouter = Register extends {
  router: infer TRouter extends AnyRouter;
}
  ? TRouter
  : AnyRouter;

export type RegisteredRoutePaths = RoutePaths<RegisteredRouter['routeTree']>;

export type LinkDirectiveOutput = Omit<LinkOptions, 'activeOptions'> & {
  activeOptions?: LinkOptions['activeOptions'] & { class?: string };
};

export type LinkDirectiveObjectInput = {
  to?: RegisteredRoutePaths;
  params?: Record<string, any>;
  search?: Record<string, any>;
  hash?: unknown;
  state?: unknown;
  from?: string;
  preload?: LinkOptions['preload'];
  activeOptions?: LinkOptions['activeOptions'] & { class?: string };
};

export type LinkDirectiveInput =
  | RegisteredRoutePaths
  | LinkDirectiveObjectInput;
