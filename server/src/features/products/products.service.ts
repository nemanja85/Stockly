import type { Prisma } from '../../generated/prisma/client.js';
import { ApiError } from '../../lib/api-error.ts';
import { prisma } from '../../lib/prisma.ts';
import type { ProductDto, ProductListResponse } from './types.ts';
import type {
  CreateProductInput,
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
