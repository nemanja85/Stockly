import { Router } from 'express';
import { passwordChangeRateLimiter } from '../../middleware/login-rate-limit.ts';
import { requireAuth } from '../../middleware/require-auth.ts';
import { validateBody } from './../../lib/validate.ts';
import { changePassword, createUser } from './users.controller.ts';
import { changePasswordSchema, createUserSchema } from './validation.ts';

export const usersRouter = Router();

usersRouter.post(
  '/',
  validateBody(createUserSchema),
  createUser,
);

usersRouter.patch(
  '/me/password',
  requireAuth,
  passwordChangeRateLimiter,
  validateBody(changePasswordSchema),
  changePassword,
);
