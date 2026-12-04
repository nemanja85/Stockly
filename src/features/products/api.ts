import type { CreateProductInput, Product, UpdateProduct } from '../types';

const API_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export async function fetchProducts(): Promise<Product[]> {
  const response = await fetch(`${API_URL}/products`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to fetch products');
  }
  const paylod = await response.json() as { data: Product[]};

  return paylod.data
}

export async function fetchProduct(productId: string): Promise<Product> {
  const response = await fetch(
    `${API_URL}/products/${encodeURIComponent(productId)}`, {
      credentials: 'include',
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch product (${response.status})`);
  }

  const payload = (await response.json()) as { data: Product }

  return payload.data;
}

export async function createProduct(
  input: CreateProductInput,
): Promise<Product> {
  const response = await fetch(`${API_URL}/products`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error('Failed to create product');
  }

  return response.json();
}

export type UpdateProductStockInput = {
  productId: string;
  quantityChange: number;
  note: string;
};

export async function updateProductStock({
  productId,
  quantityChange,
  note,
}: UpdateProductStockInput): Promise<Product> {
  const response = await fetch(`${API_URL}/products/${encodeURIComponent(productId)}/stock`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantityChange, note }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    throw new Error(body?.message ?? 'Failed to update stock');
  }

  const body = await response.json();

  return body.data ?? body;
}


export async function updateProduct(id: string, input: UpdateProduct): Promise<Product> {
  const response = await fetch(`${API_URL}/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);

    throw new Error(body?.message ?? 'Failed to update product');
  }

  const body = await response.json();

  return body.data ?? body;
}
