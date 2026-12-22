// @vitest-environment node
import type { NextFunction, Request, Response } from 'express';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError } from '../../src/lib/api-error.ts';

type Handler = typeof import('../../src/middleware/error-handler.ts').errorHandler;
let errorHandler: Handler;

beforeAll(async () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('DATABASE_URL', 'postgresql://user@127.0.0.1:1/unused');
  vi.stubEnv('CORS_ALLOWED_ORIGINS', 'http://localhost:5173');
  ({ errorHandler } = await import('../../src/middleware/error-handler.ts'));
});

function run(error: unknown, headersSent = false) {
  const response = { headersSent, status: vi.fn(), json: vi.fn() };
  response.status.mockReturnValue(response);
  const next = vi.fn();

  errorHandler(error, {} as Request, response as unknown as Response, next as NextFunction);

  return { status: response.status.mock.calls[0]?.[0], body: response.json.mock.calls[0]?.[0], next };
}

describe('errorHandler', () => {
  it('uses the status and code of an ApiError', () => {
    expect(run(ApiError.conflict('Taken.'))).toMatchObject({
      status: 409,
      body: { error: { code: 'CONFLICT', message: 'Taken.' } },
    });
  });

  it('turns a ZodError into a 400 with field paths', () => {
    const result = z.object({ name: z.string() }).safeParse({});

    expect(run(result.error)).toMatchObject({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR', details: [{ path: 'name' }] } },
    });
  });

  it.each([
    ['entity.parse.failed', 400],
    ['entity.too.large', 413],
  ])('maps the body parser error %s to %i', (type, status) => {
    expect(run(Object.assign(new Error('parser'), { type })).status).toBe(status);
  });

  it('hides unexpected errors in production', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { status, body } = run(new Error('database password is hunter2'));

    expect(status).toBe(500);
    expect(body).toEqual({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred.' } });
  });

  it('passes the error on when the response has already started', () => {
    const error = new Error('late');

    expect(run(error, true).next).toHaveBeenCalledWith(error);
  });
});
