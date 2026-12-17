import type { Request, Response } from 'express';

import { setSessionCookie } from '../auth/session-cookie.ts';
import { changePassword as changeUserPassword, createUserRecord } from './users.service.ts';
import type { ChangePasswordInput, CreateUserInput } from './validation.ts';

export async function createUser(
  request: Request<unknown, unknown, CreateUserInput>,
  response: Response,
): Promise<void> {
  const user = await createUserRecord(request.body);

  response.status(201).json({
    data: user,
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

  // Other sessions are now revoked; replace this session's cookie so it stays valid.
  setSessionCookie(response, result.accessToken);

  response.status(204).end();
}
