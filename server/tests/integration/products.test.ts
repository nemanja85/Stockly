import { beforeEach, describe, expect, it } from 'vitest';

import { api, createProduct, createUser, prisma, sessionFor } from './helpers.ts';

let admin: string;
let staff: string;

beforeEach(async () => {
  admin = sessionFor(await createUser({ role: 'ADMIN' }));
  staff = sessionFor(await createUser({ role: 'USER' }));
});

const newProduct = {
  name: 'Wireless keyboard',
  sku: 'KEY-001',
  category: 'Accessories',
  price: 49.9,
  quantity: 12,
  lowStockThreshold: 3,
};

describe('product access', () => {
  it('requires a session', async () => {
    expect((await api('GET', '/api/products')).status).toBe(401);
  });

  it('lets staff read but not change products', async () => {
    const product = await createProduct();

    expect((await api('GET', '/api/products', { cookie: staff })).status).toBe(200);
    expect((await api('POST', '/api/products', { cookie: staff, body: newProduct })).status).toBe(403);
    expect((await api('PATCH', `/api/products/${product.id}`, { cookie: staff, body: { price: 1 } })).status).toBe(403);
    expect((await api('DELETE', `/api/products/${product.id}`, { cookie: staff })).status).toBe(403);
  });
});

describe('creating and updating products', () => {
  it('creates a product and records its initial stock', async () => {
    const response = await api('POST', '/api/products', { cookie: admin, body: newProduct });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ ...newProduct, stockStatus: 'IN_STOCK' });

    const movements = await prisma.stockMovement.findMany({ where: { productId: response.body.data.id } });
    expect(movements).toEqual([
      expect.objectContaining({ type: 'RECEIVING', quantityChange: 12, quantityBefore: 0, quantityAfter: 12 }),
    ]);
  });

  it('records no movement for a product created without stock', async () => {
    const response = await api('POST', '/api/products', { cookie: admin, body: { ...newProduct, quantity: 0 } });

    expect(response.body.data.stockStatus).toBe('OUT_OF_STOCK');
    expect(await prisma.stockMovement.count()).toBe(0);
  });

  it('keeps the price exact to the cent', async () => {
    const response = await api('POST', '/api/products', { cookie: admin, body: { ...newProduct, price: 0.1 + 0.2 } });

    expect(response.body.data.price).toBe(0.3);
  });

  it('returns 409 for a duplicate SKU', async () => {
    await createProduct({ sku: 'KEY-001' });

    const response = await api('POST', '/api/products', { cookie: admin, body: newProduct });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('returns 409 when an update reuses another SKU', async () => {
    await createProduct({ sku: 'TAKEN-1' });
    const product = await createProduct();

    const response = await api('PATCH', `/api/products/${product.id}`, { cookie: admin, body: { sku: 'TAKEN-1' } });

    expect(response.status).toBe(409);
  });

  it('updates only the fields sent', async () => {
    const product = await createProduct({ name: 'Old name', price: 10 });

    const response = await api('PATCH', `/api/products/${product.id}`, { cookie: admin, body: { price: 12.5 } });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ name: 'Old name', price: 12.5 });
  });

  it('returns 400 with field details for invalid input', async () => {
    const response = await api('POST', '/api/products', {
      cookie: admin,
      body: { ...newProduct, sku: 'lower case', price: -1 },
    });

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((detail: { path: string }) => detail.path).sort()).toEqual(['price', 'sku']);
  });

  it.each([
    ['GET', undefined],
    ['PATCH', { price: 1 }],
    ['DELETE', undefined],
  ])('returns 404 for %s on a missing product', async (method, body) => {
    expect((await api(method, '/api/products/missing-id', { cookie: admin, body })).status).toBe(404);
  });

  it('deletes a product together with its stock history', async () => {
    const created = await api('POST', '/api/products', { cookie: admin, body: newProduct });

    const response = await api('DELETE', `/api/products/${created.body.data.id}`, { cookie: admin });

    expect(response.status).toBe(204);
    expect(await prisma.product.count()).toBe(0);
    expect(await prisma.stockMovement.count()).toBe(0);
  });
});

describe('listing products', () => {
  beforeEach(async () => {
    const base = Date.parse('2026-01-01T00:00:00Z');
    const rows = [
      { name: 'Apple keyboard', sku: 'APL-1', category: 'Accessories', price: 99, quantity: 20, lowStockThreshold: 5 },
      { name: 'Banana stand', sku: 'BAN-1', category: 'Kitchen', price: 15, quantity: 4, lowStockThreshold: 5 },
      { name: 'Cherry mouse', sku: 'CHE-1', category: 'Accessories', price: 25, quantity: 0, lowStockThreshold: 5 },
      { name: 'Date monitor', sku: 'DAT-1', category: 'Displays', price: 300, quantity: 5, lowStockThreshold: 5 },
    ];

    for (const [index, row] of rows.entries()) {
      await createProduct({ ...row, createdAt: new Date(base + index * 1000) });
    }
  });

  const names = (body: { data: { name: string }[] }) => body.data.map((product) => product.name);

  it('lists newest first with paging details', async () => {
    const response = await api('GET', '/api/products?pageSize=3', { cookie: staff });

    expect(names(response.body)).toEqual(['Date monitor', 'Cherry mouse', 'Banana stand']);
    expect(response.body.meta).toEqual({ page: 1, pageSize: 3, total: 4, totalPages: 2 });

    const second = await api('GET', '/api/products?pageSize=3&page=2', { cookie: staff });
    expect(names(second.body)).toEqual(['Apple keyboard']);
  });

  it('searches name, SKU and category without regard to case', async () => {
    const byName = await api('GET', '/api/products?search=KEYBOARD', { cookie: staff });
    const bySku = await api('GET', '/api/products?search=ban-1', { cookie: staff });
    const byCategory = await api('GET', '/api/products?search=accessories&sortBy=name&sortDirection=asc', {
      cookie: staff,
    });

    expect(names(byName.body)).toEqual(['Apple keyboard']);
    expect(names(bySku.body)).toEqual(['Banana stand']);
    expect(names(byCategory.body)).toEqual(['Apple keyboard', 'Cherry mouse']);
  });

  it('sorts by price', async () => {
    const response = await api('GET', '/api/products?sortBy=price&sortDirection=asc', { cookie: staff });

    expect(names(response.body)).toEqual(['Banana stand', 'Cherry mouse', 'Apple keyboard', 'Date monitor']);
  });

  it('filters low stock, including stock exactly at the threshold, and out of stock', async () => {
    const low = await api('GET', '/api/products?stockStatus=LOW_STOCK&sortBy=name&sortDirection=asc', {
      cookie: staff,
    });
    const out = await api('GET', '/api/products?stockStatus=OUT_OF_STOCK', { cookie: staff });

    expect(names(low.body)).toEqual(['Banana stand', 'Date monitor']);
    expect(low.body.data.every((product: { stockStatus: string }) => product.stockStatus === 'LOW_STOCK')).toBe(true);
    expect(names(out.body)).toEqual(['Cherry mouse']);
  });

  it('rejects invalid query parameters', async () => {
    const response = await api('GET', '/api/products?pageSize=1000', { cookie: staff });

    expect(response.status).toBe(400);
  });
});
