import { Browser, chromium, Page, type Request } from 'playwright';
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';

const baseURL = process.env['E2E_BASE_URL'] ?? 'http://127.0.0.1:43062';

let browser: Browser;
let page: Page;
let consoleErrors: string[];
let consoleMessages: string[];
let expectedErrors: string[];

beforeAll(async () => {
  const executablePath = process.env['PW_EXECUTABLE_PATH'];
  browser = await chromium.launch(
    executablePath ? { executablePath } : undefined,
  );
});

afterAll(async () => {
  await browser?.close();
});

async function open(
  path: string,
  onRequest?: (request: Request) => void,
): Promise<Page> {
  page = await browser.newPage();
  if (onRequest) page.on('request', onRequest);
  consoleErrors = [];
  consoleMessages = [];
  expectedErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(String(error)));
  page.on('console', (message) => {
    consoleMessages.push(message.text());
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  await page.goto(`${baseURL}${path}`, { waitUntil: 'networkidle' });
  return page;
}

afterEach(async () => {
  const unexpected = consoleErrors.filter(
    (error) => !expectedErrors.some((expected) => error.includes(expected)),
  );
  await page?.close();
  if (unexpected.length > 0) {
    throw new Error(`Unexpected console errors:\n${unexpected.join('\n')}`);
  }
});

async function hydrated(targetPage: Page): Promise<void> {
  await targetPage.waitForFunction(
    () => document.querySelectorAll('[ngh]').length === 0,
  );
}

describe('TanStack Start for Angular E2E', () => {
  test('SSR renders home route, loads customScript.js, and hydrates cleanly', async () => {
    const rawHtml = await fetch(`${baseURL}/`).then((res) => res.text());
    expect(rawHtml).toContain('Welcome Home!!!');
    expect(rawHtml.match(/<!doctype html>/gi)?.length).toBe(1);
    expect(rawHtml).toContain(
      '<title>TanStack Start for Angular | Type-Safe, Client-First, Full-Stack Angular Framework</title>',
    );

    await open('/');
    await hydrated(page);

    expect(await page.title()).toBe(
      'TanStack Start for Angular | Type-Safe, Client-First, Full-Stack Angular Framework',
    );
    expect(await page.locator('h3').first().innerText()).toBe(
      'Welcome Home!!!',
    );
    expect(consoleMessages).toContain('Hello from customScript.js!');
  });

  test('navigates posts via /_serverFn RPCs, syncs document head, and handles not-found', async () => {
    const serverFnRequests: string[] = [];
    await open('/', (req) => {
      if (req.url().includes('/_serverFn/')) {
        serverFnRequests.push(req.url());
      }
    });
    await hydrated(page);

    await page.getByRole('link', { name: 'Posts', exact: true }).click();
    await page.getByText('Select a post.').waitFor();

    expect(serverFnRequests.length).toBeGreaterThan(0);
    await expect
      .poll(() => page.title())
      .toBe('Posts | TanStack Start for Angular');
    expect(
      await page.locator('meta[name="description"]').getAttribute('content'),
    ).toBe('Browse posts loaded via Angular DI.');

    // Click the first real post link and verify detail view + dynamic head title
    await page.locator('ul a').first().click();
    await page.getByRole('link', { name: 'Deep View' }).waitFor();
    const postHeading = await page.locator('h4').first().innerText();
    expect(postHeading.length).toBeGreaterThan(0);
    await expect.poll(() => page.title()).toBe(`${postHeading} | Posts`);

    // Navigate to deep view and back to posts list
    await page.getByRole('link', { name: 'Deep View' }).click();
    await page.getByRole('link', { name: '← All Posts' }).waitFor();
    expect(page.url()).toMatch(/\/posts\/\d+\/deep$/);

    await page.getByRole('link', { name: '← All Posts' }).click();
    await page.getByText('Select a post.').waitFor();

    // Verify serverFn notFound() renders PostNotFoundComponent
    expectedErrors.push('404', 'Failed to load resource');
    await page.getByRole('link', { name: 'Non-existent Post' }).click();
    await page.getByText('Post not found').waitFor();
  });

  test('direct SSR load of /posts/1 renders post content and dynamic title', async () => {
    const rawHtml = await fetch(`${baseURL}/posts/1`).then((res) => res.text());
    expect(rawHtml).toContain('sunt aut facere');
    expect(rawHtml).toMatch(/<title>[^<]+ \| Posts<\/title>/);

    await open('/posts/1');
    await hydrated(page);
    expect(await page.locator('h4').first().innerText()).toContain(
      'sunt aut facere',
    );
    expect(await page.title()).toContain('| Posts');
  });

  test('loads users, displays user detail, and shows error boundary for missing user', async () => {
    await open('/users');
    await hydrated(page);

    await page.getByRole('link', { name: 'Leanne Graham' }).click();
    await page.getByText('Sincere@april.biz').waitFor();
    expect(
      await page
        .getByRole('link', { name: 'View as JSON' })
        .getAttribute('href'),
    ).toBe('/api/users/1');

    // Missing user triggers serverFn error -> UserErrorComponent
    expectedErrors.push(
      '500',
      'Failed to fetch user',
      'Failed to load resource',
    );
    await page.getByRole('link', { name: 'Non-existent User' }).click();
    await page.getByText('Something went wrong!').waitFor();
  });

  test('serves file-based TanStack Start server routes with middleware headers', async () => {
    const usersRes = await fetch(`${baseURL}/api/users`);
    expect(usersRes.status).toBe(200);
    expect(usersRes.headers.get('x-test-parent')).toBe('true');
    expect(usersRes.headers.get('x-test')).toBe('true');
    expect(usersRes.headers.get('x-users')).toBe('true');
    const users = (await usersRes.json()) as Array<{
      id: number;
      name: string;
      email: string;
    }>;
    expect(users.length).toBe(10);
    expect(users[0]?.name).toBe('Leanne Graham');

    const userRes = await fetch(`${baseURL}/api/users/1`);
    expect(userRes.status).toBe(200);
    expect(userRes.headers.get('x-test-parent')).toBe('true');
    expect(userRes.headers.get('x-test')).toBe('true');
    expect(userRes.headers.get('x-users')).toBe('true');
    expect(await userRes.json()).toEqual({
      id: 1,
      name: 'Leanne Graham',
      email: 'Sincere@april.biz',
    });

    const missingUserRes = await fetch(`${baseURL}/api/users/9999`);
    expect(missingUserRes.status).toBe(404);
    expect(await missingUserRes.json()).toEqual({ error: 'User not found' });

    const scriptRes = await fetch(`${baseURL}/customScript.js`);
    expect(scriptRes.status).toBe(200);
    expect(scriptRes.headers.get('content-type')).toContain(
      'application/javascript',
    );
    expect(await scriptRes.text()).toBe(
      'console.log("Hello from customScript.js!")',
    );
  });

  test('renders pathless nested layouts and switches between route-a and route-b', async () => {
    await open('/route-a');
    await hydrated(page);

    expect(await page.getByText("I'm a layout").isVisible()).toBe(true);
    expect(await page.getByText("I'm a nested layout").isVisible()).toBe(true);
    expect(await page.getByText("I'm A!").isVisible()).toBe(true);

    await page.getByRole('link', { name: 'Go to route B' }).click();
    await page.getByText("I'm B!").waitFor();
    expect(page.url()).toMatch(/\/route-b$/);
  });

  test('redirects /redirect to /posts', async () => {
    await open('/redirect');
    await hydrated(page);

    await page.getByText('Select a post.').waitFor();
    expect(page.url()).toMatch(/\/posts$/);
  });

  test('resolves deferred loader data and updates interactive Angular signals', async () => {
    await open('/deferred');
    await hydrated(page);

    await expect
      .poll(() => page.getByTestId('regular-person').innerText())
      .toContain('John Doe -');
    await expect
      .poll(() => page.getByTestId('deferred-person').innerText(), {
        timeout: 10000,
      })
      .toContain('Tanner Linsley -');
    await expect
      .poll(() => page.getByTestId('deferred-stuff').innerText(), {
        timeout: 10000,
      })
      .toBe('Hello deferred!');

    expect(await page.getByText('Count: 0').isVisible()).toBe(true);
    await page.getByRole('button', { name: 'Increment' }).click();
    await page.getByRole('button', { name: 'Increment' }).click();
    await page.getByText('Count: 2').waitFor();
  });

  test('renders not-found view with HTTP 404 for unknown routes', async () => {
    const res = await fetch(`${baseURL}/this-route-does-not-exist`);
    expect(res.status).toBe(404);

    await open('/this-route-does-not-exist');
    expectedErrors.push('404', 'Failed to load resource');
    await hydrated(page);

    expect(
      await page
        .getByText('The page you are looking for does not exist.')
        .isVisible(),
    ).toBe(true);
  });
});
