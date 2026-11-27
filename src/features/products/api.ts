import type { CreateProductInput, Product } from '../types';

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

export async function updateProductStock(input: {
  productId: string;
  quantity: number;
  note: string;
}): Promise<Product> {
  const response = await fetch(
    `${API_URL}/products/${encodeURIComponent(input.productId)}/stock`,
    {
      method: 'PATCH',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        quantityChange: input.quantity,
        note: input.note,
      }),
    },
  );

  if (!response.ok) {
    throw new Error('Failed to update stock');
  }

  return response.json();
}
