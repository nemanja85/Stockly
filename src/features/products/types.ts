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

export type StatCard = {
  label: string;
  value: string;
};
