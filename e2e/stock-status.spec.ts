import type { APIRequestContext, Page } from '@playwright/test';

import { expect, productsApiUrl, test } from './fixtures';

type Status = 'In stock' | 'Low stock' | 'Out of stock';

const apiStatus: Record<Status, string> = {
  'In stock': 'IN_STOCK',
  'Low stock': 'LOW_STOCK',
  'Out of stock': 'OUT_OF_STOCK',
};

type Product = { id: string; sku: string; name: string };

async function expectStatus(page: Page, request: APIRequestContext, product: Product, quantity: number, status: Status) {
  const response = await request.get(`${productsApiUrl}/${product.id}`);
  const { data } = (await response.json()) as { data: { quantity: number; stockStatus: string } };
  expect(data, 'API').toMatchObject({ quantity, stockStatus: apiStatus[status] });

  await page.goto(`/products/${product.id}`);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await expect(page.getByText(status, { exact: true }), 'details page').toBeVisible();

  await page.goto('/stock');
  await page.getByLabel('Search inventory').fill(product.sku);
  const row = page.getByRole('row').filter({ hasText: product.sku });
  await expect(row.getByRole('cell').nth(3), 'Stock page quantity').toHaveText(String(quantity));
  await expect(row.getByRole('cell').nth(7), 'Stock page status').toHaveText(status);
}

test.describe('stock status transitions', () => {
  test('moves between in stock, low stock and out of stock at the boundaries', async ({
    page,
    request,
    createProduct,
    adjustStock,
  }) => {
    const product = await createProduct({ quantity: 6, lowStockThreshold: 5 });
    await expectStatus(page, request, product, 6, 'In stock');

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -1 });
    await expectStatus(page, request, product, 5, 'Low stock');

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -5 });
    await expectStatus(page, request, product, 0, 'Out of stock');

    await adjustStock(product.id, { type: 'RECEIVING', quantityChange: 1 });
    await expectStatus(page, request, product, 1, 'Low stock');

    await adjustStock(product.id, { type: 'RECEIVING', quantityChange: 5 });
    await expectStatus(page, request, product, 6, 'In stock');
  });

  test('a threshold of 0 never shows low stock', async ({ page, request, createProduct, adjustStock }) => {
    const product = await createProduct({ quantity: 1, lowStockThreshold: 0 });
    await expectStatus(page, request, product, 1, 'In stock');

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -1 });
    await expectStatus(page, request, product, 0, 'Out of stock');
  });

  test('changing the threshold on the edit page changes the status', async ({ page, request, createProduct }) => {
    const product = await createProduct({ quantity: 5, lowStockThreshold: 2 });

    async function setThreshold(value: number) {
      await page.goto(`/products/${product.id}/edit`);
      await page.getByLabel(/^Low stock threshold/).fill(String(value));
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page).toHaveURL(new RegExp(`/products/${product.id}$`));
    }

    await setThreshold(5);
    await expect(page.getByText('Low stock', { exact: true })).toBeVisible();
    await expectStatus(page, request, product, 5, 'Low stock');

    await setThreshold(4);
    await expect(page.getByText('In stock', { exact: true })).toBeVisible();
    await expectStatus(page, request, product, 5, 'In stock');
  });

  test('the dashboard alerts follow the product', async ({ page, createProduct, adjustStock }) => {
    const product = await createProduct({ quantity: 6, lowStockThreshold: 5 });
    const alerts = page.getByRole('listitem').filter({ hasText: product.name });

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 2, name: 'Low stock alerts' })).toBeVisible({ timeout: 15_000 });
    await expect(alerts).toHaveCount(0);

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -3 });
    await page.reload();
    await expect(alerts).toContainText('3 left');

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -3 });
    await page.reload();
    await expect(alerts).toContainText('Out of stock');

    await adjustStock(product.id, { type: 'RECEIVING', quantityChange: 10 });
    await page.reload();
    await expect(page.getByRole('heading', { level: 2, name: 'Low stock alerts' })).toBeVisible();
    await expect(alerts).toHaveCount(0);
  });

  test('the API filters products by stock status', async ({ request, createProduct }) => {
    const prefix = `STATUS-${Date.now()}`;
    const inStock = await createProduct({ sku: `${prefix}-IN`, quantity: 9, lowStockThreshold: 3 });
    const low = await createProduct({ sku: `${prefix}-LOW`, quantity: 3, lowStockThreshold: 3 });
    const out = await createProduct({ sku: `${prefix}-OUT`, quantity: 0, lowStockThreshold: 3 });

    async function skusWithStatus(stockStatus: string) {
      const response = await request.get(productsApiUrl, { params: { search: prefix, stockStatus } });
      expect(response.status()).toBe(200);
      const { data } = (await response.json()) as { data: Product[] };
      return data.map((product) => product.sku).sort();
    }

    expect(await skusWithStatus('LOW_STOCK')).toEqual([low.sku]);
    expect(await skusWithStatus('OUT_OF_STOCK')).toEqual([out.sku]);

    const all = await request.get(productsApiUrl, { params: { search: prefix } });
    const { data } = (await all.json()) as { data: Product[] };
    expect(data.map((product) => product.sku).sort()).toEqual([inStock.sku, low.sku, out.sku].sort());
  });
});
