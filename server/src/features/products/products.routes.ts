import { Router } from 'express';
import { prisma } from '../../lib/prisma.ts';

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


