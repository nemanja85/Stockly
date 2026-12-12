import { expect, test } from './fixtures';

test.describe('product creation', () => {
  test('creates a product and opens its details', async ({ page, request }) => {
    const suffix = Date.now();
    const name = `E2E keyboard ${suffix}`;
    const sku = `E2E-${suffix}`;

    await page.goto('/products');
    await page.getByRole('link', { name: 'Add product' }).click();
    await expect(page).toHaveURL(/\/products\/new$/);

    await page.getByLabel('Name').fill(name);
    await page.getByLabel('SKU').fill(sku);
    await page.getByLabel('Category').fill('Accessories');
    await page.getByLabel('Price').fill('49.90');
    await page.getByLabel('Quantity').fill('12');
    await page.getByRole('button', { name: /create product|save/i }).click();

    await expect(page).toHaveURL(/\/products\/[\w-]+$/);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByText(sku)).toBeVisible();
    await expect(page.getByText('$49.90')).toBeVisible();

    const id = page.url().split('/').pop()!;
    await request.delete(`/api/products/${id}`);
  });

  test('shows validation errors for an empty form', async ({ page }) => {
    await page.goto('/products/new');
    await page.getByRole('button', { name: /create product|save/i }).click();

    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(page).toHaveURL(/\/products\/new$/);
  });

  test('rejects a duplicate SKU', async ({ page, createProduct }) => {
    const existing = await createProduct();

    await page.goto('/products/new');
    await page.getByLabel('Name').fill('Duplicate SKU product');
    await page.getByLabel('SKU').fill(existing.sku);
    await page.getByLabel('Category').fill('Testing');
    await page.getByLabel('Price').fill('10');
    await page.getByLabel('Quantity').fill('1');
    await page.getByRole('button', { name: /create product|save/i }).click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/products\/new$/);
  });
});
