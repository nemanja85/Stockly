import { Router } from 'express';
import {
  emailChangeRateLimiter,
  emailConfirmRateLimiter,
  passwordChangeRateLimiter,
  signUpRateLimiter,
} from '../../middleware/rate-limit.ts';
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
  signUpRateLimiter,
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
  emailConfirmRateLimiter,
  validateBody(confirmEmailChangeSchema),
  confirmEmailChange,
);
