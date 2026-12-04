import type { Product, StockStatus } from '../types';

export const statusLabels: Record<StockStatus, string> = {
  'in-stock': 'In stock',
  'low-stock': 'Low stock',
  'out-of-stock': 'Out of stock',
};

export function getStockStatus(product: Product): StockStatus {
  if (product.quantity <= 0) {
    return 'out-of-stock';
  }

  return product.quantity <= product.lowStockThreshold ? 'low-stock' : 'in-stock';
}
