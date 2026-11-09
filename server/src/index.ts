import { app } from './app.js';
import { env } from './config/env.ts';
import { prisma } from './lib/prisma.js';

const port = Number(env.PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

async function bootstrap() {
  await prisma.$connect();

  console.info('Connected to PostgreSQL.');

  const server = app.listen(port, () => {
    console.info(`Stockly API running at http://localhost:${port}`);
  });

  server.on('error', (error) => {
    console.error('Failed to start Stockly API:', error);

    void prisma.$disconnect().finally(() => {
      process.exit(1);
    });
  });

  let isShuttingDown = false;

  function shutdown(signal: string) {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;

    console.info(`${signal} received. Closing Stockly API…`);

    const timeout = setTimeout(() => {
      console.error('Shutdown timed out.');
      process.exit(1);
    }, 10_000);

    timeout.unref();

    server.close(() => {
      void prisma
        .$disconnect()
        .then(() => {
          clearTimeout(timeout);
          process.exit(0);
        })
        .catch((error: unknown) => {
          console.error('Failed to disconnect from PostgreSQL:', error);
          process.exit(1);
        });
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

void bootstrap().catch(async (error: unknown) => {
  console.error('Failed to initialize Stockly API:', error);

  await prisma.$disconnect().catch(() => undefined);

  process.exit(1);
});
