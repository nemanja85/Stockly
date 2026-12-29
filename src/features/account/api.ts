import { api, ApiError, NETWORK_ERROR_MESSAGE } from '../../lib/api-client';
import type { AuthUser } from '../auth/types';

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export type RequestEmailChangeInput = {
  newEmail: string;
  currentPassword: string;
};

export type PendingEmailChange = {
  pendingEmail: string;
  expiresAt: string;
};


export const WRONG_PASSWORD_MESSAGE = 'Current password is incorrect.';
export class AccountRequestError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'AccountRequestError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const formHandlesSession = { skipSessionCheck: true };

async function sendAccountRequest<T>(
  method: 'POST' | 'PATCH',
  path: string,
  body: unknown,
  fallbackMessage: string,
): Promise<T> {
  try {
    return method === 'POST'
      ? await api.post<T>(`/users/me${path}`, body, formHandlesSession)
      : ((await api.send('PATCH', `/users/me${path}`, body, formHandlesSession)) as T);
  } catch (error) {
    if (error instanceof ApiError) {
      throw new AccountRequestError(
        error.isNetworkError ? NETWORK_ERROR_MESSAGE : error.message || fallbackMessage,
        error.status,
        error.fieldErrors,
      );
    }

    throw new AccountRequestError(fallbackMessage, 0);
  }
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await sendAccountRequest<void>('PATCH', '/password', input, 'Unable to change your password.');
}

export function requestEmailChange(input: RequestEmailChangeInput): Promise<PendingEmailChange> {
  return sendAccountRequest<PendingEmailChange>('POST', '/email', input, 'Unable to change your email.');
}

export function confirmEmailChange(token: string): Promise<AuthUser> {
  return sendAccountRequest<AuthUser>('POST', '/email/confirm', { token }, 'Unable to confirm your email.');
}
