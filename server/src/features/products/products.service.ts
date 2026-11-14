import {
  Prisma
} from '../../generated/prisma/client.ts';
import { ApiError } from '../../lib/api-error.ts';
import { prisma } from '../../lib/prisma.ts';
import type { ProductDto, ProductListResponse } from './types.ts';
import type {
  CreateProductInput,
  CreateStockAdjustmentInput,
  ProductListQuery,
  UpdateProductInput,
} from './validation.ts';

export async function listProducts(
  query: ProductListQuery,
): Promise<ProductListResponse> {
  const { search, sortBy, sortDirection, page, pageSize } = query;

  const where: Prisma.ProductWhereInput = {};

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

export async function createProductRecord(
  input: CreateProductInput,
): Promise<ProductDto> {
  const product = await prisma.$transaction(async (tx) => {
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

  const product = await prisma.product.update({
    where: { id: productId },
    data: input,
  });

  return serializeProduct(product);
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
    price: Number(product.price),
    quantity: product.quantity,
    lowStockThreshold: product.lowStockThreshold,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export async function createStockAdjustmentRecord(
  productId: string,
  input: CreateStockAdjustmentInput,
): Promise<ProductDto> {
  const product = await prisma.$transaction(async (tx) => {
    const existingProduct = await tx.product.findUnique({
      where: { id: productId },
    });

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

    let updatedProduct;

    try {
      updatedProduct = await tx.product.update({
        where: {
          id: productId,
          quantity: {
            gte: Math.abs(
              input.quantityChange < 0 ? input.quantityChange : 0,
            ),
          },
        },
        data: {
          quantity: {
            increment: input.quantityChange,
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw ApiError.validation(
          'Stock adjustment would result in a negative quantity.',
          {
            quantityBefore: existingProduct.quantity,
            quantityChange: input.quantityChange,
          },
        );
      }

      throw error;
    }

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
