import type { Request, Response } from 'express';

import {
  auditFailureReason,
  recordAuditEvent,
} from '../audit/audit.service.ts';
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

  await recordAuditEvent(request, {
    action: 'USER_REGISTERED',
    userId: user.id,
  });

  response.status(201).json({
    data: user,
  });
}

export async function changePassword(
  request: Request<unknown, unknown, ChangePasswordInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const userId: string = response.locals.user.id;

  const result = await changeUserPassword(userId, request.body).catch(
    async (error: unknown) => {
      await recordAuditEvent(request, {
        action: 'PASSWORD_CHANGE_FAILED',
        userId,
        metadata: { reason: auditFailureReason(error) },
      });

      throw error;
    },
  );

  await recordAuditEvent(request, { action: 'PASSWORD_CHANGED', userId });

  // Other sessions are now revoked; replace this session's cookie so it stays valid.
  setSessionCookie(response, result.accessToken);

  response.status(204).end();
}

export async function requestEmailChange(
  request: Request<unknown, unknown, RequestEmailChangeInput>,
  response: Response,
): Promise<void> {
  response.setHeader('Cache-Control', 'no-store');

  const { id: userId, email: currentEmail } = response.locals.user;
  const { newEmail } = request.body;

  const result = await requestUserEmailChange(userId, request.body).catch(
    async (error: unknown) => {
      await recordAuditEvent(request, {
        action: 'EMAIL_CHANGE_REQUEST_FAILED',
        userId,
        metadata: { newEmail, reason: auditFailureReason(error) },
      });

      throw error;
    },
  );

  await recordAuditEvent(request, {
    action: 'EMAIL_CHANGE_REQUESTED',
    userId,
    metadata: { currentEmail, newEmail },
  });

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

  const { id: userId, email: previousEmail } = response.locals.user;

  const user = await confirmUserEmailChange(userId, request.body).catch(
    async (error: unknown) => {
      await recordAuditEvent(request, {
        action: 'EMAIL_CHANGE_CONFIRM_FAILED',
        userId,
        metadata: { reason: auditFailureReason(error) },
      });

      throw error;
    },
  );

  await recordAuditEvent(request, {
    action: 'EMAIL_CHANGED',
    userId,
    metadata: { previousEmail, newEmail: user.email },
  });

  response.status(200).json({
    data: serializeUser(user),
  });
}
