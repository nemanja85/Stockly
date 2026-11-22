import type { RequestHandler } from 'express';

import {
  hasPermission,
  type Permission,
} from '../config/permissions.ts';
import { ApiError } from '../lib/api-error.ts';

export function requirePermission(
  permission: Permission,
): RequestHandler {
  return (_request, response, next): void => {
    const user = response.locals.user;

    if (!user) {
      next(ApiError.unauthorized('Authentication required.'));
      return;
    }

    if (!hasPermission(user.role, permission)) {
      response.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to perform this action.',
        },
      });

      return;
    }

    next();
  };
}
