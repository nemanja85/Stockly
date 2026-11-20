import type { Request, Response } from 'express';

import { loginUser, validateSession } from './auth.service.ts';
import type { LoginInput } from './validation.ts';
import { ApiError } from '../../lib/api-error.ts';

export async function login(
  request: Request<unknown, unknown, LoginInput>,
  response: Response,
): Promise<void> {
  const result = await loginUser(request.body);

  response.status(200).json({
    data: result,
  });
}

export function logout(
  _request: Request,
  response: Response,
): void {
  response.status(204).end();
}

export async function getSession(
  request: Request,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const authorization = request.get('Authorization');
  const match = authorization?.match(/^Bearer[ \t]+(\S+)$/i);
  const token = match?.[1];

  if (!token) {
    response.setHeader('WWW-Authenticate', 'Bearer');

    throw ApiError.unauthorized('Authentication required.');
  }

  const session = await validateSession(token);

  response.status(200).json({
    data: session,
  });
}
