export type ProductStockStatus = 'in-stock' | 'low-stock' | 'out-of-stock';

export type ProductDto = {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  quantity: number;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductListResponse {
  data: ProductDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
