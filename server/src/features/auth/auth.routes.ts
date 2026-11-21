import { Router } from 'express';

import { loginRateLimiter } from '../../middleware/login-rate-limit.ts'
import { validateBody } from '../../middleware/validation.ts';
import { getSession, login, logout } from './auth.controller.ts';
import { loginSchema } from './validation.ts';

export const authRouter = Router();

authRouter.post(
  '/login',
  loginRateLimiter,
  validateBody(loginSchema),
  login,
);

authRouter.post('/logout', logout);

authRouter.get('/session', getSession);
