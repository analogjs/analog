import { existsSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join, relative, resolve } from 'node:path';
import type { Nitro, NitroEventHandler, PrerenderRoute } from 'nitro/types';
import type { DevEnvironment, Plugin, UserConfig } from 'vite';

import type { Options } from '../options.js';
import { SERVER_MODE_ID } from '../../server-mode-plugin.js';
import { injectServerFnIds } from '../inject-server-fn-ids.js';
import { serverFnFileId } from '../server-fn-id.js';
import type {
  PrerenderContentDir,
  PrerenderContentFile,
  PrerenderRouteConfig,
  PrerenderSitemapConfig,
} from './types.js';
import { getPageHandlers } from './get-page-handlers.js';
import { pageEndpointsPlugin } from './page-endpoints-plugin.js';
import { getMatchingContentFilesWithFrontMatter } from './get-content-files.js';
import { buildSitemap } from './build-sitemap.js';
import { addPostRenderingHooks } from './post-rendering-hook.js';
import {
  expandRoutesWithLocales,
  createI18nPostRenderingHook,
} from './i18n-prerender.js';
import { getServerFnHandlers } from './get-server-fn-handlers.js';
import {
  buildServerFnDispatchModule,
  getServerFnDispatchHandler,
  SERVER_FN_DISPATCH_VIRTUAL,
} from './server-fn-endpoints.js';

const SSR_ENTRY_VIRTUAL_ID = '\0virtual:@analogjs/nitro/ssr-entry';

interface NitroPluginContext {
  workspaceRoot: string;
  rootDir: string;
  sourceRoot: string;
}

type RouteSitemap =
  | PrerenderSitemapConfig
  | (() => PrerenderSitemapConfig)
  | undefined;

/**
 * Analog's NitroModule. Plug it into the Vite plugin chain alongside
 * `nitro()` from `nitro/vite`; nitro/vite picks up the `.nitro` property
 * and runs `setup(nitro)` once the Nitro instance is ready.
 */
