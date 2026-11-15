export type ProductStockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export type StockType = 'RECEIVING' | 'SHIPMENT' | 'ADJUSTMENT';

export type ProductDto = {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  quantity: number;
  lowStockThreshold: number;
  stockStatus: ProductStockStatus;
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

export type StockMovementDto = {
  id: string;
  type: StockType;
  quantityChange: number;
  quantityBefore: number;
  quantityAfter: number;
  reason: string;
  note: string | null;
  createdAt: string;
};

export type StockMovementListResponse = {
  data: StockMovementDto[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export type InventorySummaryDto = {
  totalProducts: number;
  totalQuantity: number;
  totalValue: number;
  lowStockCount: number;
  outOfStockCount: number;
};

export type InventorySummaryResponse = {
  data: InventorySummaryDto;
};
