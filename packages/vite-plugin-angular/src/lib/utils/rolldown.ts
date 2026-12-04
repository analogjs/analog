import * as vite from 'vite';

export interface VitePluginContextMeta {
  viteVersion?: string;
  rolldownVersion?: string;
}

/**
 * Detects whether the running Vite instance uses Rolldown (Vite 8+).
 *
 * Prefers `meta` from the plugin hook context (`this?.meta`) over the static
 * `vite` import so dual-Vite installations (e.g. Vite 7 hoisted by
 * `@angular/build` alongside Vite 8 nested under `vitest`) detect the actual
 * host Vite instance rather than whichever copy Node resolved for this package.
 */
export function isRolldown(meta?: VitePluginContextMeta): boolean {
  if (meta && ('rolldownVersion' in meta || 'viteVersion' in meta)) {
    return !!meta.rolldownVersion;
  }

  return !!vite.rolldownVersion;
}

export function getJsTransformConfigKey(
  meta?: VitePluginContextMeta,
): 'oxc' | 'esbuild' {
  return isRolldown(meta) ? 'oxc' : 'esbuild';
}
