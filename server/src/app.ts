import cors from 'cors';
import express from 'express';
import { corsOptions } from './config/cors.ts';
import { productsRouter } from './features/products/products.routes.ts';
import { errorHandler } from './middleware/error-handler.ts';

const app = express();

app.disable('x-powered-by');

app.use(cors(corsOptions));

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
    service: 'stockly-api',
  });
});

app.use('/api/products', productsRouter);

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
