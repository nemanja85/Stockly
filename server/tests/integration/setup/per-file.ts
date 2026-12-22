import { afterAll, beforeAll, beforeEach, vi } from 'vitest';

import { outbox } from './outbox.ts';
import { getTestDatabaseUrl } from './test-database.ts';

process.env.DATABASE_URL = getTestDatabaseUrl();
process.env.NODE_ENV = 'test';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.CORS_ALLOWED_ORIGINS = 'http://localhost:5173';
process.env.JWT_SECRET = 'integration-test-secret';
process.env.JWT_EXPIRES_IN = '15m';
// Lets tests set the client IP with X-Forwarded-For, so rate limits don't leak between tests.
process.env.TRUST_PROXY = '1';
delete process.env.SMTP_URL;

vi.mock('../../../src/lib/mailer.ts', () => ({
  sendMail: vi.fn(async (message) => {
    outbox.push(message);
  }),
}));

const { prisma } = await import('../../../src/lib/prisma.ts');
const { startServer, stopServer } = await import('./server.ts');

beforeAll(async () => {
  await startServer();
});

beforeEach(async () => {
  outbox.length = 0;
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "audit_logs", "stock_movements", "products", "users" RESTART IDENTITY CASCADE',
  );
});

afterAll(async () => {
  await stopServer();
  await prisma.$disconnect();
});
