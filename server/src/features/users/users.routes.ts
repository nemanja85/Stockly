import { Router } from 'express';
import {
  emailChangeRateLimiter,
  passwordChangeRateLimiter,
} from '../../middleware/login-rate-limit.ts';
import { requireAuth } from '../../middleware/require-auth.ts';
import { validateBody } from './../../lib/validate.ts';
import {
  changePassword,
  confirmEmailChange,
  createUser,
  requestEmailChange,
} from './users.controller.ts';
import {
  changePasswordSchema,
  confirmEmailChangeSchema,
  createUserSchema,
  requestEmailChangeSchema,
} from './validation.ts';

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

usersRouter.post(
  '/me/email',
  requireAuth,
  emailChangeRateLimiter,
  validateBody(requestEmailChangeSchema),
  requestEmailChange,
);

usersRouter.post(
  '/me/email/confirm',
  requireAuth,
  validateBody(confirmEmailChangeSchema),
  confirmEmailChange,
);
