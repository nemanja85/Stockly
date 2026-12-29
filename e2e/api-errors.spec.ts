import type { Page, Route } from '@playwright/test';

import { createAccount, deleteAccount, logIn } from './accounts';
import { expect, test } from './fixtures';

const productListRequest = /\/api\/products\?/;
const email = process.env.E2E_EMAIL!;
const password = process.env.E2E_PASSWORD!;

function serverError(status: number, code: string, message: string) {
  return (route: Route) => route.fulfill({ status, json: { error: { code, message } } });
}

async function logInOnForm(page: Page) {
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
}

test.describe('ended session', () => {
  test('a request that finds the session gone opens login and comes back', async ({ page, context }) => {
    await page.goto('/products');
    await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible();

    // The session ends while the page is open, e.g. it expired or a password change revoked it.
    await context.clearCookies();
    await page.getByRole('button', { name: 'Refresh' }).click();

    await expect(page).toHaveURL(
      (url) =>
        url.pathname === '/login' &&
        url.searchParams.get('redirect') === '/products' &&
        url.searchParams.get('reason') === 'session-expired',
    );
    await expect(page.getByRole('status').filter({ hasText: 'Your session has expired' })).toBeVisible();

    await logInOnForm(page);

    await expect(page).toHaveURL(/\/products$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible();
  });

  test('a wrong current password is not treated as an ended session', async ({ page }) => {
    await page.goto('/settings');
    const form = page.getByRole('region', { name: 'Change password' });

    // The account forms answer a 401 themselves; this must not log the user out.
    await page.route('**/api/users/me/password', serverError(401, 'UNAUTHORIZED', 'Current password is incorrect.'));
    await form.getByLabel('Current password').fill('Not-my-password-1');
    await form.getByLabel(/^New password/).fill('Changed-pass-456');
    await form.getByLabel('Confirm new password').fill('Changed-pass-456');
    await form.getByRole('button', { name: 'Change password' }).click();

    await expect(form.getByText('Current password is incorrect.')).toBeVisible();
    await expect(page).toHaveURL(/\/settings$/);
  });
});

test.describe('failed requests', () => {
  test('a lost connection shows a clear message, and Try again recovers', async ({ page }) => {
    await page.route(productListRequest, (route) => route.abort('internetdisconnected'));
    await page.goto('/products');

    const alert = page.getByRole('alert');
    await expect(alert.getByRole('heading', { name: "Couldn't load products" })).toBeVisible({ timeout: 15_000 });
    await expect(alert).toContainText("Can't reach the server. Check your connection and try again.");

    await page.unroute(productListRequest);
    await alert.getByRole('button', { name: 'Try again' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('a server error without a message gets a friendly one', async ({ page, createProduct }) => {
    const product = await createProduct();
    // A proxy in front of the API answers with an HTML page instead of JSON.
    await page.route(`**/api/products/${product.id}`, (route) =>
      route.fulfill({ status: 502, contentType: 'text/html', body: '<h1>Bad Gateway</h1>' }),
    );

    await page.goto(`/products/${product.id}`);

    await expect(page.getByRole('heading', { level: 1, name: 'Could not load product' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveText('Something went wrong on our side. Please try again.');

    await page.unroute(`**/api/products/${product.id}`);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  });

  test('a rate limit without a message gets a friendly one', async ({ page, createProduct }) => {
    const product = await createProduct({ quantity: 5 });
    await page.route(`**/api/products/${product.id}/stock-adjustments`, (route) => route.fulfill({ status: 429 }));

    await page.goto(`/products/${product.id}/edit`);
    await page.getByLabel(/^Quantity change/).fill('2');
    await page.getByLabel(/^Note/).fill('Counted again');
    await page.getByRole('button', { name: 'Update stock' }).click();

    await expect(page.getByText('Too many requests. Please wait a moment and try again.')).toBeVisible();
  });

  test("the server's own message is shown when it gives one", async ({ browser }) => {
    // A USER can't create products; the API's 403 message reaches the form.
    const account = await createAccount();
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });

    try {
      await logIn(context.request, account.email, account.password);
      const page = await context.newPage();

      await page.goto('/products/new');
      await page.getByLabel('Product name').fill('Not allowed');
      await page.getByLabel('SKU').fill(`E2E-DENIED-${Date.now()}`);
      await page.getByLabel('Category').fill('Testing');
      await page.getByLabel('Price').fill('1');
      await page.getByLabel('Quantity').fill('1');
      await page.getByLabel('Low stock threshold').fill('1');
      await page.getByRole('button', { name: 'Create product' }).click();

      await expect(page.getByRole('alert')).toHaveText('You do not have permission to perform this action.');
      await expect(page).toHaveURL(/\/products\/new$/);
    } finally {
      await context.close();
      await deleteAccount(account.id);
    }
  });
});

test.describe('errors no screen shows', () => {
  test('a failed logout says so and keeps you logged in', async ({ page }) => {
    await page.route('**/api/auth/logout', serverError(500, 'INTERNAL_SERVER_ERROR', 'An unexpected error occurred.'));
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible({ timeout: 15_000 });

    await page.getByRole('button', { name: 'Log out' }).click();

    const notifications = page.getByRole('region', { name: 'Notifications' });
    await expect(notifications.getByRole('alert')).toHaveText(/Couldn't log out\. An unexpected error occurred\./);
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();

    await notifications.getByRole('button', { name: 'Dismiss' }).click();
    await expect(notifications.getByRole('alert')).toHaveCount(0);
  });

  test('a page that breaks shows the error page instead of a blank screen', async ({ page, createProduct }) => {
    const product = await createProduct();
    // A response the page can't render (no price) makes it throw while rendering.
    await page.route(`**/api/products/${product.id}`, (route) =>
      route.fulfill({ json: { data: { id: product.id, name: product.name, sku: product.sku } } }),
    );

    await page.goto(`/products/${product.id}`);

    await expect(page.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to dashboard' })).toBeVisible();

    await page.unroute(`**/api/products/${product.id}`);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  });
});
