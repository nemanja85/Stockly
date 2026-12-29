import { expect, headers, productsApiUrl, test } from './fixtures';

const missingProductId = '00000000-0000-0000-0000-000000000000';
const notFoundMessage = 'We couldn’t find this page in Stockly.';

test.describe('not-found pages', () => {
  for (const path of ['/no-such-page', '/products/some-id/no-such-tab', '/settings/no-such-section']) {
    test(`shows the 404 page for ${path}`, async ({ page }) => {
      await page.goto(path);

      await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible();
      await expect(page.getByText(notFoundMessage)).toBeVisible();
      await expect(page).toHaveURL(path);
    });
  }

  test('links back to the dashboard and the products', async ({ page }) => {
    await page.goto('/no-such-page');
    await page.getByRole('link', { name: 'Back to dashboard' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    await page.goto('/no-such-page');
    await page.getByRole('link', { name: 'View products' }).click();
    await expect(page).toHaveURL(/\/products$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Products' })).toBeVisible();
  });

  test('Go back opens the dashboard when the 404 page was opened directly', async ({ page }) => {
    // The app has no earlier page of its own to return to after a full page load.
    await page.goto('/no-such-page');

    await page.getByRole('button', { name: 'Go back' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  });
});

test.describe('missing products', () => {
  test('the details page says the product could not be loaded', async ({ page }) => {
    await page.goto(`/products/${missingProductId}`);

    await expect(page.getByRole('heading', { level: 1, name: 'Could not load product' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveText('Product not found.');

    await page.getByRole('link', { name: 'Back to products' }).click();
    await expect(page).toHaveURL(/\/products$/);
  });

  test('the edit page says the product could not be loaded', async ({ page }) => {
    await page.goto(`/products/${missingProductId}/edit`);

    await expect(page.getByRole('heading', { level: 1, name: 'Could not load product' })).toBeVisible();
    await expect(page.getByRole('button', { name: /save/i })).toHaveCount(0);
  });

  test('a deleted product is gone from its page and the list', async ({ page, request, createProduct, productsPage }) => {
    const product = await createProduct();
    await page.goto(`/products/${product.id}`);
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();

    const deleted = await request.delete(`${productsApiUrl}/${product.id}`, { headers });
    expect(deleted.status()).toBe(204);

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Could not load product' })).toBeVisible();

    await productsPage.goto();
    await productsPage.search(product.sku);
    await expect(page.getByText('No products match your search.')).toBeVisible();
  });

  test('the API answers 404 for a missing product and an unknown endpoint', async ({ request }) => {
    const productNotFound = { error: { code: 'NOT_FOUND', message: 'Product not found.' } };
    const url = `${productsApiUrl}/${missingProductId}`;

    for (const response of [
      await request.get(url),
      await request.patch(url, { headers, data: { name: 'Renamed' } }),
      await request.delete(url, { headers }),
      await request.get(`${url}/stock-movements`),
      await request.post(`${url}/stock-adjustments`, {
        headers,
        data: { type: 'RECEIVING', quantityChange: 1, reason: 'E2E' },
      }),
    ]) {
      expect(response.status(), response.url()).toBe(404);
      expect(await response.json()).toEqual(productNotFound);
    }

    const unknown = await request.get('http://localhost:3000/api/no-such-endpoint');
    expect(unknown.status()).toBe(404);
    expect(await unknown.json()).toEqual({ error: { code: 'NOT_FOUND', message: 'API endpoint not found.' } });
  });
});
