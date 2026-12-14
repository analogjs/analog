import { AsyncLocalStorage } from 'node:async_hooks';

const MAX_SSR_RENDER_DEPTH = 2;
const RENDER_CHAIN_ZONE_KEY = 'analogSsrRenderChain';

const renderChainStore = new AsyncLocalStorage<readonly string[]>();

interface RenderChainZone {
  fork(spec: {
    name: string;
    properties: Record<string, readonly string[]>;
  }): RenderChainZone;
  run<T>(callback: () => T): T;
  get(key: typeof RENDER_CHAIN_ZONE_KEY): readonly string[] | undefined;
}

function currentZone(): RenderChainZone | undefined {
  const host: typeof globalThis & { Zone?: { current: RenderChainZone } } =
    globalThis;
  return host.Zone?.current;
}

function currentRenderChain(): readonly string[] {
  return (
    currentZone()?.get(RENDER_CHAIN_ZONE_KEY) ??
    renderChainStore.getStore() ??
    []
  );
}

function normalizeRenderUrl(url: string): string {
  try {
    const parsed = new URL(url, 'http://localhost');
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

/**
 * Validates that rendering `url` does not re-enter an active SSR render chain
 * in a loop (or exceed the nested render depth cap) and returns the next chain
 * to bind for the render's async lifetime.
 */
export function enterSsrRenderChain(url: string): readonly string[] {
  const normalized = normalizeRenderUrl(url);
  const chain = currentRenderChain();

  if (chain.includes(normalized) || chain.length >= MAX_SSR_RENDER_DEPTH) {
    const trace = [...chain, normalized].join(' -> ');
    throw Object.assign(
      new Error(
        `Circular SSR render detected (${trace}). ` +
          'An in-process SSR request fell through to the page renderer instead of matching a server route or static asset.',
      ),
      { statusCode: 508 },
    );
  }

  return [...chain, normalized];
}

/**
 * Runs `callback` with `chain` bound in both `AsyncLocalStorage` and the
 * active `Zone` (when Zone.js is present) so nested in-process SSR fetches
 * observe their enclosing render chain.
 */
export function runWithSsrRenderChain<T>(
  chain: readonly string[],
  callback: () => T,
): T {
  const zone = currentZone();
  return renderChainStore.run(chain, () =>
    zone === undefined
      ? callback()
      : zone
          .fork({
            name: 'analog-ssr-render-guard',
            properties: { [RENDER_CHAIN_ZONE_KEY]: chain },
          })
          .run(callback),
  );
}
