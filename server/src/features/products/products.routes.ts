import { Router } from 'express';
import { validateBody, validateQuery } from '../../lib/validate.ts';
import {
  createProduct,
  createStockAdjustment,
  deleteProduct,
  getProduct,
  getProducts,
  getStockMovements,
  updateProduct,
} from './products.controller.ts';
import {
  createProductSchema,
  createStockAdjustmentSchema,
  productListQuerySchema,
  stockMovementListQuerySchema,
  updateProductSchema,
} from './validation.ts';

import { requirePermission } from '../../middleware/require-permission.ts';

export const productsRouter = Router();

productsRouter.get(
  '/',
  requirePermission('products:read'),
  validateQuery(productListQuerySchema),
  getProducts,
);

productsRouter.post(
  '/',
  requirePermission('products:create'),
  validateBody(createProductSchema),
  createProduct,
);

productsRouter.get(
  '/:productId',
  requirePermission('products:read'),
  getProduct,
);

productsRouter.post(
  '/:productId/stock-adjustments',
  requirePermission('stock:adjust'),
   validateBody(createStockAdjustmentSchema),
  createStockAdjustment,
);

productsRouter.patch(
  '/:productId',
  requirePermission('products:update'),
  validateBody(updateProductSchema),
  updateProduct,
);

productsRouter.get(
  '/:productId/stock-movements',
  validateQuery(stockMovementListQuerySchema),
  getStockMovements,
);

productsRouter.delete(
  '/:productId',
  requirePermission('products:delete'),
  deleteProduct,
);

