import { Router } from 'express';

import { validateBody } from './../../lib/validate.ts';
import { createUser } from './users.controller.ts';
import { createUserSchema } from './validation.ts';

export const usersRouter = Router();

usersRouter.post(
  '/',
  validateBody(createUserSchema),
  createUser,
);
