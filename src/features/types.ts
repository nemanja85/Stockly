export type Product = {
  id: string
  name: string
  sku: string
  category: string
  price: number
  quantity: number
  lowStockThreshold: number
  createdAt: string
  updatedAt: string
}

export type CreateProductInput = Omit<
  Product,
  'id' | 'createdAt' | 'updatedAt'
>;

export type StatCard = {
  label: string;
  value: string;
};

export type StockStatus = 'in-stock' | 'low-stock' | 'out-of-stock';

export type UpdateProduct = {
  name: string;
  sku: string;
  category: string;
  price: number;
  lowStockThreshold: number
}