export function analogNitroPlugin(options: Options = {}): Plugin {
  const workspaceRoot =
    options.workspaceRoot ?? process.env['NX_WORKSPACE_ROOT'] ?? process.cwd();
  const sourceRoot = 'src';
  const ssr = options.ssr ?? true;
  const apiPrefix = options.apiPrefix ?? 'api';

  let context: NitroPluginContext = {
    workspaceRoot,
    rootDir: '.',
    sourceRoot,
  };
  let ssrEntryMarkerPath = '';
  let userPublicDir: string | undefined;
  let isBuild = false;
  // Only active alongside `nitro()` from `nitro/vite`; apps on Nitro v2 use
  // `@analogjs/vite-plugin-nitro` instead.
  let enabled = false;
  let nitroH3Resolver: NitroH3Plugin;
  const ssrDepsReady = new WeakMap<DevEnvironment, Promise<void>>();
  // The document the client environment emitted for this build, captured in
  // `writeBundle` below. A build must render around this rather than the
  // source document: the source points at the unbundled entry, which only
  // resolves while Vite is serving.
  let builtIndexHtml: string | undefined;

  function waitForSsrDeps(environment: DevEnvironment): Promise<void> {
    let ready = ssrDepsReady.get(environment);
    if (!ready) {
      // Vite's subsequent init() calls return before the first run finishes.
      ready = Promise.resolve(environment.depsOptimizer?.init());
      ssrDepsReady.set(environment, ready);
    }
    return ready;
  }

  function refreshContext(viteRoot: string | undefined) {
    const root = viteRoot ?? process.cwd();
    context = {
      workspaceRoot,
      rootDir: relative(workspaceRoot, root) || '.',
      sourceRoot,
    };
    ssrEntryMarkerPath = resolve(
      context.workspaceRoot,
      context.rootDir,
      '.analog/__ssr-entry.mjs',
    );
  }

  function indexHtmlPath(): string {
    return resolve(
      context.workspaceRoot,
      context.rootDir,
      options.index ?? 'index.html',
    );
  }

  function readIndexHtml(): string {
    // Dev reads the source document so Vite can transform it and serve the
    // entry it points at.
    if (!isBuild) {
      const source = indexHtmlPath();
      return existsSync(source)
        ? readFileSync(source, 'utf-8')
        : '<!doctype html><html><body><div id="app"></div></body></html>';
    }
    if (builtIndexHtml === undefined) {
      throw new Error(
        `[analog] The client build produced no ${basename(indexHtmlPath())}, ` +
          `so there is no document to server-render around. Rendering around ` +
          `the source document instead would ship markup pointing at the ` +
          `unbundled entry, which does not exist in a build.`,
      );
    }
    return builtIndexHtml;
  }

  function resolveEntryServer(): string {
    return (
      options.entryServer ??
      resolve(
        context.workspaceRoot,
        context.rootDir,
        `${sourceRoot}/main.server.ts`,
      )
    );
  }

  const plugin: Plugin & {
    nitro: { setup: (nitro: Nitro) => void | Promise<void> };
  } = {
    name: '@analogjs/nitro',
    enforce: 'pre',

    config(userConfig, configEnv) {
      enabled = hasNitroVitePlugin(userConfig);
      if (!enabled) {
        return;
      }
      refreshContext(userConfig.root);
      isBuild = configEnv?.command === 'build';
      nitroH3Resolver = nitroH3Plugin(
        resolve(context.workspaceRoot, context.rootDir),
      );

      // Capture the user's Vite `publicDir` so the nitro `setup()` hook can
      // register it as a Nitro `publicAssets` source. nitro/vite forces the
      // client environment's `build.copyPublicDir` to `false`
      // (vite.mjs:248), expecting Nitro to manage public assets — but
      // doesn't auto-add the user's `publicDir`. Without this, anything
      // under `src/public/` (e.g. `/assets/shipping.json`) 404s during SSR
      // and ofetch consumers parse the catch-all SSR HTML as JSON.
      if (userConfig.publicDir !== false) {
        userPublicDir = resolve(
          context.workspaceRoot,
          context.rootDir,
          (userConfig.publicDir as string | undefined) ?? 'public',
        );
      }

      // Bridge the legacy `BUILD_PRESET` env var that `@analogjs/vite-plugin-nitro`
      // accepted into Nitro v3's `NITRO_PRESET`, and auto-pick the matching
      // preset when the build runs inside a host's CI (each host sets its
      // own well-known env var). Mirrors the legacy plugin's behavior so
      // users upgrading don't need to change their CI configuration.
      if (!process.env['NITRO_PRESET']) {
        if (process.env['BUILD_PRESET']) {
          process.env['NITRO_PRESET'] = process.env['BUILD_PRESET'];
        } else if (process.env['VERCEL']) {
          process.env['NITRO_PRESET'] = 'vercel';
        } else if (process.env['NETLIFY']) {
          process.env['NITRO_PRESET'] = 'netlify';
        } else if (process.env['CF_PAGES']) {
          process.env['NITRO_PRESET'] = 'cloudflare-pages';
        }
      }

      const overrides: UserConfig = {
        // Vite 8 defaults `server.fs.allow` to `[searchForWorkspaceRoot(root)]`,
        // which should already cover the workspace root. In practice, nitro/vite's
        // env-runner loads its own `dev-entry.mjs` from a pnpm content-hash path
        // (`node_modules/.pnpm/nitro@.../...`) through Vite's ModuleRunner and
        // hits an `ERR_LOAD_URL`/"Does the file exist?" error unless an explicit
        // allow entry covers the same root. Whitelist the workspace root here so
        // users don't have to write the workaround in every vite.config.ts.
        server: {
          fs: {
            allow: [context.workspaceRoot],
          },
        },
        // nitro/vite defaults the client environment's input to
        // `renderer.template` (vite.mjs:240). We install our own renderer
        // handler and delete that template — Nitro's template-serving
        // renderer just returns the raw document — which leaves the client
        // environment with no input, and an environment without one is
        // skipped (vite.mjs:78). The build then emits no browser bundles at
        // all and the client never boots. Point it at the source document
        // ourselves.
        //
        // Declared ahead of `ssr` so it builds first: the SSR bundle inlines
        // the document it renders around, so the client output has to exist
        // by the time that bundle is built.
        environments: {
          client: {
            build: { rollupOptions: { input: indexHtmlPath() } },
          },
        } as UserConfig['environments'],
      };

      if (ssr) {
        // nitro/vite registers the SSR service from
        // `environments.ssr.build.rollupOptions.input`.
        (overrides.environments as Record<string, unknown>)['ssr'] = {
          build: {
            outDir: resolve(
              context.workspaceRoot,
              'dist',
              context.rootDir,
              'ssr',
            ),
            rollupOptions: {
              input: { index: ssrEntryMarkerPath },
            },
          },
        };
      }

      return overrides;
    },

    configureServer(server) {
      const environment = server.environments['ssr'];
      if (enabled && ssr && environment) {
        // Capture initialization before listen(); entry resolution propagates failures.
        void waitForSsrDeps(environment).catch(() => undefined);
      }
    },

    resolveId: {
      filter: {
        // eslint-disable-next-line no-control-regex
        id: /^(?:h3|\0virtual:@analogjs\/nitro\/ssr-entry)$|[\\/]\.analog[\\/]__ssr-entry\.mjs$/,
      },
      handler(id, importer, resolveOptions) {
        if (enabled && id === 'h3') {
          return nitroH3Resolver.resolveId.handler.call(
            this,
            id,
            importer,
            resolveOptions,
          );
        }
        if (id === ssrEntryMarkerPath || id === SSR_ENTRY_VIRTUAL_ID) {
          if (ssr && !isBuild && this.environment.name === 'ssr') {
            return waitForSsrDeps(this.environment as DevEnvironment).then(
              () => SSR_ENTRY_VIRTUAL_ID,
            );
          }
          return SSR_ENTRY_VIRTUAL_ID;
        }
        return null;
      },
    },

    load: {
      filter: {
        // eslint-disable-next-line no-control-regex
        id: /^\0virtual:@analogjs\/nitro\/ssr-entry$/,
      },
      handler(id) {
        if (id !== SSR_ENTRY_VIRTUAL_ID) return null;
        return generateSsrEntryWrapper(resolveEntryServer(), readIndexHtml());
      },
    },

    // Take the rendered-around document from the client environment's own
    // output rather than guessing where it landed. A guessed path can name a
    // leftover from an earlier build, which serves pages an application bundle
    // that no longer matches the markup around it.
    //
    // `writeBundle` rather than `generateBundle`: this plugin is
    // `enforce: 'pre'`, so its `generateBundle` runs before `vite:build-html`
    // emits the document. `writeBundle` runs once every `generateBundle` has.
    writeBundle(_outputOptions, bundle) {
      if (
        !enabled ||
        (this as { environment?: { name?: string } }).environment?.name !==
          'client'
      ) {
        return;
      }
      const emitted = bundle[basename(indexHtmlPath())];
      if (emitted?.type === 'asset') {
        const { source } = emitted;
        builtIndexHtml =
          typeof source === 'string'
            ? source
            : new TextDecoder().decode(source);
      }
    },

    nitro: {
      async setup(nitro) {
        // refreshContext may not have run yet if nitro/vite resolved the
        // plugin before `config()`; fall back to nitro's own root.
        if (!context || context.rootDir === '.') {
          refreshContext(nitro.options.rootDir);
        }

        // Nitro's default dev runner answers from a worker, and the response
        // does not survive the trip back: the server adapter receives a value
        // it cannot read headers from, so every request Nitro handles hangs
        // without a status. Run the environment in process until that path is
        // fixed upstream. An explicit `devServer.runner` or `NITRO_DEV_RUNNER`
        // still wins.
        if (
          nitro.options.dev &&
          !process.env['NITRO_DEV_RUNNER'] &&
          !nitro.options.devServer?.runner
        ) {
          nitro.options.devServer = {
            ...nitro.options.devServer,
            runner: 'self',
          };
        }

        // Preserve the legacy `@analogjs/vite-plugin-nitro` final output
        // layout so downstream tooling (deploy scripts, docs, the
        // `dist/analog/server` start command) keeps working. nitro/vite's
        // default `<rootDir>/.output` would otherwise drop artifacts in an
        // unexpected location for users upgrading from v2.
        //
        // Build only. During dev, leaving the output paths at Nitro's
        // defaults keeps the dev server's `readAsset` happy — those
        // virtuals expect to read from the in-memory module graph, not
        // from a `dist/` directory that doesn't exist yet.
        //
        // `buildDir` (Nitro's intermediate scratch dir) stays at its default
        // inside the project root. Nitro's prerender phase re-bundles SSR
        // chunks out of `<buildDir>/vite/services/ssr/`, and Rolldown's
        // resolver walks up from those files looking for `node_modules/`.
        // Keeping `buildDir` adjacent to the project root means workspace
        // packages installed at `<rootDir>/node_modules/` (the usual install
        // shape for both standalone and Nx setups) remain reachable.
        if (!nitro.options.dev) {
          // Deployment presets (Vercel, Netlify, Cloudflare, Firebase, ...)
          // own their own output layout — Vercel writes the Build Output API
          // tree under `.vercel/output/`, Netlify expects functions under
          // `.netlify/functions-internal/` with static assets under `dist/`,
          // and so on. Clobbering `output.{dir,publicDir,serverDir}` for
          // those presets leaves functions and static files in different
          // trees and breaks the deploy. Only override when running the
          // default node-server preset (or no preset at all) so docs and
          // the legacy `dist/analog/server` start command keep working for
          // standalone Node deployments.
          const preset = (nitro.options.preset ?? '').toLowerCase();
          const isManagedPreset =
            preset !== '' &&
            preset !== 'node-server' &&
            preset !== 'node' &&
            preset !== 'nitro-dev';

          // Vercel's Build Output API expects `.vercel/output/` at the cwd
          // `vercel build` runs from (the repo root). Nitro's preset anchors
          // to `{{rootDir}}`, so in Nx monorepos artifacts land at
          // `apps/<name>/.vercel/output/` and the deploy can't find them.
          // Hoist to workspace root and apply Analog's runtime defaults.
          if (preset.includes('vercel')) {
            const vercel = (nitro.options as { vercel?: Record<string, any> })
              .vercel;
            (nitro.options as { vercel?: Record<string, any> }).vercel = {
              ...vercel,
              entryFormat: vercel?.entryFormat ?? 'node',
              functions: {
                runtime: vercel?.functions?.runtime ?? 'nodejs24.x',
                ...vercel?.functions,
              },
            };
            const vercelDir = resolve(context.workspaceRoot, '.vercel/output');
            nitro.options.output = {
              ...nitro.options.output,
              dir: vercelDir,
              serverDir: resolve(vercelDir, 'functions/__server.func'),
              publicDir: resolve(vercelDir, 'static'),
            };
          }

          // Netlify auto-discovers functions under
          // `<workspaceRoot>/.netlify/functions-internal/`. Nitro's netlify
          // preset anchors that to `{{rootDir}}`, which in Nx monorepos
          // becomes `apps/<name>/.netlify/...` and is invisible to the
          // Netlify deploy. Hoist the functions to the workspace root so
          // `nx build <app>` produces a deploy-ready tree at the repo root.
          // Keep `publicDir` under `dist/<rootDir>/analog/public/` (the
          // legacy Analog Netlify publish layout) — the user wires their
          // `netlify.toml` publish path to it.
          if (preset === 'netlify' || preset === 'netlify-edge') {
            const netlifyDir = resolve(
              context.workspaceRoot,
              '.netlify/functions-internal',
            );
            nitro.options.output = {
              ...nitro.options.output,
              dir: netlifyDir,
              serverDir: resolve(netlifyDir, 'server'),
              publicDir: resolve(
                context.workspaceRoot,
                'dist',
                context.rootDir,
                'analog/public',
              ),
            };
          }

          // Cloudflare Pages/Workers presets anchor their output at
          // `{{rootDir}}/dist` or `{{rootDir}}/.output`, which puts the
          // deploy tree at `apps/<name>/...` for Nx monorepos. Hoist to
          // `<workspaceRoot>/dist/<rootDir>/` so `wrangler pages deploy
          // dist/<rootDir>` from the workspace root finds `_worker.js/`
          // alongside the static assets.
          if (preset.includes('cloudflare')) {
            const cfDir = resolve(
              context.workspaceRoot,
              'dist',
              context.rootDir,
            );
            nitro.options.output = {
              ...nitro.options.output,
              dir: cfDir,
              publicDir: cfDir,
              serverDir: resolve(cfDir, '_worker.js'),
            };
          }

          if (!isManagedPreset) {
            const distRoot = resolve(
              context.workspaceRoot,
              'dist',
              context.rootDir,
            );
            nitro.options.output = {
              ...nitro.options.output,
              dir: resolve(distRoot, 'analog'),
              publicDir: resolve(distRoot, 'analog/public'),
              serverDir: resolve(distRoot, 'analog/server'),
            };
          }

          // Nitro v3's prerender writer compares `filePath.startsWith(publicDir)`
          // with `filePath` built via `node:path.join` (platform-native
          // separators on Windows) and `publicDir` set via `resolveNitroPath`
          // (always forward slashes via pathe). On Windows the two sides
          // disagree and every route is marked `(skipped)` — no HTML is
          // written. Hook `prerender:route` and write the file ourselves
          // when Nitro has skipped it but the route generated content.
          nitro.hooks.hook('prerender:route', async (route) => {
            if (!route.skip || route.error) return;
            const buffer = route.data;
            if (!buffer || !route.fileName) return;
            const filePath = resolve(
              nitro.options.output.publicDir,
              route.fileName.replace(/^[\\/]+/, ''),
            );
            try {
              await mkdir(dirname(filePath), { recursive: true });
              await writeFile(filePath, Buffer.from(buffer));
              route.skip = false;
            } catch {
              // leave Nitro's skip in place if the manual write also fails
            }
          });
        }

        // Register the user's Vite `publicDir` (e.g. `src/public/`) as a
        // Nitro public asset source. nitro/vite turns off Vite's own copy
        // of publicDir so Nitro can take over, but doesn't auto-bridge the
        // user's setting — without this entry, files like
        // `src/public/assets/shipping.json` aren't served and `HttpClient`
        // SSR fetches fall through to the catch-all SSR renderer, leaking
        // HTML where consumers expected JSON.
        if (userPublicDir && existsSync(userPublicDir)) {
          const already = nitro.options.publicAssets.some(
            (asset) => asset.dir === userPublicDir,
          );
          if (!already) {
            nitro.options.publicAssets.push({
              dir: userPublicDir,
              baseURL: '/',
              maxAge: 0,
              fallthrough: true,
            });
          }
        }

        // Bridge the outer Nitro's `output.publicDir` into the prerender's
        // own Nitro instance. Nitro spawns a nested `nitroRenderer` for the
        // prerender pass (`createNitro({ preset: 'nitro-prerender' })`) and
        // builds the public-assets manifest by glob-scanning that
        // instance's `output.publicDir`. The nested config resets
        // `output.publicDir` to undefined and resolves it against the
        // prerender preset defaults (`<rootDir>/.output/public`), so the
        // scan hits an empty directory and the manifest is empty — every
        // `HttpClient.get('/assets/...')` during SSR then falls through to
        // the catch-all SSR renderer and the consumer parses HTML as JSON.
        // Force the nested publicDir to match the outer publicDir (which
        // `copyPublicAssets` has already populated by this point).
        nitro.hooks.hook(
          'prerender:config',
          (prerendererConfig: { output?: Record<string, unknown> }) => {
            prerendererConfig.output = {
              ...prerendererConfig.output,
              publicDir: nitro.options.output.publicDir,
            };
          },
        );

        const pageHandlers: NitroEventHandler[] = getPageHandlers({
          workspaceRoot: context.workspaceRoot,
          sourceRoot: context.sourceRoot,
          rootDir: context.rootDir,
          additionalPagesDirs: options.additionalPagesDirs,
        });
        nitro.options.handlers.push(...pageHandlers);
        registerServerFns(nitro, context);

        const serverDir = resolve(
          context.workspaceRoot,
          context.rootDir,
          `${context.sourceRoot}/server`,
        );
        const apiDirs = (options.additionalAPIDirs ?? []).map((dir) =>
          resolve(context.workspaceRoot, `.${dir}`),
        );
        for (const dir of [serverDir, ...apiDirs]) {
          if (existsSync(dir) && !nitro.options.scanDirs.includes(dir)) {
            nitro.options.scanDirs.push(dir);
          }
        }

        // Forced externals skip Nitro's tracing, so copy rxjs into the server
        // output for deployments without node_modules, like Vercel functions.
        if (nitro.options.node && nitro.options.noExternals !== true) {
          (nitro.options.traceDeps ??= []).push('rxjs');
        }

        nitro.hooks.hook('build:config', (_n, buildConfig) => {
          const rollupConfig: any = buildConfig.rollup ?? buildConfig.rolldown;
          if (Array.isArray(rollupConfig.plugins)) {
            rollupConfig.plugins.push(
              nitroH3Resolver,
              pageEndpointsPlugin(),
              serverFnIdPlugin(resolve(context.workspaceRoot, context.rootDir)),
            );
          }
          // Same rule as Nitro's own externals: worker presets ship a single
          // self-contained bundle with no module resolver.
          if (nitro.options.node && nitro.options.noExternals !== true) {
            applyAnalogNitroExternals(rollupConfig);
          }
          sanitizeNitroBundlerConfig(rollupConfig);
        });

        if (ssr) {
          // Override Nitro's auto-detected template-serving renderer with one
          // that routes HTML requests to our SSR service. Nitro's
          // `resolveRendererOptions` finds `index.html` at the project root
          // and installs `internal/routes/renderer-template[.dev]`, which
          // just serves the raw template. nitro/vite's own SSR-routing
          // renderer only auto-installs when both `renderer.handler` and
          // `renderer.template` are empty (vite.mjs:574), which never holds
          // for a typical app — so we install our own renderer virtual
          // explicitly here.
          //
          // `#analog/ssr` is a Nitro virtual (not a Vite virtual) so it
          // resolves under both Vite-built bundles (main) and Rolldown-built
          // bundles (Nitro's prerender, which forces builder: 'rolldown' —
          // see nitro/dist/_chunks/nitro.mjs:769). That sidesteps nitro/vite's
          // prodSetup polyfill, which is Vite-only and leaves
          // `__nitro_vite_envs__` unset in the prerender bundle.
          nitro.options.virtual['#analog/ssr'] = () =>
            generateSsrServiceVirtual(nitro);
          // Lazy: `setup()` runs before any environment builds, so reading
          // the template here would read it before the client has emitted
          // one. Nitro resolves this virtual when it bundles — the prerender
          // pass and the final server build, both after the client build.
          nitro.options.virtual['#analog/ssr-renderer'] = () =>
            generateSsrRendererVirtual(
              readIndexHtml(),
              apiPrefix,
              nitro.options.baseURL,
            );
          nitro.options.renderer ??= {};
          nitro.options.renderer.handler = '#analog/ssr-renderer';
          delete nitro.options.renderer.template;

          // Nitro resolves `renderer.handler` to a file on disk while it
          // creates the prerender instance, which rejects the virtual id.
          // Hide the renderer from that resolution and restore the virtual
          // handler before the prerenderer syncs its routes.
          nitro.hooks.hook('prerender:config', (prerendererConfig) => {
            prerendererConfig.renderer = false;
            // The prerender instance is created from the raw user config, so
            // pass along the rules carrying the `ssr: false` headers.
            prerendererConfig.routeRules = nitro.options.routeRules;
          });
          nitro.hooks.hook('prerender:init', (prerenderer) => {
            prerenderer.options.renderer = { handler: '#analog/ssr-renderer' };
          });

          // The client build emits an `index.html` shell, and copying the
          // public assets puts it in the output directory. Nitro answers from
          // the public assets ahead of the renderer, so `/` would be served
          // that shell instead of being rendered. Nitro calls this hook once
          // the assets are in place, before prerendering and the server build.
          nitro.hooks.hook('prerender:routes', () => {
            const publicDir = resolve(nitro.options.output.publicDir);
            for (const extension of ['', '.br', '.gz']) {
              const indexFile = resolve(publicDir, `index.html${extension}`);
              if (existsSync(indexFile)) {
                unlinkSync(indexFile);
              }
            }
          });
        } else if (!nitro.options.dev) {
          const existingHandler = nitro.options.renderer?.handler;
          const isDefaultTemplateRenderer =
            !existingHandler ||
            /(?:^|[\\/])internal[\\/]routes[\\/]renderer-template(?:\.dev)?\.mjs$/.test(
              existingHandler,
            );
          if (isDefaultTemplateRenderer) {
            // Guard production client-only fallbacks so unmatched API routes
            // return 404 instead of index.html. Dev leaves Nitro's Vite HTML
            // template renderer in place, and explicit custom handlers are kept.
            nitro.options.virtual['#analog/client-renderer'] = () =>
              generateClientRendererVirtual(
                readIndexHtml(),
                apiPrefix,
                nitro.options.baseURL,
              );
            nitro.options.renderer ??= {};
            nitro.options.renderer.handler = '#analog/client-renderer';
            delete nitro.options.renderer.template;
            nitro.hooks.hook('prerender:config', (prerendererConfig) => {
              prerendererConfig.renderer = false;
            });
            nitro.hooks.hook('prerender:init', (prerenderer) => {
              prerenderer.options.renderer = {
                handler: '#analog/client-renderer',
              };
            });
          }
        }

        injectAnalogRouteRuleHeaders(nitro);

        await wirePrerender(nitro, options, context, apiPrefix);

        if (options.i18n) {
          addPostRenderingHooks(nitro, [
            createI18nPostRenderingHook({
              defaultLocale: options.i18n.defaultLocale,
              locales: options.i18n.locales,
            }),
          ]);
        }
      },
    },
  };

  return plugin;
}

