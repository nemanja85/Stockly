import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { corsOptions } from './config/cors.ts';
import { env } from './config/env.ts';
import { authRouter } from './features/auth/auth.routes.ts';
import { inventoryRouter } from './features/inventory/inventory.routes.ts';
import { productsRouter } from './features/products/products.routes.ts';
import { usersRouter } from './features/users/users.routes.ts';
import { prisma } from './lib/prisma.ts';
import { errorHandler } from './middleware/error-handler.ts';
import { requireAuth } from './middleware/require-auth.ts';
import { requireTrustedOrigin } from './middleware/require-trusted-origin.ts';

const app = express();

app.disable('x-powered-by');

if (env.TRUST_PROXY > 0) {
  app.set('trust proxy', env.TRUST_PROXY);
}

app.use(cors(corsOptions));

app.use(requireTrustedOrigin);

app.use(cookieParser());

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_request, response) => {
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => {
        setTimeout(
          () => reject(new Error('Database health check timed out.')),
          2_000,
        );
      }),
    ]);

    response.status(200).json({
      status: 'ok',
      service: 'stockly-api',
      database: 'connected',
    });
  } catch {
    response.status(503).json({
      status: 'unavailable',
      service: 'stockly-api',
      database: 'unavailable',
    });
  }
});

app.use('/api/products', requireAuth , productsRouter);

app.use('/api/inventory', requireAuth , inventoryRouter);

app.use('/api/users', usersRouter)

app.use('/api/auth', authRouter);

app.use((_request, response) => {
  response.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'API endpoint not found.',
    },
  });
});

app.use(errorHandler);

export { app };
