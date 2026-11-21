import type { RequestHandler } from 'express';

import { sessionCookieName } from '../config/session.ts';
import { validateSession } from '../features/auth/auth.service.ts';
import { ApiError } from '../lib/api-error.ts';

export const requireAuth: RequestHandler = async (
  request,
  response,
  next,
): Promise<void> => {
  response.setHeader('Cache-Control', 'no-store');

  try {
    const token: unknown = request.cookies?.[sessionCookieName];

    if (typeof token !== 'string' || token.length === 0) {
      throw ApiError.unauthorized('Authentication required.');
    }

    const session = await validateSession(token);

    response.locals.user = session.user;

    next();
  } catch (error) {
    next(error);
  }
};
