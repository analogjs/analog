import { execaCommandSync as commandSync } from 'execa';
import {
  mkdirpSync,
  readdirSync,
  readFileSync,
  readJsonSync,
  remove,
  writeFileSync,
} from 'fs-extra';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { realpathSync } from 'node:fs';
import { afterEach, beforeAll, expect, test } from 'vitest';
import { loadConfigFromFile } from 'vite';

const CLI_PATH = join(__dirname, '..');

const projectName = 'test-app';
const tmpDir = join(realpathSync(tmpdir()), 'create-analog-test');
const genPath = join(tmpDir, projectName);

const run = (args: string[], options = {}) => {
  return commandSync(`node ${CLI_PATH} ${args.join(' ')}`, options);
};

// Helper to create a non-empty directory
const createNonEmptyDir = () => {
  // Create the temporary directory
  mkdirpSync(genPath);

  // Create a package.json file
  const pkgJson = join(genPath, 'package.json');
  writeFileSync(pkgJson, '{ "foo": "bar" }');
};

const readGeneratedPackageJson = () =>
  JSON.parse(readFileSync(join(genPath, 'package.json'), 'utf-8'));

const readGeneratedViteConfig = () =>
  readFileSync(join(genPath, 'vite.config.ts'), 'utf-8');

const readGeneratedStyles = () =>
  readFileSync(join(genPath, 'src/styles.css'), 'utf-8');

