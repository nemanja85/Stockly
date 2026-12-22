import {
  Prisma
} from '../../generated/prisma/client.ts';
import { ApiError } from '../../lib/api-error.ts';
import { prisma } from '../../lib/prisma.ts';
import type {
  ProductDto,
  ProductListResponse,
  ProductStockStatus,
  StockMovementDto,
  StockMovementListResponse
} from './types.ts';

import type {
  CreateProductInput,
  CreateStockAdjustmentInput,
  ProductListQuery,
  StockMovementListQuery,
  UpdateProductInput,
} from './validation.ts';

export async function listProducts(
  query: ProductListQuery,
): Promise<ProductListResponse> {
  const { search, sortBy, sortDirection, page, pageSize } = query;

  const where: Prisma.ProductWhereInput = {};

  if (query.stockStatus === 'LOW_STOCK') {
    where.quantity = {
      gt: 0,
      lte: prisma.product.fields.lowStockThreshold,
    };
  }

  if (query.stockStatus === 'OUT_OF_STOCK') {
    where.quantity = 0;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { sku: { contains: search, mode: 'insensitive' } },
      { category: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: {
        [sortBy]: sortDirection,
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    data: products.map(serializeProduct),
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

const duplicateSkuMessage = 'A product with this SKU already exists.';

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

export async function createProductRecord(
  input: CreateProductInput,
): Promise<ProductDto> {
  const product = await prisma.$transaction(async (tx) => {
    const existingSku = await tx.product.findUnique({
      where: { sku: input.sku },
      select: { id: true },
    });

    if (existingSku) {
      throw ApiError.conflict(duplicateSkuMessage);
    }

    const createdProduct = await tx.product.create({
      data: {
        name: input.name,
        sku: input.sku,
        category: input.category,
        price: input.price,
        quantity: input.quantity,
        lowStockThreshold: input.lowStockThreshold,
      },
    });

    if (input.quantity > 0) {
      await tx.stockMovement.create({
        data: {
          productId: createdProduct.id,
          type: 'RECEIVING',
          quantityChange: input.quantity,
          quantityBefore: 0,
          quantityAfter: input.quantity,
          reason: 'Initial stock',
        },
      });
    }

    return createdProduct;
  }).catch((error: unknown) => {
    // Another request created the same SKU after the check above.
    throw isUniqueViolation(error) ? ApiError.conflict(duplicateSkuMessage) : error;
  });

  return serializeProduct(product);
}

export async function updateProductRecord(
  productId: string,
  input: UpdateProductInput,
): Promise<ProductDto> {
  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!existingProduct) {
    throw ApiError.notFound('Product not found.');
  }

  const product = await prisma.product
    .update({
      where: { id: productId },
      data: input,
    })
    .catch((error: unknown) => {
      throw isUniqueViolation(error) ? ApiError.conflict(duplicateSkuMessage) : error;
    });

  return serializeProduct(product);
}

export async function deleteProductRecord(productId: string): Promise<void> {
  const { count } = await prisma.product.deleteMany({
    where: { id: productId },
  });

  if (count === 0) {
    throw ApiError.notFound('Product not found.');
  }
}

export async function listStockMovements(
  productId: string,
  query: StockMovementListQuery,
): Promise<StockMovementListResponse> {
  await getProductRecord(productId);

  const where = {
    productId,
    ...(query.type ? { type: query.type } : {}),
  };

  const [movements, total] = await prisma.$transaction([
    prisma.stockMovement.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return {
    data: movements.map(serializeStockMovement),
    meta: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.ceil(total / query.pageSize),
    },
  };
}

function getProductStockStatus(product: {
  quantity: number;
  lowStockThreshold: number;
}): ProductStockStatus {
  if (product.quantity === 0) {
    return 'OUT_OF_STOCK';
  }

  if (product.quantity <= product.lowStockThreshold) {
    return 'LOW_STOCK';
  }

  return 'IN_STOCK';
}

function serializeProduct(product: {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: Prisma.Decimal;
  quantity: number;
  lowStockThreshold: number;
  createdAt: Date;
  updatedAt: Date;
}): ProductDto {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    category: product.category,
    price: Number(product.price.toString()),
    quantity: product.quantity,
    lowStockThreshold: product.lowStockThreshold,
    stockStatus: getProductStockStatus(product),
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

function serializeStockMovement(movement: {
  id: string;
  type: 'RECEIVING' | 'SHIPMENT' | 'ADJUSTMENT';
  quantityChange: number;
  quantityBefore: number;
  quantityAfter: number;
  reason: string;
  note: string | null;
  createdAt: Date;
}): StockMovementDto {
  return {
    id: movement.id,
    type: movement.type,
    quantityChange: movement.quantityChange,
    quantityBefore: movement.quantityBefore,
    quantityAfter: movement.quantityAfter,
    reason: movement.reason,
    note: movement.note,
    createdAt: movement.createdAt.toISOString(),
  };
}

export async function createStockAdjustmentRecord(
  productId: string,
  input: CreateStockAdjustmentInput,
): Promise<ProductDto> {
  const product = await prisma.$transaction(async (tx) => {
    const existingProducts = await tx.$queryRaw<
      Array<{
        id: string;
        quantity: number;
      }>
    >`
      SELECT
        id,
        quantity
      FROM "products"
      WHERE id = ${productId}
      FOR UPDATE
    `;

    const existingProduct = existingProducts[0];

    if (!existingProduct) {
      throw ApiError.notFound('Product not found.');
    }

    if (
      input.type === 'RECEIVING' &&
      input.quantityChange <= 0
    ) {
      throw ApiError.validation(
        'Receiving movements must have a positive quantity change.',
      );
    }

    if (
      input.type === 'SHIPMENT' &&
      input.quantityChange >= 0
    ) {
      throw ApiError.validation(
        'Shipment movements must have a negative quantity change.',
      );
    }

    const quantityAfter =
      existingProduct.quantity + input.quantityChange;

    if (quantityAfter < 0) {
      throw ApiError.validation(
        'Stock adjustment would result in a negative quantity.',
        {
          quantityBefore: existingProduct.quantity,
          quantityChange: input.quantityChange,
          quantityAfter,
        },
      );
    }

    const updatedProduct = await tx.product.update({
      where: { id: productId },
      data: {
        quantity: {
          increment: input.quantityChange,
        },
      },
    });

    await tx.stockMovement.create({
      data: {
        productId,
        type: input.type,
        quantityChange: input.quantityChange,
        quantityBefore: existingProduct.quantity,
        quantityAfter,
        reason: input.reason,
        note: input.note,
      },
    });

    return updatedProduct;
  });

  return serializeProduct(product);
}

export async function getProductRecord(
  productId: string,
): Promise<ProductDto> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) {
    throw ApiError.notFound('Product not found.');
  }

  return serializeProduct(product);
}
