import { api } from '../../lib/api-client';
import type { CreateProductInput, Product, UpdateProduct } from '../types';

type ListMeta = { page: number; pageSize: number; total: number; totalPages: number };

const MAX_PAGE_SIZE = 100;

function productPath(productId: string): string {
  return `/products/${encodeURIComponent(productId)}`;
}

/** Every product. The API pages its results, so this follows the pages to the end. */
export async function fetchProducts(): Promise<Product[]> {
  const products: Product[] = [];

  for (let page = 1; ; page += 1) {
    const result = await api.list<Product, ListMeta>('/products', { params: { page, pageSize: MAX_PAGE_SIZE } });
    products.push(...result.data);

    if (page >= result.meta.totalPages) {
      return products;
    }
  }
}

export function fetchProduct(productId: string): Promise<Product> {
  return api.get<Product>(productPath(productId));
}

export function createProduct(input: CreateProductInput): Promise<Product> {
  return api.post<Product>('/products', input);
}

export function updateProduct(id: string, input: UpdateProduct): Promise<Product> {
  return api.patch<Product>(productPath(id), input);
}

export type UpdateProductStockInput = {
  productId: string;
  quantityChange: number;
  /** Why the stock is changing. Stored as the movement's reason. */
  note: string;
};

/** Records a manual stock adjustment and returns the product with its new quantity. */
export function updateProductStock({ productId, quantityChange, note }: UpdateProductStockInput): Promise<Product> {
  return api.post<Product>(`${productPath(productId)}/stock-adjustments`, {
    type: 'ADJUSTMENT',
    quantityChange,
    reason: note,
  });
}
