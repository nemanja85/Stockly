import { expect, test, type Page } from '@playwright/test';

const email = process.env.E2E_EMAIL!;
const password = process.env.E2E_PASSWORD!;
const sessionUrl = 'http://localhost:3000/api/auth/session';

test.use({ storageState: { cookies: [], origins: [] } });

async function logIn(page: Page) {
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

async function sessionCookie(page: Page) {
  const cookies = await page.context().cookies();
  return cookies.find((cookie) => cookie.name.endsWith('stockly-session'));
}

const protectedPages = [
  { path: '/', heading: 'Dashboard' },
  { path: '/products', heading: 'Products' },
  { path: '/stock', heading: 'Stock & Inventory' },
  { path: '/settings', heading: 'Settings' },
];

test.describe('login', () => {
  for (const { path } of protectedPages) {
    test(`sends a logged-out visitor from ${path} to login`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('redirect') === path);
      await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
    });
  }

  test('logs in and returns to the page that was asked for', async ({ page }) => {
    await page.goto('/stock');
    await expect(page).toHaveURL(/\/login\?redirect=/);

    await logIn(page);

    await expect(page).toHaveURL(/\/stock$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Stock & Inventory' })).toBeVisible();

    const cookie = await sessionCookie(page);
    expect(cookie, 'session cookie').toBeDefined();
    expect(cookie?.httpOnly).toBe(true);
  });

  test('ignores a redirect to another site', async ({ page }) => {
    await page.goto('/login?redirect=//evil.example/steal');

    await logIn(page);

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  });

  test('shows the error for wrong credentials and stays on login', async ({ page }) => {
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({
        status: 401,
        json: { error: { code: 'UNAUTHORIZED', message: 'Invalid email or password.' } },
      }),
    );
    await page.goto('/login');

    await logIn(page);

    await expect(page.getByRole('alert')).toHaveText('Invalid email or password.');
    await expect(page).toHaveURL(/\/login$/);
    expect(await sessionCookie(page)).toBeUndefined();
  });
});

test.describe('protected navigation', () => {
  test('moves between pages and keeps the session on reload', async ({ page }) => {
    await page.goto('/login');
    await logIn(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    for (const { link, path, heading } of [
      { link: 'Products', path: '/products', heading: 'Products' },
      { link: 'Stock', path: '/stock', heading: 'Stock & Inventory' },
      { link: 'Dashboard', path: '/', heading: 'Dashboard' },
    ]) {
      await nav.getByRole('link', { name: link, exact: true }).click();
      await expect(page).toHaveURL((url) => url.pathname === path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(nav.getByRole('link', { name: link, exact: true })).toHaveAttribute('aria-current', 'page');
    }

    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('region', { name: 'Account' })).toContainText(email);

    // A full reload restores the session from the cookie.
    await page.reload();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  });
});

test.describe('logout', () => {
  test('logs out and locks the protected pages again', async ({ page }) => {
    await page.goto('/login');
    await logIn(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Products' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
    expect(await sessionCookie(page)).toBeUndefined();

    const session = await page.request.get(sessionUrl);
    expect(session.status()).toBe(401);

    // Going back to the dashboard leads to login instead.
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('redirect') === '/');

    await page.goto('/products');
    await expect(page).toHaveURL((url) => url.pathname === '/login' && url.searchParams.get('redirect') === '/products');
  });
});
