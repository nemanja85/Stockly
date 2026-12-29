import { expect, test } from './fixtures';

test.describe('product creation', () => {
  test('creates a product and opens its details', async ({ page, productsPage, deleteAfterTest }) => {
    const suffix = Date.now();
    const name = `E2E keyboard ${suffix}`;
    const sku = `E2E-${suffix}`;

    await productsPage.goto();
    await page.getByRole('link', { name: 'Add product' }).click();
    await expect(page).toHaveURL(/\/products\/new$/);

    await page.getByLabel('Product name').fill(name);
    await page.getByLabel('SKU').fill(sku);
    await page.getByLabel('Category').fill('Accessories');
    await page.getByLabel('Price').fill('49.90');
    await page.getByLabel('Quantity').fill('12');
    await page.getByLabel('Low stock threshold').fill('3');

    const created = page.waitForResponse(
      (response) => response.request().method() === 'POST' && response.url().endsWith('/api/products'),
    );
    await page.getByRole('button', { name: 'Create product' }).click();
    const response = await created;
    expect(response.status()).toBe(201);
    const { data: product } = (await response.json()) as { data: { id: string } };
    deleteAfterTest(product.id);

    await expect(page).toHaveURL(/\/products$/);
    await productsPage.search(name);
    await page.getByRole('link', { name: `View ${name}` }).click();

    await expect(page).toHaveURL(new RegExp(`/products/${product.id}$`));
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByText(sku)).toBeVisible();
    await expect(page.getByText('$49.90')).toBeVisible();
  });

  test('blocks submission of an empty form', async ({ page }) => {
    await page.goto('/products/new');
    await page.getByRole('button', { name: 'Create product' }).click();
    await expect(page.getByLabel('Product name')).toBeFocused();
    await expect(page.locator('input:invalid')).toHaveCount(5);
    await expect(page).toHaveURL(/\/products\/new$/);
  });

  test('rejects a duplicate SKU', async ({ page, createProduct }) => {
    const existing = await createProduct();

    await page.goto('/products/new');
    await page.getByLabel('Product name').fill('Duplicate SKU product');
    await page.getByLabel('SKU').fill(existing.sku);
    await page.getByLabel('Category').fill('Testing');
    await page.getByLabel('Price').fill('10');
    await page.getByLabel('Quantity').fill('1');
    await page.getByLabel('Low stock threshold').fill('1');
    await page.getByRole('button', { name: 'Create product' }).click();

    await expect(page.getByRole('alert')).toHaveText('A product with this SKU already exists.');
    await expect(page).toHaveURL(/\/products\/new$/);
  });
});
