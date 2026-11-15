import { Router } from 'express';
import { validateBody, validateQuery } from '../../lib/validate.ts';
import {
  createProduct,
  createStockAdjustment,
  getProducts,
  getProduct,
  updateProduct,
  getStockMovements,
} from './products.controller.ts';
import {
  createProductSchema,
  createStockAdjustmentSchema,
  productListQuerySchema,
  stockMovementListQuerySchema,
  updateProductSchema,
} from './validation.ts';

export const productsRouter = Router();

productsRouter.get(
  '/',
  validateQuery(productListQuerySchema),
  getProducts,
);

productsRouter.post(
  '/',
  validateBody(createProductSchema),
  createProduct,
);

productsRouter.get(
  '/:productId',
  getProduct,
);

productsRouter.post(
  '/:productId/stock-adjustments',
  validateBody(createStockAdjustmentSchema),
  createStockAdjustment,
);

productsRouter.patch(
  '/:productId',
  validateBody(updateProductSchema),
  updateProduct,
);

productsRouter.get(
  '/:productId/stock-movements',
  validateQuery(stockMovementListQuerySchema),
  getStockMovements,
);