function hasNitroVitePlugin(userConfig: UserConfig): boolean {
  const plugins = ((userConfig.plugins ?? []) as unknown[]).flat(Infinity) as (
    | { name?: string }
    | null
    | undefined
  )[];
  return plugins.some((plugin) => plugin?.name === 'nitro:main');
}

type ResolveIdObjectHook = Extract<
  NonNullable<Plugin['resolveId']>,
  { handler: unknown }
>;
type NitroH3Plugin = Plugin & { resolveId: ResolveIdObjectHook };

/**
 * Resolves `h3` from Nitro's own package, so server code always uses the h3
 * version the server runs on.
 */
function nitroH3Plugin(root: string): NitroH3Plugin {
  let nitroPackageJson: string | undefined;
  return {
    name: 'analogjs-nitro-h3',
    resolveId: {
      filter: {
        id: /^h3$/,
      },
      handler(id, _importer, resolveOptions) {
        if (id !== 'h3') {
          return null;
        }
        nitroPackageJson ??= createRequire(join(root, 'noop.js')).resolve(
          'nitro/package.json',
        );
        return this.resolve(id, nitroPackageJson, {
          ...resolveOptions,
          skipSelf: true,
        });
      },
    },
  };
}

/**
 * Registers the `/_analog/fn/:id` dispatch handler when the app defines server
 * functions in `*.server.ts` files.
 */
