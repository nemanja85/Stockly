// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  createProductSchema,
  createStockAdjustmentSchema,
  productListQuerySchema,
  updateProductSchema,
} from '../../src/features/products/validation.ts';
import { createUserSchema, requestEmailChangeSchema } from '../../src/features/users/validation.ts';

const product = { name: 'Keyboard', sku: 'KEY-1', category: 'Accessories', price: 49.9, quantity: 3, lowStockThreshold: 1 };

const issuesFor = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join('.'));

describe('createProductSchema', () => {
  it('accepts a valid product and trims text', () => {
    expect(createProductSchema.parse({ ...product, name: '  Keyboard  ' }).name).toBe('Keyboard');
  });

  it.each([
    ['an empty name', { name: '   ' }, 'name'],
    ['a lowercase SKU', { sku: 'key-1' }, 'sku'],
    ['a SKU with spaces', { sku: 'KEY 1' }, 'sku'],
    ['a negative price', { price: -1 }, 'price'],
    ['a fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['a negative threshold', { lowStockThreshold: -1 }, 'lowStockThreshold'],
    ['a price sent as text', { price: '10' }, 'price'],
  ])('rejects %s', (_case, override, path) => {
    expect(issuesFor(createProductSchema.safeParse({ ...product, ...override }))).toContain(path);
  });

  it('allows partial updates', () => {
    expect(updateProductSchema.parse({ price: 5 })).toEqual({ price: 5 });
  });
});

describe('productListQuerySchema', () => {
  it('applies defaults and turns query strings into numbers', () => {
    expect(productListQuerySchema.parse({ page: '2' })).toEqual({
      page: 2,
      pageSize: 10,
      sortBy: 'createdAt',
      sortDirection: 'desc',
    });
  });

  it.each([{ pageSize: '101' }, { page: '0' }, { sortBy: 'passwordHash' }, { stockStatus: 'IN_STOCK' }])(
    'rejects %j',
    (query) => {
      expect(productListQuerySchema.safeParse(query).success).toBe(false);
    },
  );
});

describe('createStockAdjustmentSchema', () => {
  it('rejects a zero change and drops an empty note', () => {
    expect(createStockAdjustmentSchema.safeParse({ type: 'ADJUSTMENT', quantityChange: 0, reason: 'x' }).success).toBe(false);
    expect(createStockAdjustmentSchema.parse({ type: 'ADJUSTMENT', quantityChange: 1, reason: 'x', note: '' }).note).toBeUndefined();
  });
});

describe('user schemas', () => {
  it('normalises emails', () => {
    expect(createUserSchema.parse({ name: 'Ana', email: ' Ana@Example.COM ', password: 'pass-word-1' }).email).toBe(
      'ana@example.com',
    );
    expect(requestEmailChangeSchema.parse({ newEmail: 'New@Example.com', currentPassword: 'x' }).newEmail).toBe(
      'new@example.com',
    );
  });

  it('measures the password limit in bytes, as bcrypt does', () => {
    expect(createUserSchema.safeParse({ name: 'Ana', email: 'a@example.com', password: 'ž'.repeat(37) }).success).toBe(false);
    expect(createUserSchema.safeParse({ name: 'Ana', email: 'a@example.com', password: 'ž'.repeat(36) }).success).toBe(true);
  });
});
