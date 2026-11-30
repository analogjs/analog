import { describe, expect, it } from 'vitest';
import type { Plugin, PluginOption } from 'vite';
import { tanstackStart } from '../src/plugin/vite';

function flattenPlugins(options: Array<PluginOption>): Array<Plugin> {
  const result: Array<Plugin> = [];
  for (const item of options) {
    if (!item || typeof item !== 'object' || 'then' in item) continue;
    if (Array.isArray(item)) {
      result.push(...flattenPlugins(item));
    } else {
      result.push(item);
    }
  }
  return result;
}

describe('tanstack-angular-start vite plugin', () => {
  it('registers start core compiler and runtime plugins while omitting incompatible file-router generator plugins', () => {
    const plugins = flattenPlugins(tanstackStart());
    const names = plugins.map((plugin) => plugin.name);

    expect(names).toContain('tanstack-angular-start:config');
    expect(names.some((name) => name.includes('start'))).toBe(true);
    expect(names.some((name) => name.includes('router-generator'))).toBe(false);
    expect(names.some((name) => name.includes('code-splitter'))).toBe(false);

    const serverFnPlugins = plugins.filter((plugin) =>
      plugin.name.startsWith('tanstack-start-core::server-fn:'),
    );
    expect(serverFnPlugins.length).toBeGreaterThanOrEqual(2);
    for (const plugin of serverFnPlugins) {
      expect(plugin.enforce).toBe('post');
    }

    const configPlugin = plugins.find(
      (plugin) => plugin.name === 'tanstack-angular-start:config',
    );
    const configResult =
      typeof configPlugin?.config === 'function'
        ? configPlugin.config({}, { command: 'build', mode: 'production' })
        : undefined;
    const aliases = (
      configResult as { resolve?: { alias?: Array<{ find: RegExp }> } }
    )?.resolve?.alias;
    expect(
      aliases?.some((entry) => entry.find.test('@tanstack/angular-start')),
    ).toBe(true);
    expect(
      aliases?.some((entry) =>
        entry.find.test('@tanstack/angular-start/server-rpc'),
      ),
    ).toBe(true);
  });
});