const expectTailwindScaffold = () => {
  const pkg = readGeneratedPackageJson();
  const viteConfig = readGeneratedViteConfig();

  expect(pkg.devDependencies['tailwindcss']).toBe('^4.2.2');
  expect(pkg.devDependencies['postcss']).toBe('^8.5.6');
  expect(pkg.devDependencies['@tailwindcss/postcss']).toBe('^4.2.2');
  expect(pkg.devDependencies['@tailwindcss/vite']).toBe('^4.2.2');
  expect(pkg.dependencies['tailwindcss']).toBeUndefined();
  expect(pkg.dependencies['@tailwindcss/vite']).toBeUndefined();
  expect(pkg.dependencies['@tailwindcss/postcss']).toBeUndefined();
  expect(readGeneratedStyles()).toContain(`@import 'tailwindcss';`);
  expect(viteConfig).toContain(`import tailwindcss from '@tailwindcss/vite';`);
  expect(viteConfig).toMatch(
    /plugins:\s*\[[\s\S]*analog\(\),[\s\S]*tailwindcss\(\)/,
  );
  expect(readFileSync(join(genPath, 'postcss.config.mjs'), 'utf-8')).toContain(
    `'@tailwindcss/postcss': {}`,
  );
};

// Latest starter template
let templateFiles = readdirSync(join(CLI_PATH, 'template-latest'));
templateFiles.push('.git');
// _gitignore is renamed to .gitignore
templateFiles = templateFiles
  .map((filePath) => (filePath === '_gitignore' ? '.gitignore' : filePath))
  .sort((a, b) => a.localeCompare(b));
const tailwindTemplateFiles = [...templateFiles, 'postcss.config.mjs'].sort(
  (a, b) => a.localeCompare(b),
);
beforeAll(async () => {
  await remove(genPath);
  mkdirpSync(tmpDir);
});
afterEach(() => remove(genPath));

test('prompts for the project name if none supplied', () => {
  const { stdout, exitCode } = run([]);
  expect(stdout).toContain('Project name:');
});

test('prompts for the starter if none supplied when target dir is current directory', () => {
  mkdirpSync(genPath);
  const { stdout } = run(['.'], { cwd: genPath });
  expect(stdout).toContain('What would you like to start?:');
});

test('prompts for the starter if none supplied', () => {
  const { stdout } = run([projectName]);
  expect(stdout).toContain('What would you like to start?:');
});

test.skip('prompts for the framework on supplying an invalid template', () => {
  const { stdout } = run([projectName, '--template', 'unknown']);
  expect(stdout).toContain(
    `"unknown" isn't a valid template. Please choose from below:`,
  );
});

test('asks to overwrite non-empty target directory', () => {
  createNonEmptyDir();
  const { stdout } = run([projectName], { cwd: tmpDir });
  expect(stdout).toContain(`Target directory "${projectName}" is not empty.`);
});

test('asks to overwrite non-empty current directory', () => {
  createNonEmptyDir();
  const { stdout } = run(['.'], { cwd: genPath });
  expect(stdout).toContain(`Current directory is not empty.`);
});

test('successfully scaffolds a project based on angular starter template', () => {
  const { stdout } = run(
    [projectName, '--template', 'latest', '--skipTailwind', 'false'],
    { cwd: tmpDir },
  );
  const generatedFiles = readdirSync(genPath).sort((a, b) =>
    a.localeCompare(b),
  );

  // Assertions
  expect(stdout).toContain(`Scaffolding project in ${genPath}`);
  expect(tailwindTemplateFiles).toEqual(generatedFiles);
  expectTailwindScaffold();
});

test('scaffolds into an absolute target directory', () => {
  const { stdout } = run(
    [genPath, '--template', 'latest', '--skipTailwind', '--skip-git'],
    { cwd: CLI_PATH },
  );

  expect(stdout).toContain(`Scaffolding project in ${genPath}`);
  expect(readGeneratedPackageJson().name).toBe(projectName);
});

test('works with the -t alias', () => {
  const { stdout } = run(
    [projectName, '-t', 'latest', '--skipTailwind', 'false'],
    { cwd: tmpDir },
  );
  const generatedFiles = readdirSync(genPath).sort((a, b) =>
    a.localeCompare(b),
  );

  // Assertions
  expect(stdout).toContain(`Scaffolding project in ${genPath}`);
  expect(tailwindTemplateFiles).toEqual(generatedFiles);
  expectTailwindScaffold();
});

test(
  'loads the generated tailwind vite config',
  { timeout: 30_000 },
  async () => {
    // Scaffold inside the workspace so Vite can resolve node_modules
    const localGenPath = join(__dirname, projectName);
    await remove(localGenPath);

    try {
      run([projectName, '--template', 'latest', '--skipTailwind', 'false'], {
        cwd: __dirname,
      });

      const loaded = await loadConfigFromFile(
        {
          command: 'build',
          mode: 'production',
        },
        join(localGenPath, 'vite.config.ts'),
      );

      expect(loaded?.path).toBe(join(localGenPath, 'vite.config.ts'));
      expect(loaded?.config).toBeTruthy();
    } finally {
      await remove(localGenPath);
    }
  },
);

test('scaffolds Nitro without the server prompt by default', () => {
  const { stdout } = run(
    [projectName, '--template', 'latest', '--skipTailwind', 'true'],
    { cwd: tmpDir },
  );

  expect(stdout).not.toContain('Which server would you like to use?');
  expect(readGeneratedViteConfig()).toMatch(
    /import nitro from '@analogjs\/vite-plugin-nitro';[\s\S]*plugins:\s*\[\s*analog\(\),\s*angular\(\),\s*nitro\(\),\s*\]/,
  );
  expect(
    readFileSync(join(genPath, 'src/server/routes/api/v1/hello.ts'), 'utf-8'),
  ).toContain('defineEventHandler');
});

test(
  'scaffolds a NestJS server with --server nestjs',
  { timeout: 30_000 },
  async () => {
    // Scaffold inside the workspace so Vite can resolve node_modules
    const localGenPath = join(__dirname, projectName);
    await remove(localGenPath);

    try {
      run(
        [
          projectName,
          '--template',
          'latest',
          '--server',
          'nestjs',
          '--skipTailwind',
          'true',
        ],
        { cwd: __dirname },
      );

      const viteConfig = readFileSync(
        join(localGenPath, 'vite.config.ts'),
        'utf-8',
      );
      expect(viteConfig).toContain(
        "analog({ server: { entry: 'src/server/main.ts' } })",
      );
      expect(viteConfig).not.toContain('nitro');
      expect(viteConfig).not.toContain('__');

      const loaded = await loadConfigFromFile(
        { command: 'build', mode: 'production' },
        join(localGenPath, 'vite.config.ts'),
      );
      expect(loaded?.config).toBeTruthy();

      const serverFiles = readdirSync(join(localGenPath, 'src/server')).sort();
      expect(serverFiles).toEqual([
        'app.module.ts',
        'hello.controller.ts',
        'hello.service.ts',
        'main.ts',
      ]);

      const pkg = readJsonSync(join(localGenPath, 'package.json'));
      expect(Object.keys(pkg.dependencies)).toEqual(
        expect.arrayContaining([
          '@nestjs/common',
          '@nestjs/core',
          '@nestjs/platform-express',
          'h3',
          'reflect-metadata',
          'srvx',
        ]),
      );
      expect(
        pkg.devDependencies['@analogjs/vite-plugin-nitro'],
      ).toBeUndefined();
      expect(pkg.scripts.preview).toBe('node dist/server/main.js');

      const tsconfig = readJsonSync(join(localGenPath, 'tsconfig.json'));
      expect(tsconfig.compilerOptions).toMatchObject({
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
      });
    } finally {
      await remove(localGenPath);
    }
  },
);

test('rejects --server nestjs for templates other than latest', () => {
  expect(() =>
    run(
      [
        projectName,
        '--template',
        'blog',
        '--server',
        'nestjs',
        '--skipTailwind',
        'true',
      ],
      { cwd: tmpDir },
    ),
  ).toThrow('only available for the Full-stack Application');
});

test('rejects an unknown --server', () => {
  expect(() =>
    run([projectName, '--template', 'latest', '--server', 'hono'], {
      cwd: tmpDir,
    }),
  ).toThrow('Unknown server "hono"');
});

test('keeps the vite override by default', () => {
  run([projectName, '--template', 'latest', '--skipTailwind', 'false'], {
    cwd: tmpDir,
  });
  const pkg = readJsonSync(join(genPath, 'package.json'));
  expect(pkg.overrides).toEqual({ vite: '$vite' });
});

test('strips the vite override with --skipViteOverrides', () => {
  run(
    [
      projectName,
      '--template',
      'latest',
      '--skipTailwind',
      'false',
      '--skipViteOverrides',
    ],
    { cwd: tmpDir },
  );
  const pkg = readJsonSync(join(genPath, 'package.json'));
  expect(pkg.overrides).toBeUndefined();
});

test('publishes every template with current @analogjs versions', () => {
  const cliPkg = readJsonSync(join(CLI_PATH, 'package.json'));
  const templates = readdirSync(CLI_PATH).filter((entry) =>
    entry.startsWith('template-'),
  );

  for (const template of templates) {
    expect(cliPkg.files).toContain(template);

    const pkg = readJsonSync(join(CLI_PATH, template, 'package.json'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const [name, version] of Object.entries(deps)) {
      if (name.startsWith('@analogjs/')) {
        expect(version, `${template} ${name}`).toBe(`^${cliPkg.version}`);
      }
    }
  }
});

test('scaffolds a versioned Angular template', () => {
  const { stdout } = run(
    [projectName, '--template', 'angular-v21', '--skipTailwind', 'true'],
    { cwd: tmpDir },
  );

  expect(stdout).toContain(`Scaffolding project in ${genPath}`);
  expect(readGeneratedPackageJson().dependencies['@angular/core']).toBe(
    '^21.0.0',
  );
});

test('scaffolds the Angular v20 template with separate plugins', () => {
  run([projectName, '--template', 'angular-v20', '--skipTailwind', 'false'], {
    cwd: tmpDir,
  });

  expect(readGeneratedViteConfig()).toMatch(
    /plugins:\s*\[\s*analog\(\),\s*angular\(\),\s*nitro\(\),\s*tailwindcss\(\),\s*\]/,
  );
  expect(
    readGeneratedPackageJson().devDependencies['@analogjs/vite-plugin-nitro'],
  ).toBeDefined();
});

test('configures the blog highlighter at build time only', () => {
  run([projectName, '--template', 'blog', '--skipTailwind', 'true'], {
    cwd: tmpDir,
  });
  const appConfig = readFileSync(
    join(genPath, 'src/app/app.config.ts'),
    'utf-8',
  );

  expect(appConfig).toContain('provideContent(withMarkdownRenderer())');
  expect(appConfig).not.toContain('Highlighter');
  expect(readGeneratedViteConfig()).toContain("highlighter: 'prism'");
  expect(readGeneratedPackageJson().dependencies['prismjs']).toBeDefined();
});

test('templates wire up the agent context chain', () => {
  // CLAUDE.md -> @AGENTS.md -> node_modules/@analogjs/platform/AGENTS.md
  for (const template of ['latest', 'blog', 'minimal']) {
    const dir = join(CLI_PATH, `template-${template}`);
    expect(readFileSync(join(dir, 'CLAUDE.md'), 'utf-8')).toContain(
      '@AGENTS.md',
    );
    expect(readFileSync(join(dir, 'AGENTS.md'), 'utf-8')).toContain(
      'node_modules/@analogjs/platform/AGENTS.md',
    );
  }
});

test('platform AGENTS.md documents current Analog APIs', () => {
  const agents = readFileSync(
    join(CLI_PATH, '..', 'platform', 'AGENTS.md'),
    'utf-8',
  );
  for (const api of [
    'RouteMeta',
    'inject(ActivatedRoute)',
    'defineEventHandler',
    'injectLoad',
    'injectContent',
  ]) {
    expect(agents).toContain(api);
  }
  // deprecated APIs must not be reintroduced
  expect(agents).not.toContain('defineRouteMeta');
  expect(agents).not.toContain('injectActivatedRoute');
});
