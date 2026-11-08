import cors from 'cors';
import express, {
  type ErrorRequestHandler,
} from 'express';

const app = express();

app.disable('x-powered-by');

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  }),
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.status(200).json({
    status: 'ok',
    service: 'stockly-api',
  });
});

app.use((_request, response) => {
  response.status(404).json({
    message: 'API endpoint not found.',
  });
});

const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  console.error(error);

  response.status(500).json({
    message: 'Internal server error.',
  });
};

app.use(errorHandler);

export { app };
