import type { Page } from '@playwright/test';

import { expect, headers, productsApiUrl, test } from './fixtures';

type StockMovement = {
  type: string;
  reason: string;
  quantityChange: number;
  quantityBefore: number;
  quantityAfter: number;
};

/** The value next to a label in the product details list, e.g. "Quantity". */
function detail(page: Page, label: string) {
  return page
    .locator('dl > div')
    .filter({ has: page.getByRole('term').getByText(label, { exact: true }) })
    .getByRole('definition');
}

/** The product's row on the Stock page, found by searching for its SKU. */
async function stockRow(page: Page, sku: string) {
  await page.getByLabel('Search inventory').fill(sku);
  const row = page.getByRole('row').filter({ hasText: sku });
  await expect(row).toHaveCount(1);

  // Columns: Product, SKU, Category, Quantity, Threshold, Unit price, Stock value, Status.
  const cells = row.getByRole('cell');
  return { row, quantity: cells.nth(3), stockValue: cells.nth(6), status: cells.nth(7) };
}

test.describe('inventory after stock adjustments', () => {
  test('product details follow each movement', async ({ page, request, createProduct, adjustStock }) => {
    const product = await createProduct({ quantity: 10, lowStockThreshold: 5 });

    await page.goto(`/products/${product.id}`);
    await expect(detail(page, 'Quantity')).toHaveText('10');
    await expect(page.getByText('In stock', { exact: true })).toBeVisible();

    const received = await adjustStock(product.id, { type: 'RECEIVING', quantityChange: 5 });
    expect(received.quantity).toBe(15);
    await page.reload();
    await expect(detail(page, 'Quantity')).toHaveText('15');
    await expect(page.getByText('In stock', { exact: true })).toBeVisible();

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -12 });
    await page.reload();
    await expect(detail(page, 'Quantity')).toHaveText('3');
    await expect(page.getByText('Low stock', { exact: true })).toBeVisible();

    await adjustStock(product.id, { type: 'ADJUSTMENT', quantityChange: -3, note: 'Damaged in storage' });
    await page.reload();
    await expect(detail(page, 'Quantity')).toHaveText('0');
    await expect(page.getByText('Out of stock', { exact: true })).toBeVisible();

    // Every movement is in the history, newest first, each starting where the last ended.
    // Creating the product recorded its starting quantity as the first movement.
    const response = await request.get(`${productsApiUrl}/${product.id}/stock-movements`);
    expect(response.status()).toBe(200);
    const { data: movements } = (await response.json()) as { data: StockMovement[] };
    expect(movements).toEqual([
      expect.objectContaining({ type: 'ADJUSTMENT', quantityChange: -3, quantityBefore: 3, quantityAfter: 0 }),
      expect.objectContaining({ type: 'SHIPMENT', quantityChange: -12, quantityBefore: 15, quantityAfter: 3 }),
      expect.objectContaining({ type: 'RECEIVING', quantityChange: 5, quantityBefore: 10, quantityAfter: 15 }),
      expect.objectContaining({ type: 'RECEIVING', reason: 'Initial stock', quantityBefore: 0, quantityAfter: 10 }),
    ]);
  });

  test('the Stock page shows a movement after Refresh', async ({ page, createProduct, adjustStock }) => {
    const product = await createProduct({ quantity: 10, lowStockThreshold: 5, price: 12.5 });

    await page.goto('/stock');
    const { row, quantity, stockValue, status } = await stockRow(page, product.sku);
    await expect(quantity).toHaveText('10');
    await expect(stockValue).toHaveText('$125.00');
    await expect(status).toHaveText('In stock');

    await adjustStock(product.id, { type: 'SHIPMENT', quantityChange: -8 });
    await page.getByRole('button', { name: 'Refresh' }).click();

    await expect(quantity).toHaveText('2');
    await expect(stockValue).toHaveText('$25.00');
    await expect(status).toHaveText('Low stock');

    // The status filter uses the new quantity too.
    await page.getByLabel('Status', { exact: true }).selectOption('low-stock');
    await expect(row).toBeVisible();
    await page.getByLabel('Status', { exact: true }).selectOption('in-stock');
    await expect(row).toHaveCount(0);
  });

  test('the stock form on the edit page records an adjustment', async ({ page, request, createProduct }) => {
    const product = await createProduct({ quantity: 5, lowStockThreshold: 2 });

    await page.goto(`/products/${product.id}/edit`);
    await page.getByLabel(/^Quantity change/).fill('-2');
    await page.getByLabel(/^Note/).fill('Damaged in transit');
    await page.getByRole('button', { name: 'Update stock' }).click();

    await expect(page.getByText('Stock updated. New quantity: 3.')).toBeVisible();

    const history = await request.get(`${productsApiUrl}/${product.id}/stock-movements`);
    const { data: movements } = (await history.json()) as { data: StockMovement[] };
    expect(movements[0]).toMatchObject({
      type: 'ADJUSTMENT',
      reason: 'Damaged in transit',
      quantityChange: -2,
      quantityBefore: 5,
      quantityAfter: 3,
    });

    // The API's validation message reaches the form.
    await page.getByLabel(/^Quantity change/).fill('1');
    await page.getByLabel(/^Note/).fill('x'.repeat(121));
    await page.getByRole('button', { name: 'Update stock' }).click();
    await expect(page.getByText('Request body validation failed.')).toBeVisible();
  });

  test('a rejected adjustment leaves the inventory unchanged', async ({ page, request, createProduct }) => {
    const product = await createProduct({ quantity: 5, lowStockThreshold: 2 });

    const response = await request.post(`${productsApiUrl}/${product.id}/stock-adjustments`, {
      headers,
      data: { type: 'SHIPMENT', quantityChange: -6, reason: 'Order larger than stock' },
    });
    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Stock adjustment would result in a negative quantity.',
        details: { quantityBefore: 5, quantityChange: -6, quantityAfter: -1 },
      },
    });

    await page.goto(`/products/${product.id}`);
    await expect(detail(page, 'Quantity')).toHaveText('5');
    await expect(page.getByText('In stock', { exact: true })).toBeVisible();

    // Only the starting quantity from creating the product is in the history.
    const history = await request.get(`${productsApiUrl}/${product.id}/stock-movements`);
    expect(((await history.json()) as { data: StockMovement[] }).data).toEqual([
      expect.objectContaining({ reason: 'Initial stock', quantityAfter: 5 }),
    ]);
  });
});
