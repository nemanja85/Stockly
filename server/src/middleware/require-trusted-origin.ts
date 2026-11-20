import type { RequestHandler } from 'express';

import { clientOrigin } from '../config/session.ts';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export const requireTrustedOrigin: RequestHandler = (
  request,
  response,
  next,
) => {
  if (safeMethods.has(request.method)) {
    next();
    return;
  }

  if (request.get('Origin') !== clientOrigin) {
    response.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: 'Untrusted request origin.',
      },
    });

    return;
  }

  next();
};
