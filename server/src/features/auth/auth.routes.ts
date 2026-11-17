import { Router } from 'express';

import { validateBody } from '../../middleware/validation.ts';
import { login } from './auth.controller.ts';
import { loginSchema } from './validation.ts';

export const authRouter = Router();

authRouter.post(
  '/login',
  validateBody(loginSchema),
  login,
);
