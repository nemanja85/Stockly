import bcrypt from 'bcrypt';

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

/**
 * Creates the account the Playwright tests log in with, as an admin so they can
 * create and delete products. Skipped unless E2E_EMAIL and E2E_PASSWORD are set.
 */
async function seedE2eUser() {
  const email = process.env.E2E_EMAIL?.trim().toLowerCase();
  const password = process.env.E2E_PASSWORD;

  if (!email || !password) {
    console.info('E2E_EMAIL or E2E_PASSWORD not set; skipping the e2e account.');
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // An existing account keeps its sessions unless its password actually changes.
  const existing = await prisma.user.findUnique({ where: { email } });
  const passwordMatches = existing ? await bcrypt.compare(password, existing.passwordHash) : false;

  await prisma.user.upsert({
    where: { email },
    create: { name: 'E2E Admin', email, passwordHash, role: 'ADMIN' },
    update: passwordMatches
      ? { role: 'ADMIN' }
      : { role: 'ADMIN', passwordHash, tokenVersion: { increment: 1 } },
  });

  console.info('Ensured the e2e account exists as an admin.');
}

async function main() {
  await seedE2eUser();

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
