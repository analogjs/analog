#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Architect } from '@angular-devkit/architect';
import { WorkspaceNodeModulesArchitectHost } from '@angular-devkit/architect/node';
import { type json, logging, schema } from '@angular-devkit/core';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));

type Step =
  | {
      label: string;
      command: string;
      args: string[];
    }
  | {
      label: string;
      architect: {
        project: string;
        target: string;
      };
    };

const steps: Step[] = [
  {
    label: 'vite-plugin-angular:build-self',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '--config',
      'packages/vite-plugin-angular/vite.config.lib.ts',
    ],
  },
  {
    label: 'vite-plugin-angular-tools:build',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/vite-plugin-angular-tools/vite.config.lib.ts',
    ],
  },
  {
    label: 'vite-plugin-angular:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'vite-plugin-angular'],
  },
  {
    label: 'vite-plugin-nitro:build',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/vite-plugin-nitro/vite.config.lib.ts',
    ],
  },
  {
    label: 'vite-plugin-nitro:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'vite-plugin-nitro'],
  },
  {
    label: 'vitest-angular:build-self',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '--config',
      'packages/vitest-angular/vite.config.lib.ts',
    ],
  },
  {
    label: 'vitest-angular-tools:build',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/vitest-angular-tools/vite.config.lib.ts',
    ],
  },
  {
    label: 'vitest-angular:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'vitest-angular'],
  },
  {
    label: 'storybook-angular:build',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/storybook-angular/vite.config.lib.ts',
    ],
  },
  {
    label: 'storybook-angular:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'storybook-angular'],
  },
  {
    label: 'astro-angular:build',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/astro-angular/vite.config.lib.ts',
    ],
  },
  {
    label: 'astro-angular:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'astro-angular'],
  },
  {
    label: 'create-analog:build',
    command: 'pnpm',
    args: [
      'exec',
      'cpy',
      '.',
      '!node_modules',
      '!project.json',
      '!__tests__',
      '!yarn.lock',
      '../../dist/packages/create-analog/',
      '--cwd',
      'packages/create-analog',
    ],
  },
  {
    label: 'create-analog:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'create-analog'],
  },
  {
    label: 'content:build-self',
    architect: {
      project: 'content',
      target: 'build-self',
    },
  },
  {
    label: 'content-plugin:build',
    command: 'pnpm',
    args: [
      'exec',
      'tsdown',
      '-c',
      'packages/content-plugin/tsdown.config.ts',
      '--config-loader',
      'unrun',
    ],
  },
  {
    label: 'content:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'content'],
  },
  {
    label: 'router:assert-deps',
    command: 'node',
    args: [
      'tools/scripts/assert-project-dependency.mts',
      'router',
      'build-self',
      'content:build',
    ],
  },
  {
    label: 'router:build-self',
    architect: {
      project: 'router',
      target: 'build-self',
    },
  },
  {
    label: 'router:build-migrations',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '--config',
      'packages/router/vite.config.migrations.ts',
    ],
  },
  {
    label: 'router:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'router'],
  },
  {
    label: 'platform:build-self',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/platform/vite.config.lib.ts',
    ],
  },
  {
    label: 'nx-plugin:build',
    command: 'pnpm',
    args: [
      'exec',
      'vite',
      'build',
      '-c',
      'packages/nx-plugin/vite.config.lib.ts',
    ],
  },
  {
    label: 'platform:verify',
    command: 'node',
    args: ['tools/scripts/verify-package-artifacts.mts', 'platform'],
  },
];

async function runArchitectTarget(
  projectName: string,
  targetName: string,
): Promise<void> {
  const projectRoot = `packages/${projectName}`;
  const projectJson = JSON.parse(
    readFileSync(resolve(root, projectRoot, 'project.json'), 'utf8'),
  ) as {
    sourceRoot?: string;
    prefix?: string;
    targets?: Record<
      string,
      { executor?: string; options?: Record<string, unknown> }
    >;
  };
  const target = projectJson.targets?.[targetName];
  if (!target?.executor) {
    throw new Error(
      `Missing executor for ${projectName}:${targetName} in ${projectRoot}/project.json`,
    );
  }

  const host = new WorkspaceNodeModulesArchitectHost(
    {
      getBuilderName: async () => target.executor!,
      getOptions: async () => (target.options ?? {}) as json.JsonObject,
      getMetadata: async () => ({
        root: projectRoot,
        sourceRoot: projectJson.sourceRoot ?? `${projectRoot}/src`,
        prefix: projectJson.prefix ?? '',
      }),
      hasTarget: async (_project, name) => name === targetName,
      getDefaultConfigurationName: async () => undefined,
    },
    root,
  );
  const registry = new schema.CoreSchemaRegistry();
  registry.addPostTransform(schema.transforms.addUndefinedDefaults);
  const architect = new Architect(host, registry);
  const logger = new logging.Logger(`build-release:${projectName}`);
  logger.subscribe((entry) => {
    const stream =
      entry.level === 'error' || entry.level === 'fatal'
        ? process.stderr
        : process.stdout;
    stream.write(`${entry.message}\n`);
  });

  const run = await architect.scheduleTarget(
    { project: projectName, target: targetName },
    undefined,
    { logger },
  );
  let output;
  try {
    output = await run.result;
  } finally {
    await run.stop();
  }
  if (!output.success) {
    throw new Error(output.error ?? `${projectName}:${targetName} failed`);
  }
}

async function runStep(step: Step): Promise<void> {
  process.stdout.write(`\n> ${step.label}\n`);
  if ('architect' in step) {
    await runArchitectTarget(step.architect.project, step.architect.target);
    return;
  }

  execFileSync(step.command, step.args, {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
    shell: process.platform === 'win32',
  });
}

// Wire git hooks. Previously the prepare script ran
// `git config core.hookspath .githooks || true && node tools/scripts/build-release.mts`,
// but cmd.exe doesn't have a `true` builtin, so the entire chain short-
// circuits on Windows before the build steps run. Move the git-config
// step into the script so a missing/failed git invocation can't block
// the rest of the prepare work.
try {
  execFileSync('git', ['config', 'core.hookspath', '.githooks'], {
    cwd: root,
    stdio: 'ignore',
    shell: process.platform === 'win32',
  });
} catch {
  // Not a git checkout, or git isn't available — skip silently.
}

for (const step of steps) {
  await runStep(step);
}