function registerServerFns(nitro: Nitro, context: NitroPluginContext): void {
  const modules = getServerFnHandlers(context);
  if (!modules.length) {
    return;
  }

  const root = resolve(context.workspaceRoot, context.rootDir);
  const appConfigModule = [
    `${root}/${context.sourceRoot}/app/app.config.server.ts`,
    `${root}/${context.sourceRoot}/app.config.server.ts`,
  ].find((candidate) => existsSync(candidate));

  nitro.options.handlers.push(getServerFnDispatchHandler());
  nitro.options.virtual[SERVER_FN_DISPATCH_VIRTUAL] =
    buildServerFnDispatchModule({ modules, appConfigModule, root });
}

/**
 * Stamps the derived id into each `serverFn` in the Nitro server bundle, so it
 * registers under the route the client calls.
 */
function serverFnIdPlugin(projectRoot: string): Plugin {
  return {
    name: 'analogjs-server-fn-id',
    transform: {
      filter: {
        id: /\.server\.ts$/,
      },
      handler(code, id) {
        if (!id.endsWith('.server.ts')) {
          return;
        }
        const injected = injectServerFnIds(
          code,
          serverFnFileId(id, projectRoot),
        );
        return injected ? { code: injected.code, map: null } : undefined;
      },
    },
  };
}

