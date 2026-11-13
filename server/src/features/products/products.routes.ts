import { Router } from 'express';
import { validateBody, validateQuery } from '../../lib/validate.ts';
import {
  createProduct,
  createStockAdjustment,
  getProducts,
  updateProduct,
} from './products.controller.ts';
import {
  createProductSchema,
  createStockAdjustmentSchema,
  productListQuerySchema,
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
