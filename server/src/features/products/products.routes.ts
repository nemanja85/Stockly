import type { Request, Response } from 'express';
import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from '../../lib/api-error.ts';
import { prisma } from '../../lib/prisma.ts';
import { validateBody } from '../../lib/validate.ts';


const createProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must contain at most 120 characters.'),

  sku: z
    .string()
    .trim()
    .min(1, 'SKU is required.')
    .max(64, 'SKU must contain at most 64 characters.')
    .regex(
      /^[A-Z0-9-]+$/,
      'SKU may contain only uppercase letters, digits, and hyphens.',
    )
    .transform((value) => value.toUpperCase()),

  category: z
    .string()
    .trim()
    .min(1, 'Category is required.')
    .max(80, 'Category must contain at most 80 characters.'),

  price: z
    .number()
    .nonnegative('Price must be zero or greater.')
    .max(9999999999.99, 'Price is too large.'),

  quantity: z
    .number()
    .int('Quantity must be an integer.')
    .min(0, 'Quantity cannot be negative.'),

  lowStockThreshold: z
    .number()
    .int('Low-stock threshold must be an integer.')
    .min(0, 'Low-stock threshold cannot be negative.'),
});

const updateProductSchema = createProductSchema.partial();

function serializeProduct(product: {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: { toString(): string };
  quantity: number;
  lowStockThreshold: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...product,
    price: product.price.toString(),
  };
}

export const productsRouter = Router();

productsRouter.get('/', async(_request, response) => {
  const products = await prisma.product.findMany({
    orderBy: {
      createdAt: 'desc',
    }
  })
  response.status(200).json({
    data: products.map((product) =>({
      ...product,
      price: product.price.toString(),
    })),
  });
});

productsRouter.post(
  '/',
  validateBody(createProductSchema),
  async (request, response) => {
    const product = await prisma.product.create({
      data: request.body,
    });

    response.status(201).json({
      data: serializeProduct(product),
    });
  },
);

productsRouter.patch(
  '/:productId',
  validateBody(updateProductSchema),
  async (
    request: Request<{ productId: string }>,
    response: Response,
  ) => {
    const productId = request.params.productId;

    const existingProduct = await prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!existingProduct) {
      throw ApiError.notFound('Product not found.');
    }

    const product = await prisma.product.update({
      where: {
        id: productId,
      },
      data: request.body,
    });

    response.status(200).json({
      data: serializeProduct(product),
    });
  },
);


