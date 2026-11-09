import type { CorsOptions } from 'cors';
import { env } from './env.ts';

export const corsOptions: CorsOptions = {
  origin: env.CORS_ALLOWED_ORIGINS,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Accept'],
  credentials: false,
};
