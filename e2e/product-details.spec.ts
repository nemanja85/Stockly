import { expect, test } from './fixtures';

test.describe('product details', () => {
  test('opens details from the products list', async ({ page, createProduct, productsPage }) => {
    const product = await createProduct({ name: 'Wireless keyboard E2E' });

    await productsPage.search('Wireless keyboard E2E');
    await page.getByRole('link', { name: `View ${product.name}` }).click();

    await expect(page).toHaveURL(new RegExp(`/products/${product.id}$`));
    await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  });

  test('flags low stock on the details page', async ({ page, createProduct }) => {
    const product = await createProduct({ quantity: 1, lowStockThreshold: 5 });

    await page.goto(`/products/${product.id}`);

    await expect(page.getByText(/low stock/i)).toBeVisible();
  });

  test('shows an error for a product that does not exist', async ({ page }) => {
    await page.goto('/products/00000000-0000-0000-0000-000000000000');

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});
