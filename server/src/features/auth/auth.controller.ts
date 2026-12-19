import type { Request, Response } from 'express';

import {
  sessionCookieName,
  sessionCookieOptions,
} from '../../config/session.ts';
import { ApiError } from '../../lib/api-error.ts';
import {
  auditFailureReason,
  recordAuditEvent,
} from '../audit/audit.service.ts';
import {
  findUserIdByEmail,
  loginUser,
  validateSession,
} from './auth.service.ts';
import { setSessionCookie } from './session-cookie.ts';
import type { LoginInput } from './validation.ts';

export async function login(
  request: Request<unknown, unknown, LoginInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const { email } = request.body;

  const result = await loginUser(request.body).catch(async (error: unknown) => {
    await recordAuditEvent(request, {
      action: 'LOGIN_FAILED',
      userId: await findUserIdByEmail(email).catch(() => null),
      metadata: { email, reason: auditFailureReason(error) },
    });

    throw error;
  });

  setSessionCookie(response, result.accessToken);

  await recordAuditEvent(request, {
    action: 'LOGIN_SUCCEEDED',
    userId: result.user.id,
  });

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

export async function logout(
  request: Request,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const token: unknown = request.cookies?.[sessionCookieName];

  // Logging out always succeeds, but only a valid session is worth recording.
  const session =
    typeof token === 'string'
      ? await validateSession(token).catch(() => null)
      : null;

  if (session) {
    await recordAuditEvent(request, {
      action: 'LOGOUT',
      userId: session.user.id,
    });
  }

  response.clearCookie(
    sessionCookieName,
    sessionCookieOptions,
  );

  response.status(204).end();
}
