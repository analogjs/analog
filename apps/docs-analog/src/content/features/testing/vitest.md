# Using Vitest with An Angular Project

[Vitest](https://vitest.dev) can be added to **_any_** existing Angular project with a few steps.

## Automated Setup Using a Schematic/Generator

Vitest can be installed and setup using a schematic/generator for Angular CLI or Nx workspaces.

First, install the `@analogjs/vitest-angular` package:

<Tabs groupId="package-manager">
  <TabItem value="npm">

```shell
npm install @analogjs/vitest-angular --save-dev
```

  </TabItem>

  <TabItem label="Yarn" value="yarn">

```shell
yarn add @analogjs/vitest-angular --dev
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm install -w @analogjs/vitest-angular --save-dev
```

  </TabItem>
</Tabs>

Next, run the schematic to set up the Vite config, test configuration files, and update the test configuration.

```shell
ng g @analogjs/vitest-angular:setup --project [your-project-name]
```

### Schematic Options

| Option        | Type    | Default | Description                                                 |
| ------------- | ------- | ------- | ----------------------------------------------------------- |
| `project`     | string  | -       | The name of the project to configure (required)             |
| `browserMode` | boolean | `false` | Configure Vitest to run tests in a browser using Playwright |

To enable browser mode during setup:

```shell
ng g @analogjs/vitest-angular:setup --project [your-project-name] --browserMode
```

This automatically installs Playwright dependencies and configures Vitest for browser testing. See [Setup for Running Tests in the Browser](#setup-for-running-tests-in-the-browser) for more details.

If using browser mode, run `npx playwright install` after the schematic to ensure playwright is installed and configured.

Next, go to [running tests](#running-tests)

## Manual Installation

To add Vitest manually, install the necessary packages:

If your app uses `analog({ vite: false })` with a replacement Angular compiler, keep using `@analogjs/vitest-angular` for test setup.

<Tabs groupId="package-manager">
  <TabItem value="npm">

```shell
npm install @analogjs/vite-plugin-angular @analogjs/vitest-angular jsdom --save-dev
```

  </TabItem>

  <TabItem label="Yarn" value="yarn">

```shell
yarn add @analogjs/vite-plugin-angular @analogjs/vitest-angular jsdom --dev
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm install -w @analogjs/vite-plugin-angular @analogjs/vitest-angular jsdom --save-dev
```

  </TabItem>
</Tabs>

## Setup for Running Tests for Node

To setup Vitest, create a `vite.config.ts` at the root of your project:

```ts
/// <reference types="vitest" />
export default defineConfig(({ mode }) => ({
  plugins: [angular()],
  test: {
    globals: true,
    setupFiles: ['src/test-setup.ts'],
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
  },
}));
```

Next, define a `src/test-setup.ts` file to setup the `TestBed`:

### Zoneless setup

As of Angular v21, `Zoneless` change detection is the default for new projects.

Use the following setup:

```ts
// src/test-setup.ts
import '@angular/compiler';

import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';

setupTestBed();
```

### Zone.js setup

If you are using `Zone.js` for change detection, import the `setup-zone` script before setting up the `TestBed`. This script patches the test environment for `Zone.js` helpers such as `fakeAsync`, and automatically includes support for setting up snapshot tests.

```ts
// src/test-setup.ts
import '@angular/compiler';
import '@analogjs/vitest-angular/setup-zone';

import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';

setupTestBed({
  zoneless: false,
});
```

The two side effect imports must come first. If your formatter sorts side effect imports below named imports, keep them in a separate import group with a blank line, or exclude `src/test-setup.ts` from import sorting.

:::warning

With `Zone.js`, use Vitest's global test functions, with `globals: true` set in the `vite.config.ts`, and `vitest/globals` added to the `types` array in the `tsconfig.spec.json`. Importing `describe`, `it`, `beforeEach`, and other functions from `vitest` directly bypasses the `Zone.js` patching, and `fakeAsync` fails with the error `Expected to be running in 'ProxyZone', but it was not found`.

Zoneless tests have no such restriction. When migrating to zoneless change detection, you can switch back to importing the functions from `vitest`.

:::

### Configuration Options

The `setupTestBed()` function accepts an optional configuration object with the following properties:

- `zoneless` (boolean): Whether to use zoneless change detection (default: `true`)
- `providers` (`Type<any>[]`): Additional providers to include in the test environment (default: `[]`)
- `teardown.destroyAfterEach` (boolean): Whether to destroy the test environment after each test. Set to `false` to keep the component rendered, allowing you to inspect its final state. (default: `true`)
- `errorOnUnknownElements` (boolean): Whether to throw when unknown elements are present in a component's template. Set to `false` (default) to log the error instead of throwing.
- `errorOnUnknownProperties` (boolean): Whether to throw when unknown properties are present in a component's template. Set to `false` (default) to log the error instead of throwing.

**Example with options:**

```ts
setupTestBed({
  zoneless: true,
  providers: [],
  teardown: { destroyAfterEach: false },
  errorOnUnknownElements: true,
  errorOnUnknownProperties: true,
});
```

Next, update the `test` target in the `angular.json` to use the `@analogjs/vitest-angular:test` builder:

```json
{
  "$schema": "./node_modules/@angular/cli/lib/config/schema.json",
  "version": 1,
  "newProjectRoot": "projects",
  "projects": {
    "your-project": {
      "projectType": "application",
      "architect": {
        "build": ...,
        "serve": ...,
        "extract-i18n": ...,
        "test": {
          "builder": "@analogjs/vitest-angular:test"
        }
      }
    }
  }
}
```

> You can also add a new target and name it `vitest` to run alongside your `test` target.

Lastly, add the `src/test-setup.ts` to `files` array in the `tsconfig.spec.json` in the root of your project, set the `target` to `es2022`, and update the `types`.

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "./out-tsc/spec",
    "target": "es2022",
    "types": ["vitest/globals", "node"]
  },
  "files": ["src/test-setup.ts"],
  "include": ["src/**/*.spec.ts", "src/**/*.d.ts"]
}
```

Next, go to [running tests](#running-tests)

## Setup for Running Tests in the Browser

If you prefer to run your tests in a browser, Vitest has experimental support for browser testing also.

First, follow the steps for [running tests in node](#setup-for-running-tests-for-node).

Then, install the necessary packages for running tests in the browser:

<Tabs groupId="package-manager-browser">
  <TabItem value="npm">

```shell
npm install @vitest/browser-playwright playwright --save-dev
```

  </TabItem>

  <TabItem label="Yarn" value="yarn">

```shell
yarn add @vitest/browser-playwright playwright --dev
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm install -w @vitest/browser-playwright playwright
```

  </TabItem>
</Tabs>

Update the `test` object in the `vite.config.ts`.

- Remove the `environment: 'jsdom'` property.
- Add a `browser` config for Vitest.

```ts
/// <reference types="vitest" />
export default defineConfig(({ mode }) => ({
  plugins: [angular()],
  test: {
    globals: true,
    setupFiles: ['src/test-setup.ts'],
    // environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    // Vitest browser config
    browser: {
      enabled: true,
      headless: false, // set to true in CI
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
}));
```

When running tests with headed browser mode, you may want to update your `src/test-setup.ts` to keep the component rendered:

```ts
setupTestBed({
  teardown: { destroyAfterEach: false }, // Enables visual test preview
});
```

This keeps the component rendered after tests complete, allowing you to visually inspect the final state in the browser preview.

## Reducing TypeScript Checking During Test Startup

The Angular plugin defaults to `disableTypeChecking: true`, which limits the diagnostics it reports. TypeScript can still perform semantic checking while emitting JavaScript. In large workspaces, especially those that import other libraries through TypeScript path mappings, this can add to test startup time.

For the default JIT test compilation, you can opt out of full TypeScript checking with [`noCheck`](https://www.typescriptlang.org/tsconfig/noCheck.html), available in TypeScript 5.6 and later. Create a separate `tsconfig.vitest.json` next to your existing `tsconfig.spec.json`:

```json
{
  "extends": "./tsconfig.spec.json",
  "compilerOptions": {
    "noCheck": true
  }
}
```

Point the Angular plugin in your test configuration to this file. Keep your existing Vitest settings and other plugins:

```ts
import { resolve } from 'node:path';
import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    angular({
      tsconfig: resolve(import.meta.dirname, 'tsconfig.vitest.json'),
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test-setup.ts'],
  },
});
```

Keep `noCheck` out of the original `tsconfig.spec.json` so editors and a separate type-check command continue to report type errors:

```shell
tsc --project tsconfig.spec.json --noEmit
```

`noCheck` still reports critical parse and emit errors. This is an opt-in setting for JIT tests; it does not change the plugin defaults or replace Angular template checking for AOT builds.

## Running Tests

To run unit tests, use the `test` command:

<Tabs groupId="package-manager-node">
  <TabItem value="npm">

```shell
npm run test
```

  </TabItem>

  <TabItem label="Yarn" value="yarn">

```shell
yarn test
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm test
```

  </TabItem>
</Tabs>

> The `npx vitest` command can also be used directly.

<strong>Hungry for more? Check out Younes Jaaidi's [video course](https://courses.marmicode.io/courses/pragmatic-angular-testing?ref=ec72c7) on Angular testing.</strong>

[![Angular Testing Course](/img/pragmatic-angular-testing-banner-2.jpg)](https://courses.marmicode.io/courses/pragmatic-angular-testing?ref=ec72c7)

## Test Coverage

When measuring coverage with `@vitest/coverage-v8` (for example, `vitest run --coverage`), its `coverage.include` option — or its own default, if you don't set one — can match source files that `tsconfig.spec.json` does not `include`. This is the same narrow source-file pattern (`include: ["src/**/*.spec.ts", "src/**/*.d.ts"]`) that the Angular CLI's own `ng generate` schematic uses, so it isn't specific to Analog projects.

A file outside that tsconfig's TypeScript program — a component with no `.spec.ts` file importing it, for example — is skipped by the Angular compiler with a warning:

```text
[@analogjs/vite-plugin-angular]: "src/app/unused.component.ts" contains Angular decorators but is not in the TypeScript program. Ensure it is included in your tsconfig.
```

Coverage then falls back to parsing that file's raw, uncompiled source, which can fail outright for a component using decorators (a constructor parameter decorated with `@Inject()`, for instance) instead of simply reporting it at 0% coverage.

To make sure coverage can see every file it measures, widen `include` in `tsconfig.spec.json` to also cover the source files `coverage.include` matches, not just spec files:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "./out-tsc/spec",
    "target": "es2022",
    "types": ["vitest/globals", "node"]
  },
  "files": ["src/test-setup.ts"],
  "include": ["src/**/*.ts"]
}
```

This brings every source file into the same Angular program used for your tests, so the existing compiler handles it correctly — including files no spec currently imports.

## Snapshot Testing

For snapshot testing you can use `toMatchSnapshot` from `expect` API.

The import of `setup-snapshots` and `setup-serializers` are complementary:

- Use `setup-snapshots` to serialize Angular fixtures and component refs so Vitest snapshots print component markup instead of Angular testing internals.
- Use `setup-serializers` to clean DOM snapshots by removing Angular runtime noise such as `_ngcontent-*`, `_nghost-*`, `ng-reflect-*`, generated ids and classes, and removes comments from DOM snapshots (e.g. `<!--container-->`).

Below is a small example of how to write a snapshot test:

```ts
// card.component.spec.ts
describe('CardComponent', () => {
  let fixture: ComponentFixture<CardComponent>;
  let component: CardComponent;

  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [CardComponent],
    }),
  );

  beforeEach(() => {
    fixture = TestBed.createComponent(CardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the app', () => {
    expect(fixture).toMatchSnapshot();
  });
});
```

After you run the test, a `card.component.spec.ts.snap` file is created in the`__snapshots__` folder with the below content:

```ts
// Vitest Snapshot v1, https://vitest.dev/guide/snapshot.html

exports[`CardComponent > should create the app 1`] = `
  <component-code>
`;
```

The snapshots generated should be reviewed and added to version control.

### Custom Snapshot Serializers

If you need to register the built-in serializers manually (for example, when `globals: false` is set in Vitest) or compose them with custom serializers, import the factories from `@analogjs/vitest-angular/snapshot-serializers`:

```ts
// src/test-setup.ts
import { expect } from 'vitest';
import {
  createAngularFixtureSnapshotSerializer,
  createHtmlCommentSnapshotSerializer,
  createNoNgAttributesSnapshotSerializer,
} from '@analogjs/vitest-angular/snapshot-serializers';

expect.addSnapshotSerializer(createAngularFixtureSnapshotSerializer());
expect.addSnapshotSerializer(createHtmlCommentSnapshotSerializer());
expect.addSnapshotSerializer(createNoNgAttributesSnapshotSerializer());
```

Because Vitest chains snapshot serializers via `printer(...)`, you can also register a custom serializer alongside `@analogjs/vitest-angular/setup-snapshots` and `@analogjs/vitest-angular/setup-serializers` to strip library-specific attributes (such as generated IDs from third-party UI libraries):

```ts
// src/test-setup.ts
import '@analogjs/vitest-angular/setup-snapshots';
import '@analogjs/vitest-angular/setup-serializers';
import { expect } from 'vitest';

const customIdPattern = /^ngb-nav-\d+-panel$/;

expect.addSnapshotSerializer({
  test(val) {
    return (
      typeof Element !== 'undefined' &&
      val instanceof Element &&
      ['id', 'aria-controls', 'aria-labelledby'].some((attr) =>
        customIdPattern.test(val.getAttribute(attr) ?? ''),
      )
    );
  },
  serialize(val, config, indentation, depth, refs, printer) {
    const clone = val.cloneNode(true) as Element;
    for (const attr of ['id', 'aria-controls', 'aria-labelledby']) {
      if (customIdPattern.test(clone.getAttribute(attr) ?? '')) {
        clone.removeAttribute(attr);
      }
    }
    return printer(clone, config, indentation, depth, refs);
  },
});
```

Calling `printer(clone, ...)` continues through the remaining serializers, so Analog's built-in serializers continue cleaning Angular attributes and comments automatically.

## Using TypeScript Config Path Aliases

If you are using `paths` in your `tsconfig.json`, support for those aliases can be added to the `vite.config.ts`.

### With Angular CLI

First, install the `vite-tsconfig-paths` package.

<Tabs groupId="package-manager">
  <TabItem value="npm">

```shell
npm install vite-tsconfig-paths --save-dev
```

  </TabItem>

  <TabItem label="Yarn" value="yarn">

```shell
yarn add vite-tsconfig-paths --dev
```

  </TabItem>

  <TabItem value="pnpm">

```shell
pnpm install -w vite-tsconfig-paths --save-dev
```

  </TabItem>
</Tabs>

Next, add the plugin to the `plugins` array in the `vite.config.ts` with the `root` set as the relative path to the root of the project.

```ts
/// <reference types="vitest" />
export default defineConfig(({ mode }) => ({
  plugins: [angular(), viteTsConfigPaths()],
}));
```

### With Nx

Nx workspaces use the same `vite-tsconfig-paths` plugin. The `nxViteTsPaths` plugin from `@nx/vite` is deprecated and is removed in Nx 24, so replace it with `viteTsConfigPaths()`.

```ts
/// <reference types="vitest" />
import viteTsConfigPaths from 'vite-tsconfig-paths';

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  plugins: [angular(), viteTsConfigPaths()],
}));
```

Use `import.meta.dirname` instead of `__dirname` for the project `root`, so the config also loads with Vite's native config loader. The `@analogjs/platform` generators emit `import.meta.dirname`, and Nx 23.2 ships the `update-23-2-0-use-import-meta-dirname` migration that rewrites existing configs.

Vitest 4 removed the `vitest.workspace` file. To run the tests of multiple projects from the workspace root, list them in the `test.projects` option of a root `vitest.config.ts`, which is also what Nx 23.2 generates:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: ['apps/**/vite.config.ts', 'libs/**/vite.config.ts'],
  },
});
```