const SERVER_FN_PREFIX = '/_analog/fn';

function trimSlashes(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === '/') start++;
  while (end > start && value[end - 1] === '/') end--;
  return value.slice(start, end);
}

function normalizeRoutePrefix(prefix: string, fallback: string): string {
  const trimmed = trimSlashes(prefix);
  return trimmed ? `/${trimmed}` : fallback;
}

function normalizeBaseUrl(baseURL?: string): string {
  if (!baseURL || baseURL === '/') {
    return '/';
  }
  const trimmed = trimSlashes(baseURL);
  return trimmed ? `/${trimmed}/` : '/';
}

function unmatchedServerRouteGuard(
  apiPrefix: string,
  baseURL?: string,
): string {
  const normalizedApiPrefix = normalizeRoutePrefix(apiPrefix, '/api');
  const normalizedBaseUrl = normalizeBaseUrl(baseURL);
  return `const API_PREFIX = ${JSON.stringify(normalizedApiPrefix)};
const SERVER_FN_PREFIX = ${JSON.stringify(SERVER_FN_PREFIX)};
const BASE_URL = ${JSON.stringify(normalizedBaseUrl)};

function isUnmatchedServerRoute(pathname) {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    // keep raw pathname when percent-encoding is malformed
  }
  const path =
    BASE_URL !== '/' && decoded.startsWith(BASE_URL)
      ? decoded.slice(BASE_URL.length - 1)
      : decoded;
  return (
    path === API_PREFIX ||
    path.startsWith(API_PREFIX + '/') ||
    path === SERVER_FN_PREFIX ||
    path.startsWith(SERVER_FN_PREFIX + '/')
  );
}`;
}

/**
 * Builds the h3 handler installed as Nitro's `renderer.handler`. Returns 404
 * for unmatched API and server-function paths, short-circuits `ssr: false`
 * routes to the raw client template, and dispatches everything else to the SSR
 * service env (`fetchService("ssr", req)` in dev, `__nitro_vite_envs__` in prod).
 */
function generateSsrRendererVirtual(
  template: string,
  apiPrefix = 'api',
  baseURL?: string,
): string {
  return `
import { defineHandler } from 'nitro/h3';
import { getRouteRules } from 'nitro/app';
import ssr from '#analog/ssr';

const TEMPLATE = ${JSON.stringify(template)};
${unmatchedServerRouteGuard(apiPrefix, baseURL)}

export default defineHandler(async (event) => {
  if (isUnmatchedServerRoute(event.url.pathname)) {
    return new Response('Not Found', { status: 404 });
  }
  event.res.headers.set('content-type', 'text/html; charset=utf-8');
  // 'x-analog-no-ssr' is stamped on the route rule headers by
  // injectAnalogRouteRuleHeaders. Nitro writes those headers after the
  // handler runs, so read the matched rules.
  const { routeRules } = getRouteRules(event.req.method, event.url.pathname);
  if (routeRules?.headers?.['x-analog-no-ssr'] === 'true') {
    return TEMPLATE;
  }
  const service = ssr.default ?? ssr;
  // The SSR service renders without a Node response, so forward the
  // \`streaming: false\` rule on the request for the renderer to read. Only
  // the route rule decides it, never the client.
  const headers = new Headers(event.req.headers);
  headers.delete('x-analog-no-ssr');
  headers.delete('x-analog-no-streaming');
  if (routeRules?.headers?.['x-analog-no-streaming'] === 'true') {
    headers.set('x-analog-no-streaming', 'true');
  }
  const request = new Request(event.req.url, {
    method: event.req.method,
    headers,
    signal: event.req.signal,
  });
  request.waitUntil = (task) => event.waitUntil(task);
  return service.fetch(request);
});
`;
}

