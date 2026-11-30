import {
  createServerEntry as createCoreServerEntry,
  createStartHandler,
  defaultRenderHandler,
  type RequestHandler,
} from '@tanstack/angular-start/server';
import type { Register } from 'tanstack-angular-router-experimental';

const fetch = createStartHandler(defaultRenderHandler);

export type ServerEntry = { fetch: RequestHandler<Register> };

export const createServerEntry: (entry: ServerEntry) => ServerEntry =
  createCoreServerEntry<Register>;

export default createServerEntry({ fetch });
