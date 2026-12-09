# AGENTS.md

This is the monorepo that contains all the code and infrastructure for AnalogJS.

## Overview

- **Monorepo** managed by [Nx](https://nx.dev) and [pnpm](https://pnpm.io/)
- Main framework: **AnalogJS** (meta-framework for Angular, powered by Vite)
- Contains multiple apps (Angular, Astro, blog, docs, etc.) and libraries (shared, card, top-bar, etc.)
- Key packages: `@analogjs/platform`, `@analogjs/vite-plugin-angular`, `@analogjs/vitest-angular`, `@analogjs/vite-plugin-nitro`, `@analogjs/router`, etc.
- Node engines: `^24.3.0` for this repo (see `.node-version`; published packages and templates support Node `>=22`), pnpm `^10.0.0`

## Key Files

- `tsconfig.base.json` - TypeScript path aliases for all packages
- `nx.json` - Nx workspace configuration
- `pnpm-workspace.yaml` - pnpm workspace definition
- `release.config.ts` - semantic-release configuration
- `.github/workflows/` - CI/CD workflows
- `.githooks/` - git hooks (commit-msg, pre-commit)
- `CONTRIBUTING.md` - full contribution guidelines

## Key Workflows

- **Install dependencies:** `pnpm i`
- **Build all projects:** `pnpm build` (uses Nx)
- **Build** `nx build <project>`
- **Serve main app:** `pnpm dev` or `pnpm start` (runs `nx serve`)
- **Test all projects:** `pnpm test` (runs Vitest via Nx)
- **Format workspace:** `nx format`
- **Lint:** `nx lint <project>`
- **Check formatting:** `nx format:check`
- **Storybook:** `nx storybook <project>`
- **Docs site:** `pnpm nx serve docs-analog` (Analog)
- **E2E:** `nx e2e <project>` (Cypress/Playwright)

## Testing a Specific Package

- `nx test <package-name>` (unit tests via Vitest)
- `nx build <package-name>` to verify build
- Build workspace packages first (`pnpm build` or `nx build <dep>`) if a spec loads a workspace app or package `dist/` (e.g., `lsp-type-checker.spec.ts`)
- For E2E: `pnpm e2e`
- Run `nx format:check` to verify formatting

## Project Structure & Conventions

- **Apps:** in `apps/` (e.g., `analog-app`, `astro-app`, `docs-analog`, `blog-app`, etc.)
- **Libraries:** in `packages/` (shared code, features, platform, plugins)
- **TypeScript path aliases:** defined in `tsconfig.base.json`
- **Vite config:** each app has its own `vite.config.ts` (see `apps/analog-app/vite.config.ts` for advanced AnalogJS/Vite usage)
- **Release:** Automated with semantic-release through CI, see `release.config.ts` and `tools/publish.sh`

## Packages

| Directory                            | npm Package                                          | Commit Scope          |
| ------------------------------------ | ---------------------------------------------------- | --------------------- |
| `packages/platform`                  | `@analogjs/platform`                                 | `platform`            |
| `packages/router`                    | `@analogjs/router`                                   | `router`              |
| `packages/content`                   | `@analogjs/content`                                  | `content`             |
| `packages/content-plugin`            | `@analogjs/content-plugin`                           | `content-plugin`      |
| `packages/vite-plugin-angular`       | `@analogjs/vite-plugin-angular`                      | `vite-plugin-angular` |
| `packages/vite-plugin-angular-tools` | internal builders/schematics (`vite-plugin-angular`) | `vite-plugin-angular` |
| `packages/vite-plugin-nitro`         | `@analogjs/vite-plugin-nitro`                        | `vite-plugin-nitro`   |
| `packages/vitest-angular`            | `@analogjs/vitest-angular`                           | `vitest-angular`      |
| `packages/vitest-angular-tools`      | internal builders/schematics (`vitest-angular`)      | `vitest-angular`      |
| `packages/nx-plugin`                 | `@analogjs/nx-plugin`                                | `nx-plugin`           |
| `packages/create-analog`             | `create-analog`                                      | `create-analog`       |
| `packages/storybook-angular`         | `@analogjs/storybook-angular`                        | `storybook-angular`   |
| `packages/astro-angular`             | `@analogjs/astro-angular`                            | `astro-angular`       |

## Agent Skills

Reusable agent workflows live in `.agents/skills/`:

- [`investigate-issue`](.agents/skills/investigate-issue/SKILL.md) - triage a GitHub issue: reproduce the reporter's repo or snippet in an isolated sandbox outside the monorepo, trace the root cause, and draft a reply for the maintainer to confirm before posting.
- [`fix-issue`](.agents/skills/fix-issue/SKILL.md) - end-to-end flow for resolving a GitHub issue: fetch and understand the issue, create a feature branch off `beta`, implement and verify the fix, then hand off to `open-pr`.
- [`open-pr`](.agents/skills/open-pr/SKILL.md) - commit the current work, push the feature branch, and open a GitHub PR against `beta` filled out from the PR template.
- [`handhold-pr`](.agents/skills/handhold-pr/SKILL.md) - watch a PR's CI, pull the real failure logs, separate genuine failures from Nx DTE flakes and pre-existing base breakage, resolve CodeRabbit's major findings, and iterate until the PR is green.
- [`ship-it`](.agents/skills/ship-it/SKILL.md) - take ready branch work (or a batch of branches/worktrees) end-to-end: pre-flight audit, local/app verification, `open-pr`, `handhold-pr`, squash-merge, and branch/worktree cleanup.
- [`graft-sync`](.agents/skills/graft-sync/SKILL.md) - keep local `.grafts/` patches to upstream packages synced and verified across upstream releases.
- [`review-pr`](.agents/skills/review-pr.md) / [`pr-description`](.agents/skills/pr-description.md) - functional PR review checklist and PR description generator.

## Contribution Policy

- Default base branch is `beta`. Keep each PR focused on one primary package and concern; use stacked PRs for cross-package work (with `vite-plugin-angular` reviewed independently) and do not mix breaking changes with build or chore changes.
- Use `CONTRIBUTING.md` as the source of truth for base branch, PR requirements, title and commit conventions, supported types/scopes, breaking change notes, and submission expectations.
- Use `.github/PULL_REQUEST_TEMPLATE.md` for PR body structure, including affected scope, test plan, and maintainer-facing merge-strategy recommendations.

## GitHub Markdown Formatting

When writing PR descriptions, PR comments, or issue references, always use the cross-repository `owner/repo#number` format (e.g., `analogjs/analog#2202`) so links render correctly regardless of context. For maximum clarity, use manual Markdown links with descriptive titles:

- **Preferred:** `[Split content routing into @analogjs/router/content analogjs/analog#2202](https://github.com/analogjs/analog/issues/2202)`
- **Acceptable:** `analogjs/analog#2202`
- **Avoid:** bare `#2202` — this only resolves within the same repository and is ambiguous in forks, external tools, and copied text

## Commit Review Workflow

- Before reviewing branch history, run `git fetch --all`.
- Treat `https://github.com/analogjs/analog.git` as the upstream source of truth and compare the current branch against the relevant `analogjs/*` remote branch.
- If the branch mixes multiple packages or concerns, recommend `git reset --soft <base-commit>` and re-commit the staged changes into smaller, policy-aligned groups.
- Prefer regrouping by affected package or primary package scope using the directory mapping above.
- Before changing GitHub metadata, ask whether the user wants the PR title and description updated. If no PR exists for the branch, ask whether they want one created.
- Treat `Squash merge` as the highly preferred maintainer recommendation.
- Recommend a non-squash merge only when the PR intentionally preserves important commit boundaries, and include a brief note about why those boundaries matter and why the PR should bypass focused changes per package.
- If history is rewritten, remind the user that they can run `git push --force`, but do not do it on their behalf unless they explicitly ask.

## Nx Usage

- **Nx is the orchestrator for builds, tests, linting, and generators.**
- Use `nx run-many --target <target> --all` for bulk operations.
- Project-specific config in `apps/*/project.json` and `libs/*/project.json`.
- Nx plugins and generators are in `packages/nx-plugin`.

## Caching

Nx task caching is **enabled by default** for all targets. Disable it selectively with `"cache": false` in a target's `project.json` only when the output location makes caching unreliable (e.g., outputs inside `node_modules/`). Prefer outputting to `dist/` so Nx can reliably cache and restore build artifacts.

When adding a new build target that writes into `node_modules/`, set `"cache": false` to avoid stale cache hits in CI, where the Nx cache persists across runs while `node_modules/` is rebuilt each run.

Projects with caching explicitly disabled (`"cache": false` on their build target):

- `tsrx-app` — writes TSRX declarations to `apps/tsrx-app/node_modules/.analog/tsrx-types`
- `my-package` — explicitly opted out of build caching

## Contribution Patterns & Best Practices

- **Issues & RFCs:** Always open an issue before a pull request for review by the maintainers, and open an RFC before architectural or new-surface features. Do not open a pull request for an issue created by the maintainer (`brandonroberts`) unless you are explicitly assigned to it.
- **Simplicity & minimal diff:** Keep changes minimal and targeted. Backward compatibility is critical for new features, allowing progressive adoption. Keep code concise with emphasis on readability; avoid clever solutions and abstractions. Treat simplicity as a completion requirement: choose the smallest design that preserves the required behavior, minimize mutable state, derive redundant values, make ownership explicit, separate distinct responsibilities with small private functions, aggregate or deduplicate data when it arrives where practical, and prefer clear names and named types over assertions and complex inferred types. Before reporting completion, review your own diff and simplify unnecessary state, intermediate collections, branching, and abstractions. Validate the simplified implementation.
- **Public API surface:** Keep exports minimal. Prefer existing Vite or Angular config (or a single generic escape hatch) over adding new Analog-specific flags. Do not export internal wiring or speculative types without a consumer, do not wrap or re-export third-party libraries, and prefer composable providers over duplicate registration APIs. Isolate optional, heavy, or non-browser features into secondary entrypoints declared in `package.json` `exports`.
- **Package & file boundaries:** Keep `packages/vite-plugin-angular` focused on Angular compiler and Vite integration; put generic framework primitives in `@analogjs/platform`, and keep integration-specific workarounds in their own package (`astro-angular`, `storybook-angular`, etc.). Keep main plugin files lean (TS compiler host augmentations in `host.ts`, reusable helpers in `utils/`).
- **Dependencies, peer deps & Vite 6–8 compatibility:** Maintain compatibility with Vite versions 6–8, with progressive fallbacks. Use `import * as vite from 'vite'` when referencing APIs missing in Vite 6. Stick to public Vite and bundler APIs — do not reach into internal Vite plugins, Rollup-only plugins, `esbuild` (Vite 8 uses Rolldown/Oxc and does not require `esbuild`), or optional peer internals like `@angular/build`. If coupling to an undocumented upstream internal is unavoidable, cite the upstream source or tracking issue in a comment. Mark feature-specific peer dependencies optional in `peerDependenciesMeta` with broad minimum version ranges, reuse shared versions from `pnpm-workspace.yaml` `catalog:` via `"catalog:"`, and remove unused dependencies or catalog entries.
- **Plugin performance, state & lifecycles:** When writing code, analyze all touched code paths up front, including Analog experimental Vite options, their disabled branches, and compatibility fallbacks. Do not treat experimental features as exempt from behavioral review, regression analysis, or targeted tests. Avoid hot-path regressions (per-file recompilation, O(N²) startup scans, repeated synchronous glob/file reads on dev edits, or overhead in production and disabled modes). Evict module-scoped caches on `unlink` and server/project close. Verify Vite plugin changes across `serve`, one-shot `vite build`, `vite build --watch` (retain `configResolved` state across rebuilds and keep transform-stage errors so Rollup tracks `watchFiles`), and multi-environment/SSR builds.
- **Completeness & configurable paths:** Always scan the existing codebase for examples and patterns for implementation. Honor user-configured options (`apiPrefix`, `appRoot`, `workspaceRoot`, `resolve.preserveSymlinks`) instead of hardcoding defaults or path substrings, and never leak absolute machine paths into generated code. When changing a convention, template, schema, or option, update all mirrored sites in one pass (e.g. all `packages/create-analog/template-*` variants, paired `vite-plugin-angular-tools`/`nx-plugin` schemas, duplicated helpers across `platform`/`vite-plugin-nitro`, `optimizeDeps.include`, and package `README.md` files alongside `apps/docs-analog`).
- **Windows & path handling:** Keep filesystem and path handling Windows-compatible. Check absolute paths with `isAbsolute()` rather than `startsWith('/')` (Windows paths look like `C:/...`), normalize separators with Vite's `normalizePath` before comparing or building import IDs, match Vite's symlink policy (`resolve.preserveSymlinks`), account for query suffixes (`?inline`, `?direct`, `?ngcomp`) when matching or caching module IDs, and do not assume `process.cwd()` is the workspace root — pass an explicit `cwd`/root to globs and path resolution.
- **Angular parity & idioms:** Match Angular's own compiler and runtime semantics rather than inventing divergent behavior. Prefer using existing Angular APIs, with wrappers where needed, and avoid custom code that replicates Angular framework functionality. Strongly prefer AST parsing instead of regex for complex file manipulation and traversal. Always use modern Angular syntax including dependency injection with `inject()`, control flow, signal APIs, and standalone components (avoid introducing new `NgModule`-centric APIs). Cross compatibility with Nx is strongly encouraged; prefer schematics and builders for Analog first-party solutions and preserve Angular schematic compatibility.
- **Testing & verification:**
  - Keep tests lightweight and targeted to critical functionality testing.
  - Every test must be able to fail when the code under test is wrong. Do not write tautological tests: asserting literals or test-constructed values against themselves, asserting only what a mock returns, re-implementing production logic in the test, or tests with no reachable assertions.
  - Do not write tests that mock a package only to assert the config or options forwarded to it, and do not extract one-off helpers solely to unit-test option pass-throughs. Test the behavior those options produce instead.
  - Do not patch Node internals in specs, and avoid heavy full-`vite build` or `VITEST`/`NODE_ENV`-stubbing specs inside unit test suites (prefer fast plugin-hook/unit tests; write temp fixtures to `os.tmpdir()`, never inside the workspace). Guard POSIX-only path tests on Windows (`it.skipIf(process.platform === 'win32')`) and use generic fixture paths.
  - Write migrations in TypeScript with accompanying unit specs.
  - For runtime, SSR, HMR, OOM, or build-output fixes, validate against a real app or reproduction rather than synthetic unit tests alone.
- **Documentation & style:** Add concise documentation with descriptive sections to the appropriate guides in `apps/docs-analog` and keep the corresponding package `README.md` in sync. Don't be overly verbose with comments. Use other projects as inspiration, but do not directly copy their APIs. See `CONTRIBUTING.md` for more contribution guidelines.

## Do NOT

- Add Angular SFC references to features or docs
- Reference or recommend `.agx` files — they are a removed experiment and no longer supported
- Create new abstractions for one-time operations
- Add verbose comments, docstrings, or type annotations to code you didn't change
- Add error handling or validation for scenarios that can't happen
- Design for hypothetical future requirements
- Inline code from npm packages, preserving OSS dependencies

## Common Pitfalls

- Always run `pnpm i` before building if `pnpm-lock.yaml` has changed
- Git hooks are in `.githooks/` (not `.husky/`), configured via `git config core.hookspath .githooks`
- The `prepare` script sets up git hooks — runs automatically after `pnpm i`

## CI Failure Debugging

When a PR has failing GitHub Actions checks, prefer the [`handhold-pr`](.agents/skills/handhold-pr/SKILL.md) workflow with the `gh` CLI:

1. **Inspect checks and logs** — read the actual failing job log rather than guessing from a check name:
   - `gh pr checks <number>` to see check statuses and run IDs
   - `gh api repos/analogjs/analog/actions/runs/<runId>/jobs -q '.jobs[] | "\(.id) \(.name) \(.conclusion)"'` to find failing job IDs
   - `gh run view --job <jobId> --log-failed` (or `--log` when Nx distributed task output is earlier in the job log)

2. **Reproduce locally** — run the failing target locally to get full error output:
   - Lint: `pnpm nx run-many -t lint`
   - Unit tests: `pnpm nx run-many -t test` or `pnpm nx run <project>:test` for a specific project
   - Build: `pnpm nx run-many -t build`
   - E2E: `pnpm nx run <project>:e2e`

3. **Fix and verify** — after fixing, re-run the specific failing targets locally before pushing.

## Integration Points

- **Vite**: All apps use Vite for build/dev, with custom plugins for Angular and Nitro
- **Nitro**: Used for SSR, SSG, and API routes (see `vite.config.ts` and `server.mjs`)
- **Analog**: Docs site in `apps/docs-analog`
- **Storybook**: For Angular components, see `@analogjs/storybook-angular`
- **CI/CD**: Release and publish via semantic-release and custom scripts

## Examples

- **Add a new Angular app:** `nx g @nx/angular:application <name>`
- **Run tests for a lib:** `nx test <lib-name>`
- **Build docs site:** `pnpm nx build docs-analog`
