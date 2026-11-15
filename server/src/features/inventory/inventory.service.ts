import { prisma } from '../../lib/prisma.ts';
import type { InventorySummaryDto } from '../products/types.ts';

export async function getInventorySummary(): Promise<InventorySummaryDto> {
  const [productAggregate, lowStockCount, outOfStockCount] =
    await prisma.$transaction([
      prisma.product.aggregate({
        _count: {
          id: true,
        },
        _sum: {
          quantity: true,
        },
      }),
      prisma.product.count({
        where: {
          quantity: {
            gt: 0,
          },
          lowStockThreshold: {
            gt: 0,
          },
        },
      }),
      prisma.product.count({
        where: {
          quantity: 0,
        },
      }),
    ]);

  const products = await prisma.product.findMany({
    select: {
      price: true,
      quantity: true,
    },
  });

  const totalValue = products.reduce(
    (sum, product) =>
      sum + Number(product.price.toString()) * product.quantity,
    0,
  );

  return {
    totalProducts: productAggregate._count.id,
    totalQuantity: productAggregate._sum.quantity ?? 0,
    totalValue: Number(totalValue.toFixed(2)),
    lowStockCount,
    outOfStockCount,
  };
}