function generateClientRendererVirtual(
  template: string,
  apiPrefix = 'api',
  baseURL?: string,
): string {
  return `
import { defineHandler } from 'nitro/h3';

const TEMPLATE = ${JSON.stringify(template)};
${unmatchedServerRouteGuard(apiPrefix, baseURL)}

export default defineHandler(async (event) => {
  if (isUnmatchedServerRoute(event.url.pathname)) {
    return new Response('Not Found', { status: 404 });
  }
  event.res.headers.set('content-type', 'text/html; charset=utf-8');
  return TEMPLATE;
});
`;
}

/**
 * Resolves \`#analog/ssr\` to the SSR fetch handler. The shape returned by
 * this function is bundler-agnostic: works in Vite-built main bundles and
 * Rolldown-built prerender bundles alike.
 *
 * - Dev: dispatch through nitro/vite's env runner (\`fetchService\`); the SSR
 *   service module isn't on disk yet, so we delegate to the runner.
 * - Build / prerender: re-export the built SSR entry directly from the
 *   filesystem. By the time Nitro's bundlers ask for \`#analog/ssr\`, Vite has
 *   already produced \`<buildDir>/vite/services/ssr/<entry>.mjs\` (or \`.js\`
 *   when the app's package.json sets \`"type": "module"\`).
 */
function generateSsrServiceVirtual(nitro: Nitro): string {
  if (nitro.options.dev) {
    return `
import { fetchService } from 'nitro/services';
export default {
  // The dev runner answers from a worker, and a rejection there comes back as
  // something Nitro cannot turn into a response, so the request hangs with no
  // status and no message. Answer with the failure instead.
  async fetch(req) {
    try {
      return await fetchService('ssr', req);
    } catch (err) {
      console.error('[analog ssr]', err);
      const message = err instanceof Error ? (err.stack ?? err.message) : String(err);
      return new Response(message, {
        status: 500,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
  },
};
`;
  }

  const ssrDir = resolve(nitro.options.buildDir, 'vite/services/ssr');
  if (!existsSync(ssrDir)) {
    return `export default { async fetch() { throw new Error('Analog SSR service directory missing: ${ssrDir}'); } };`;
  }
  const entries = readdirSync(ssrDir).filter((f) => /\.m?js$/.test(f));
  if (entries.length === 0) {
    return `export default { async fetch() { throw new Error('No Analog SSR entry file built in: ${ssrDir}'); } };`;
  }
  // Prefer 'main.server' if present; otherwise take the only entry.
  const entry =
    entries.find((f) => /^main\.server\.m?js$/.test(f)) ?? entries[0];
  const entryPath = resolve(ssrDir, entry);
  return `export { default } from ${JSON.stringify(entryPath)};`;
}

/**
 * Packages Analog forces external in the Nitro server bundle. Each entry is
 * here for a specific reason — see comments.
 */
const ANALOG_NITRO_EXTERNALS = [
  // rxjs ships per-entry CJS/ESM facades that confuse the Nitro/Rolldown
  // resolver during bundling.
  'rxjs',
  // node-fetch-native's polyfill subpath rewrites global fetch and isn't
  // safe to inline into the Nitro bundle.
  'node-fetch-native/dist/polyfill',
  // sharp ships platform-specific native binaries under @img/sharp-*. pnpm
  // creates symlinks for ALL optional platform deps but only installs the
  // matching one, leaving broken symlinks that crash Nitro's externals
  // plugin with ENOENT during realpath(). Externalizing sharp avoids
  // bundling it; the user's app resolves it from node_modules at runtime.
  'sharp',
];

function applyAnalogNitroExternals(rollupConfig: { external?: unknown }): void {
  // Rolldown's `external` only accepts `Array<string | RegExp>`; promote
  // whatever shape Nitro gave us (regex, single string, undefined) to an
  // array and append Analog's entries as regex patterns that also match
  // sub-paths (e.g. `sharp` matches `sharp/lib/foo`).
  const prev = rollupConfig.external;
  const existing: Array<string | RegExp> =
    prev === undefined
      ? []
      : Array.isArray(prev)
        ? (prev as Array<string | RegExp>)
        : prev instanceof RegExp
          ? [prev]
          : typeof prev === 'string'
            ? [prev]
            : [];

  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  for (const entry of ANALOG_NITRO_EXTERNALS) {
    const pattern = new RegExp(`^${escapeRegExp(entry)}(?:/|$)`);
    if (!existing.some((p) => String(p) === String(pattern))) {
      existing.push(pattern);
    }
  }

  rollupConfig.external = existing;
}

/**
 * Workarounds for Nitro v3 + Rolldown bundler interaction quirks. Each
 * is narrowly scoped and can be removed once the upstream bug is fixed:
 *
 * 1. `output.codeSplitting` — Nitro 3.0.x sets this; Rolldown rejects it
 *    as an unknown key.
 * 2. `output.manualChunks` — Nitro's default manual chunking crashes
 *    Nitro's prerender rebundle.
 * 3. `output.chunkFileNames` — Nitro's chunk-name function produces
 *    route-derived `[token]` patterns which Rollup/Rolldown interprets as
 *    placeholders; we rewrite non-standard tokens to `_token_`.
 */
function sanitizeNitroBundlerConfig(rollupConfig: { output?: unknown }): void {
  const output = rollupConfig.output;
  if (!output || Array.isArray(output) || typeof output !== 'object') return;
  const out = output as Record<string, unknown>;

  if ('codeSplitting' in out) delete out['codeSplitting'];
  if ('manualChunks' in out) delete out['manualChunks'];

  const VALID_ROLLUP_PLACEHOLDER = /^\[(?:name|hash|format|ext)\]$/;
  const chunkFileNames = out['chunkFileNames'];
  if (typeof chunkFileNames === 'function') {
    const originalFn = chunkFileNames as (...args: unknown[]) => unknown;
    out['chunkFileNames'] = (...args: unknown[]) => {
      const result = originalFn(...args);
      if (typeof result !== 'string') return result;
      return result.replace(/\[[^\]]+\]/g, (match: string) =>
        VALID_ROLLUP_PLACEHOLDER.test(match)
          ? match
          : `_${match.slice(1, -1)}_`,
      );
    };
  }
}

