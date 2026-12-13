import type { Request, Response } from 'express';
import {
  createProductRecord,
  createStockAdjustmentRecord,
  deleteProductRecord,
  getProductRecord,
  listProducts,
  listStockMovements,
  updateProductRecord,
} from './products.service.ts';
import {
  type CreateProductInput,
  type CreateStockAdjustmentInput,
  type ProductListQuery,
  type StockMovementListQuery,
  stockMovementListQuerySchema,
  type UpdateProductInput
} from './validation.ts';

export async function getProducts(
  _request: Request,
  response: Response,
): Promise<void> {
  const query = response.locals.productListQuery as ProductListQuery;

  const result = await listProducts(query);

  response.status(200).json(result);
}

export async function getProduct(
  request: Request<{productId: string}>,
  response: Response,
):Promise<void> {
  const product = await getProductRecord(request.params.productId);

  response.status(200).json({
    data: product,
  })
}

export async function createProduct(
  request: Request<unknown, unknown, CreateProductInput>,
  response: Response,
): Promise<void> {
  const product = await createProductRecord(request.body);

  response.status(201).json({
    data: product,
  });
}

export async function updateProduct(
  request: Request<{ productId: string }, unknown, UpdateProductInput>,
  response: Response,
): Promise<void> {
  const product = await updateProductRecord(
    request.params.productId,
    request.body,
  );

  response.status(200).json({
    data: product,
  });
}

export async function deleteProduct(
  request: Request<{ productId: string }>,
  response: Response,
): Promise<void> {
  await deleteProductRecord(request.params.productId);

  response.status(204).end();
}

export async function getStockMovements(
  request: Request,
  response: Response,
): Promise<void> {
  const query = stockMovementListQuerySchema.parse(
    request.query,
  ) as StockMovementListQuery;

  const result = await listStockMovements(
    request.params.productId as string,
    query,
  );

  response.status(200).json(result);
}

export async function createStockAdjustment(
  request: Request<
    { productId: string },
    unknown,
    CreateStockAdjustmentInput
  >,
  response: Response,
): Promise<void> {
  const product = await createStockAdjustmentRecord(
    request.params.productId,
    request.body,
  );

  response.status(200).json({
    data: product,
  });
}
