import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

import { ApiError } from '../lib/api-error.ts';

export function validateQuery<TSchema extends ZodType>(
  schema: TSchema,
) {
  return (
    request: Request,
    response: Response,
    next: NextFunction,
  ): void => {
    const result = schema.safeParse(request.query);

    if (!result.success) {
      next(
        ApiError.validation(
          'Invalid query parameters.',
          result.error.flatten().fieldErrors,
        ),
      );

      return;
    }

    response.locals.validatedQuery = result.data;
    next();
  };
}