/**
 * Walks Nitro's resolved routeRules and stamps `x-analog-no-ssr` onto any rule
 * setting `ssr`, and `x-analog-no-streaming` onto any rule setting
 * `streaming`. Nitro drops `false` values when it merges rules, so the headers
 * carry them, and a narrower `true` rule overrides with `'false'`. The SSR
 * renderer virtual above reads them from the matched rules, and they reach
 * the response as hints for downstream consumers (CDN, edge logic).
 */
export function injectAnalogRouteRuleHeaders(nitro: Nitro): void {
  const routeRules = nitro.options.routeRules as
    | Record<
        string,
        {
          ssr?: boolean;
          streaming?: boolean;
          headers?: Record<string, string>;
        }
      >
    | undefined;
  if (!routeRules) return;

  for (const rule of Object.values(routeRules)) {
    if (typeof rule?.ssr === 'boolean') {
      rule.headers = { ...rule.headers, 'x-analog-no-ssr': String(!rule.ssr) };
    }
    if (typeof rule?.streaming === 'boolean') {
      rule.headers = {
        ...rule.headers,
        'x-analog-no-streaming': String(!rule.streaming),
      };
    }
  }
}

/**
 * Builds the SSR service entry source. The wrapper imports the user's
 * `main.server.ts` Angular renderer and adapts it to the `{ fetch(req) }`
 * shape that nitro/vite's service mechanism expects.
 */
function generateSsrEntryWrapper(
  entryServer: string,
  template: string,
): string {
  return `
// Import \`serverFetch\` from the root \`nitro\` entry rather than \`nitro/app\`.
// The /app subpath creates a fresh \`useNitroApp()\` instance scoped to the
// importing bundle, which in our setup is the standalone SSR vite bundle —
// it has no route handlers, so every fetch 404s. The root entry instead
// reads \`globalThis.__nitro__.{default,prerender}\`, which the surrounding
// Nitro server (prerender pass or production runtime) has already
// populated with the real app + handlers.
// Set \`ngServerMode\` before the Angular renderer and its app config evaluate,
// otherwise \`provideClientHydration()\` registers browser-only features such
// as event replay on the server.
import ${JSON.stringify(SERVER_MODE_ID)};
import { serverFetch as nitroServerFetch } from 'nitro';
import { getProxyRequestHeaders } from 'nitro/h3';
import { createFetch } from 'ofetch';
import renderer from ${JSON.stringify(entryServer)};

const TEMPLATE = ${JSON.stringify(template)};

const normalizeRequestPath = (url) =>
  url.replace(/\\/index\\.html(?=$|[?#])/, '/');

// In-process fetch wired into Nitro's request pipeline. Angular's HttpClient
// (via withFetch()) and Analog's injectLoad() call this during SSR/prerender
// so they hit the running app's page-endpoint and API routes without going
// through the network — the prerender pipeline doesn't have a listening
// socket. Without this, every SSR data fetch ECONNREFUSEs and Angular's
// router fails to resolve any data-bound route, producing an empty
// <router-outlet/> in the prerendered HTML.
const ssrFetch = (resource, init) => {
  let url = typeof resource === 'string'
    ? resource
    : resource instanceof URL
      ? resource.href
      : resource.url;
  // Relative URLs from injectAPIPrefix() etc. need a host for Nitro's
  // Request constructor to accept them.
  if (typeof url === 'string' && url.startsWith('/')) {
    url = 'http://localhost' + url;
  }
  return nitroServerFetch(url, init);
};

// Wrap in ofetch so consumers that expect \`$fetch.raw()\` (the router's
// request-context interceptor short-circuits SSR HttpClient calls through
// \`globalThis.$fetch.raw\`) can call it. Set on globalThis so router code
// running inside the Angular renderer can find it.
const ssrOFetch = createFetch({ fetch: ssrFetch });
if (typeof globalThis.$fetch === 'undefined') {
  globalThis.$fetch = ssrOFetch;
}

// Like h3's fetchWithEvent: in-process requests carry the incoming request's
// headers (minus hop-by-hop) and are cancelled with it. Conditional and range
// headers describe the document, not the data it loads.
const DOCUMENT_ONLY_HEADERS = [
  'if-match',
  'if-none-match',
  'if-modified-since',
  'if-unmodified-since',
  'if-range',
  'range',
];
const requestOFetch = (req) =>
  createFetch({
    fetch: (resource, init) => {
      const headers = new Headers(
        getProxyRequestHeaders(
          { req },
          { host: true, filterHeaders: DOCUMENT_ONLY_HEADERS },
        ),
      );
      new Headers(init?.headers).forEach((value, name) => headers.set(name, value));
      const signal = init?.signal
        ? AbortSignal.any([req.signal, init.signal])
        : req.signal;
      return ssrFetch(resource, { ...init, headers, signal });
    },
  });

export default {
  async fetch(req) {
    const url = new URL(req.url);
    const requestPath = normalizeRequestPath(url.pathname);
    // Preserve the query string so Angular's router + injectQuery() and
    // server data loaders that read from req.url see the full path+query.
    const requestUrl = requestPath + url.search;

    const reqShim = {
      headers: Object.fromEntries(req.headers.entries()),
      url: requestUrl,
      originalUrl: requestUrl,
      connection: {},
    };
    // Carries the status and headers the app sets through RESPONSE.
    const resHeaders = new Headers();
    const resShim = {
      statusCode: 200,
      getHeader(name) {
        if (name.toLowerCase() !== 'set-cookie') {
          return resHeaders.get(name) ?? undefined;
        }
        const cookies = resHeaders.getSetCookie();
        return cookies.length ? cookies : undefined;
      },
      hasHeader: (name) => resHeaders.has(name),
      setHeader(name, value) {
        resHeaders.delete(name);
        for (const item of [value].flat()) {
          resHeaders.append(name, String(item));
        }
        return resShim;
      },
      removeHeader: (name) => resHeaders.delete(name),
    };

    try {
      const html = await renderer(requestUrl, TEMPLATE, {
        req: reqShim,
        res: resShim,
        // Pass the ofetch-wrapped fetch — INTERNAL_FETCH is consumed by the
        // router's request-context interceptor via \`serverFetch.raw(...)\`,
        // which is ofetch's response-shape API. Plain fetch lacks \`.raw\`
        // and throws TypeError during prerender/SSR.
        fetch: requestOFetch(req),
        signal: req.signal,
        waitUntil: req.waitUntil?.bind(req),
        renderErrorsAsHtml: true,
      });
      const headers = new Headers(resHeaders);
      if (!headers.has('content-type')) {
        headers.set('content-type', 'text/html; charset=utf-8');
      }
      const status = resShim.statusCode;
      if ([204, 205, 304].includes(status)) {
        if (typeof html !== 'string') {
          await html.cancel();
        }
        return new Response(null, { status, headers });
      }
      // So intermediaries don't cache or buffer partial HTML.
      if (typeof html !== 'string' && !html[Symbol.for('analog.bufferedStream')]) {
        headers.set('content-encoding', 'identity');
        headers.set('cache-control', 'no-store, no-transform');
      }
      return new Response(html, { status, headers });
    } catch (err) {
      console.error('[analog ssr]', err);
      const status = err?.statusCode ?? err?.status;
      return new Response(TEMPLATE, {
        status: status >= 400 && status <= 599 ? status : 500,
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'no-store',
        },
      });
    }
  },
};
`;
}

