import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError, type ApiErrorBody } from '../lib/api-error.ts';
import { env } from '../config/env.ts';

function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Errors express.json() raises for a body it can't read. */
function bodyParserError(error: unknown): ApiErrorBody & { status: number } | null {
  const type = (error as { type?: unknown } | null)?.type;

  if (type === 'entity.parse.failed') {
    return { status: 400, error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON.' } };
  }

  if (type === 'entity.too.large') {
    return { status: 413, error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } };
  }

  return null;
}

export function errorHandler(
  error: unknown,
  request: Request,
  response: Response,
  next: NextFunction,
) {
  if (response.headersSent) {
    next(error);

    return;
  }

  if (isApiError(error)) {
    const body: ApiErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    };

    response.status(error.status).json(body);

    return;
  }

  const parserError = bodyParserError(error);

  if (parserError) {
    response.status(parserError.status).json({ error: parserError.error });

    return;
  }

  if (error instanceof ZodError) {
    const body: ApiErrorBody = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    };

    response.status(400).json(body);

    return;
  }

  console.error('Unhandled API error:', error);

  const body: ApiErrorBody = {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
    },
  };

  if (env.NODE_ENV === 'development') {
    body.error.details = {
      name: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : String(error),
    };
  }

  response.status(500).json(body);
}
