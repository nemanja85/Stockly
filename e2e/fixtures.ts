import { test as base, expect, type Page } from '@playwright/test';

class ProductsPage {
  constructor(public readonly page: Page) { }

  goto() {
    return this.page.goto('/products');
  }

  async search(text: string) {
    await this.page.getByPlaceholder(/search by name/i).fill(text);
  }
}

type Fixtures = {
  productsPage: ProductsPage;
  createProduct: (overrides?: Record<string, unknown>) => Promise<{ id: string; name: string; sku: string }>;
};

export const test = base.extend<Fixtures>({
  productsPage: async ({ page }, use) => {
    const productsPage = new ProductsPage(page);
    await productsPage.goto();
    await use(productsPage);
  },

  createProduct: async ({ request }, use) => {
    const created: string[] = [];

    await use(async (overrides = {}) => {
      const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const response = await request.post('/api/products', {
        data: {
          name: `E2E product ${stamp}`,
          sku: `E2E-${stamp}`,
          category: 'Testing',
          price: 10,
          quantity: 5,
          lowStockThreshold: 2,
          ...overrides,
        },
      });
      expect(response.ok()).toBeTruthy();

      const product = await response.json();
      created.push(product.id);
      return product;
    });

    for (const id of created) {
      await request.delete(`/api/products/${id}`);
    }
  },
});

export { expect };
