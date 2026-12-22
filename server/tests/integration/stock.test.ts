import { beforeEach, describe, expect, it } from 'vitest';

import { api, createProduct, createUser, prisma, sessionFor } from './helpers.ts';

let staff: string;

beforeEach(async () => {
  staff = sessionFor(await createUser({ role: 'USER' }));
});

function adjust(productId: string, body: object) {
  return api('POST', `/api/products/${productId}/stock-adjustments`, { cookie: staff, body });
}

describe('stock adjustments', () => {
  it('updates the quantity and records the movement', async () => {
    const product = await createProduct({ quantity: 10 });

    const response = await adjust(product.id, { type: 'SHIPMENT', quantityChange: -4, reason: 'Order 1', note: 'Express' });

    expect(response.status).toBe(200);
    expect(response.body.data.quantity).toBe(6);
    expect(await prisma.stockMovement.findMany({ where: { productId: product.id } })).toEqual([
      expect.objectContaining({
        type: 'SHIPMENT',
        quantityChange: -4,
        quantityBefore: 10,
        quantityAfter: 6,
        reason: 'Order 1',
        note: 'Express',
      }),
    ]);
  });

  it.each([
    ['receiving with a negative change', { type: 'RECEIVING', quantityChange: -1 }],
    ['a shipment with a positive change', { type: 'SHIPMENT', quantityChange: 1 }],
    ['a change below zero stock', { type: 'ADJUSTMENT', quantityChange: -11 }],
  ])('rejects %s and leaves stock unchanged', async (_case, change) => {
    const product = await createProduct({ quantity: 10 });

    const response = await adjust(product.id, { ...change, reason: 'Test' });

    expect(response.status).toBe(400);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(10);
    expect(await prisma.stockMovement.count()).toBe(0);
  });

  it('never oversells when shipments arrive at the same time', async () => {
    const product = await createProduct({ quantity: 5 });

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        adjust(product.id, { type: 'SHIPMENT', quantityChange: -1, reason: `Order ${index}` }),
      ),
    );

    expect(results.filter((result) => result.status === 200)).toHaveLength(5);
    expect(results.filter((result) => result.status === 400)).toHaveLength(5);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).quantity).toBe(0);

    const movements = await prisma.stockMovement.findMany({ orderBy: { quantityBefore: 'desc' } });
    expect(movements.map((movement) => [movement.quantityBefore, movement.quantityAfter])).toEqual([
      [5, 4],
      [4, 3],
      [3, 2],
      [2, 1],
      [1, 0],
    ]);
  });

  it('returns 404 for a missing product', async () => {
    expect((await adjust('missing-id', { type: 'RECEIVING', quantityChange: 1, reason: 'Test' })).status).toBe(404);
  });
});

describe('stock history', () => {
  it('lists movements newest first and filters by type', async () => {
    const product = await createProduct({ quantity: 10 });
    await adjust(product.id, { type: 'RECEIVING', quantityChange: 5, reason: 'Delivery' });
    await adjust(product.id, { type: 'SHIPMENT', quantityChange: -2, reason: 'Order' });

    const all = await api('GET', `/api/products/${product.id}/stock-movements`, { cookie: staff });
    const shipments = await api('GET', `/api/products/${product.id}/stock-movements?type=SHIPMENT`, { cookie: staff });

    expect(all.status).toBe(200);
    expect(all.body.data.map((movement: { reason: string }) => movement.reason)).toEqual(['Order', 'Delivery']);
    expect(all.body.meta).toEqual({ page: 1, pageSize: 20, total: 2, totalPages: 1 });
    expect(shipments.body.data).toHaveLength(1);
  });

  it('returns 404 for a missing product', async () => {
    expect((await api('GET', '/api/products/missing-id/stock-movements', { cookie: staff })).status).toBe(404);
  });
});

describe('inventory summary', () => {
  it('totals products, units and value, and counts low and out-of-stock products', async () => {
    await createProduct({ price: 10, quantity: 20, lowStockThreshold: 5 });
    await createProduct({ price: 2.5, quantity: 4, lowStockThreshold: 5 });
    await createProduct({ price: 7, quantity: 5, lowStockThreshold: 5 });
    await createProduct({ price: 99, quantity: 0, lowStockThreshold: 5 });

    const response = await api('GET', '/api/inventory/summary', { cookie: staff });

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      totalProducts: 4,
      totalQuantity: 29,
      totalValue: 245,
      lowStockCount: 2,
      outOfStockCount: 1,
    });
  });

  it('reports zeros for an empty inventory', async () => {
    const response = await api('GET', '/api/inventory/summary', { cookie: staff });

    expect(response.body.data).toEqual({
      totalProducts: 0,
      totalQuantity: 0,
      totalValue: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    });
  });
});