async function wirePrerender(
  nitro: Nitro,
  options: Options,
  context: NitroPluginContext,
  apiPrefix: string,
): Promise<void> {
  const prerender = options.prerender;
  if (!prerender && !options.i18n) return;

  const {
    routes: collected,
    sitemaps: routeSitemaps,
    routeSourceFiles,
  } = await collectRoutes(prerender?.routes, context, apiPrefix);

  const i18nPrerender = options.i18n
    ? {
        defaultLocale: options.i18n.defaultLocale,
        locales: options.i18n.locales,
      }
    : undefined;

  const expanded = i18nPrerender
    ? expandRoutesWithLocales(collected, i18nPrerender, apiPrefix)
    : collected;

  const nitroPrerender = (nitro.options.prerender ??= {}) as Record<
    string,
    any
  >;
  nitroPrerender.routes ??= [];
  nitroPrerender.routes.push(...expanded);
  if (prerender?.discover ?? false) {
    nitroPrerender.crawlLinks = true;
  }

  if (prerender?.postRenderingHooks?.length) {
    addPostRenderingHooks(nitro, prerender.postRenderingHooks);
  }

  if (Object.keys(routeSourceFiles).length > 0) {
    // Mirror the legacy `@analogjs/vite-plugin-nitro` behavior: after
    // prerender completes, write the route's source content alongside the
    // prerendered HTML at `<publicDir>/<route>.md`. Drives the
    // `outputSourceFile` option on both `PrerenderRouteConfig` (string path
    // to source markdown) and `PrerenderContentDir` (per-file callback).
    nitro.hooks.hook('prerender:done', async () => {
      const publicDir = resolve(nitro.options.output.publicDir);
      const { mkdirSync, writeFileSync } = await import('node:fs');
      const { dirname, join } = await import('node:path');
      for (const [route, content] of Object.entries(routeSourceFiles)) {
        const outputPath = join(publicDir, `${route}.md`);
        mkdirSync(dirname(outputPath), { recursive: true });
        writeFileSync(outputPath, content, 'utf8');
      }
    });
  }

  const sitemapConfig = prerender?.sitemap;
  if (sitemapConfig) {
    nitro.hooks.hook('prerender:done', async (result) => {
      const prerenderedRoutes = (result?.prerenderedRoutes ?? []).map(
        (r: PrerenderRoute) => r.route,
      );
      const publicDir = resolve(nitro.options.output.publicDir);
      await buildSitemap(
        {} as any,
        sitemapConfig,
        prerenderedRoutes,
        publicDir,
        routeSitemaps,
        {
          apiPrefix,
          i18n: i18nPrerender,
        },
      );
    });
  }
}

async function collectRoutes(
  routesInput: Options['prerender'] extends infer P
    ? P extends { routes?: infer R }
      ? R
      : never
    : never,
  context: NitroPluginContext,
  apiPrefix: string,
): Promise<{
  routes: string[];
  sitemaps: Record<string, RouteSitemap>;
  routeSourceFiles: Record<string, string>;
}> {
  const out: string[] = [];
  const sitemaps: Record<string, RouteSitemap> = {};
  const routeSourceFiles: Record<string, string> = {};

  if (!routesInput) return { routes: out, sitemaps, routeSourceFiles };

  const inputs = Array.isArray(routesInput)
    ? routesInput
    : typeof routesInput === 'function'
      ? await routesInput()
      : [];

  for (const entry of inputs) {
    if (!entry) continue;

    if (typeof entry === 'string') {
      out.push(entry);
      continue;
    }

    if ('contentDir' in entry) {
      const dir = entry as PrerenderContentDir;
      const files = getMatchingContentFilesWithFrontMatter(
        context.workspaceRoot,
        context.rootDir,
        dir.contentDir,
        !!dir.recursive,
      );
      for (const file of files) {
        const route = dir.transform(file);
        if (route === false) continue;
        out.push(route);
        if (dir.sitemap) {
          sitemaps[route] =
            typeof dir.sitemap === 'function'
              ? (
                  dir.sitemap as (
                    f: PrerenderContentFile,
                  ) => PrerenderSitemapConfig
                )(file)
              : dir.sitemap;
        }
        if (dir.outputSourceFile) {
          const sourceContent = dir.outputSourceFile(file);
          if (typeof sourceContent === 'string') {
            routeSourceFiles[route] = sourceContent;
          }
        }
      }
      continue;
    }

    if ('route' in entry) {
      const cfg = entry as PrerenderRouteConfig;
      out.push(cfg.route);
      if (cfg.sitemap) {
        sitemaps[cfg.route] = cfg.sitemap;
      }
      if (cfg.outputSourceFile) {
        const sourcePath = resolve(
          context.workspaceRoot,
          context.rootDir,
          cfg.outputSourceFile,
        );
        if (existsSync(sourcePath)) {
          routeSourceFiles[cfg.route] = readFileSync(sourcePath, 'utf8');
        }
      }
      if (cfg.staticData) {
        // Mirror the legacy plugin: when staticData is requested, also
        // prerender the page's data-fetching endpoint so the JSON payload
        // is available statically.
        const prefix = apiPrefix.startsWith('/') ? apiPrefix : `/${apiPrefix}`;
        const route = cfg.route.startsWith('/') ? cfg.route : `/${cfg.route}`;
        out.push(`${prefix}/_analog/pages${route}`);
      }
    }
  }

  return { routes: out, sitemaps, routeSourceFiles };
}
