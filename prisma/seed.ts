import { prisma } from '../server/src/lib/prisma.js';

const products = [
  {
    name: 'Wireless Mouse',
    sku: 'ACC-MOUSE-001',
    category: 'Accessories',
    price: '29.99',
    quantity: 24,
    lowStockThreshold: 5,
  },
  {
    name: 'Mechanical Keyboard',
    sku: 'ACC-KEYBOARD-001',
    category: 'Accessories',
    price: '89.99',
    quantity: 8,
    lowStockThreshold: 3,
  },
  {
    name: 'USB-C Cable',
    sku: 'ACC-CABLE-001',
    category: 'Accessories',
    price: '12.50',
    quantity: 5,
    lowStockThreshold: 5,
  },
  {
    name: 'USB-C Hub',
    sku: 'ACC-HUB-001',
    category: 'Accessories',
    price: '49.99',
    quantity: 2,
    lowStockThreshold: 4,
  },
  {
    name: '27-inch Monitor',
    sku: 'DSP-MONITOR-001',
    category: 'Displays',
    price: '249.99',
    quantity: 6,
    lowStockThreshold: 2,
  },
  {
    name: 'Laptop Stand',
    sku: 'OFF-STAND-001',
    category: 'Office',
    price: '39.99',
    quantity: 0,
    lowStockThreshold: 3,
  },
  {
    name: 'Webcam',
    sku: 'ACC-WEBCAM-001',
    category: 'Accessories',
    price: '69.99',
    quantity: 0,
    lowStockThreshold: 2,
  },
  {
    name: 'Desk Mat',
    sku: 'OFF-MAT-001',
    category: 'Office',
    price: '19.99',
    quantity: 15,
    lowStockThreshold: 5,
  },
];

async function main() {
  console.info('Seeding development products...');

  await prisma.$transaction(
    products.map((product) =>
      prisma.product.upsert({
        where: { sku: product.sku },
        update: {},
        create: product,
      }),
    ),
  );

  console.info(
    `Seed completed. Ensured ${products.length} demo products exist.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
