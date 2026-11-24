import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { ApiError } from './api-error.ts';

export function validateBody<T>(schema: ZodType<T>) {
  return (request: Request, response: Response, next: NextFunction) => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));

      next(
        ApiError.validation(
          'Request body validation failed.',
          details,
        ),
      );

      return;
    }

    request.body = result.data;
    next();
  };
}

export function validateQuery<T>(schema: ZodType<T>) {
  return (
    request: Request,
    response: Response,
    next: NextFunction,
  ) => {
    const result = schema.safeParse(request.query);

    if (!result.success) {
      next(
        ApiError.validation(
          'Query parameter validation failed.',
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        ),
      );

      return;
    }

    response.locals.productListQuery = result.data;
    next();
  };
}
