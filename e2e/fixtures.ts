import { test as base, expect, type Page } from '@playwright/test';

export const productsApiUrl = 'http://localhost:3000/api/products';
// The API rejects state-changing requests that don't come from the client origin.
export const headers = { Origin: 'http://localhost:5173' };

class ProductsPage {
  constructor(public readonly page: Page) { }

  goto() {
    return this.page.goto('/products');
  }

  async search(text: string) {
    await this.page.getByPlaceholder(/search by name/i).fill(text);
  }
}

type Product = { id: string; name: string; sku: string; quantity: number };

export type StockAdjustment = {
  type: 'RECEIVING' | 'SHIPMENT' | 'ADJUSTMENT';
  quantityChange: number;
  reason?: string;
  note?: string;
};

type Fixtures = {
  productsPage: ProductsPage;
  /** Deletes the product when the test ends, even if the test fails. */
  deleteAfterTest: (productId: string) => void;
  createProduct: (overrides?: Record<string, unknown>) => Promise<Product>;
  /** Records a stock movement through the API and returns the updated product. */
  adjustStock: (productId: string, adjustment: StockAdjustment) => Promise<Product>;
};

export const test = base.extend<Fixtures>({
  productsPage: async ({ page }, provide) => {
    await provide(new ProductsPage(page));
  },

  deleteAfterTest: async ({ request }, provide) => {
    const ids: string[] = [];

    await provide((id) => {
      ids.push(id);
    });

    for (const id of ids) {
      const response = await request.delete(`${productsApiUrl}/${id}`, { headers });
      // 404 means the test already deleted it.
      expect.soft([204, 404], `delete product ${id}`).toContain(response.status());
    }
  },

  createProduct: async ({ request, deleteAfterTest }, provide) => {
    await provide(async (overrides = {}) => {
      const stamp = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const response = await request.post(productsApiUrl, {
        headers,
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
      expect(response.status(), await response.text()).toBe(201);

      const { data: product } = (await response.json()) as { data: Product };
      deleteAfterTest(product.id);
      return product;
    });
  },

  adjustStock: async ({ request }, provide) => {
    await provide(async (productId, { reason = 'E2E stock adjustment', ...adjustment }) => {
      const response = await request.post(`${productsApiUrl}/${productId}/stock-adjustments`, {
        headers,
        data: { reason, ...adjustment },
      });
      expect(response.status(), await response.text()).toBe(200);

      const { data: product } = (await response.json()) as { data: Product };
      return product;
    });
  },
});

export { expect };
