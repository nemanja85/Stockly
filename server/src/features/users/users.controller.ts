import type { Request, Response } from 'express';

import { setSessionCookie } from '../auth/session-cookie.ts';
import {
  confirmEmailChange as confirmUserEmailChange,
  requestEmailChange as requestUserEmailChange,
} from './email-change.service.ts';
import {
  changePassword as changeUserPassword,
  createUserRecord,
  serializeUser,
} from './users.service.ts';
import type {
  ChangePasswordInput,
  ConfirmEmailChangeInput,
  CreateUserInput,
  RequestEmailChangeInput,
} from './validation.ts';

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

export async function requestEmailChange(
  request: Request<unknown, unknown, RequestEmailChangeInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const result = await requestUserEmailChange(
    response.locals.user.id,
    request.body,
  );

  response.status(202).json({
    data: {
      pendingEmail: result.pendingEmail,
      expiresAt: result.expiresAt.toISOString(),
    },
  });
}

export async function confirmEmailChange(
  request: Request<unknown, unknown, ConfirmEmailChangeInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const user = await confirmUserEmailChange(
    response.locals.user.id,
    request.body,
  );

  response.status(200).json({
    data: serializeUser(user),
  });
}
