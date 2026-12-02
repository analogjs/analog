import '@angular/compiler';
import {
  createServerEntry as createCoreServerEntry,
  createStartHandler,
  defaultRenderHandler,
  type RequestHandler,
} from '@analogjs/tanstack-angular-start/server';
import type { Register } from '@analogjs/tanstack-angular-router';

const fetch = createStartHandler(defaultRenderHandler);

export type ServerEntry = { fetch: RequestHandler<Register> };

export const createServerEntry: (entry: ServerEntry) => ServerEntry =
  createCoreServerEntry<Register>;

export default createServerEntry({ fetch });
