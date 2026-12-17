import type { Request, Response } from 'express';

import {
  sessionCookieName,
  sessionCookieOptions,
} from '../../config/session.ts';
import { ApiError } from '../../lib/api-error.ts';
import { verifyAccessToken } from '../../lib/jwt.ts';
import {
  changePassword as changeUserPassword,
  loginUser,
  validateSession,
} from './auth.service.ts';
import type { ChangePasswordInput, LoginInput } from './validation.ts';

function setSessionCookie(response: Response, accessToken: string): void {
  const payload = verifyAccessToken(accessToken);

  response.cookie(sessionCookieName, accessToken, {
    ...sessionCookieOptions,
    expires: new Date(payload.exp * 1_000),
  });
}

export async function login(
  request: Request<unknown, unknown, LoginInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const result = await loginUser(request.body);

  setSessionCookie(response, result.accessToken);

  response.status(200).json({
    data: {
      user: result.user,
    },
  });
}

export async function getSession(
  request: Request,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const token: unknown = request.cookies?.[sessionCookieName];

  if (typeof token !== 'string' || token.length === 0) {
    throw ApiError.unauthorized('Authentication required.');
  }

  const session = await validateSession(token);

  response.status(200).json({
    data: session,
  });
}

export async function changePassword(
  request: Request<unknown, unknown, ChangePasswordInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const result = await changeUserPassword(
    response.locals.user.id,
    request.body,
  );
  setSessionCookie(response, result.accessToken);

  response.status(204).end();
}

export function logout(
  _request: Request,
  response: Response,
): void {
  response.setHeader('Cache-Control', 'no-store');

  response.clearCookie(
    sessionCookieName,
    sessionCookieOptions,
  );

  response.status(204).end();
}
