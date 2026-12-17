import { Router } from 'express';

import { validateBody } from '../../lib/validate.ts';
import {
  loginRateLimiter,
  passwordChangeRateLimiter,
} from '../../middleware/login-rate-limit.ts';
import { requireAuth } from '../../middleware/require-auth.ts';
import { changePassword, getSession, login, logout } from './auth.controller.ts';
import { changePasswordSchema, loginSchema } from './validation.ts';

export const authRouter = Router();

authRouter.post(
  '/login',
  loginRateLimiter,
  validateBody(loginSchema),
  login,
);

authRouter.post('/logout', logout);

authRouter.post(
  '/password',
  requireAuth,
  passwordChangeRateLimiter,
  validateBody(changePasswordSchema),
  changePassword,
);

authRouter.get('/session', getSession);
