import { Router } from 'express';
import { validateBody, validateQuery } from '../../lib/validate.ts';
import {
  createProduct,
  getProducts,
  updateProduct,
} from './products.controller.ts';
import {
  createProductSchema,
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

productsRouter.patch(
  '/:productId',
  validateBody(updateProductSchema),
  updateProduct,
);
