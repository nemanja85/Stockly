import { API_BASE_URL } from '../auth/api';
import type { ApiErrorResponse, AuthUser } from '../auth/types';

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

// Must match the server's message for a wrong current password (a 401 that isn't an expired session).
export const WRONG_PASSWORD_MESSAGE = 'Current password is incorrect.';

type FieldIssue = { path: string; message: string };

/** An API error with what the form needs to show it next to the right field. */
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

function toFieldErrors(details: unknown): Record<string, string> {
  if (!Array.isArray(details)) {
    return {};
  }

  const errors: Record<string, string> = {};

  for (const issue of details as FieldIssue[]) {
    if (typeof issue?.path === 'string' && typeof issue.message === 'string' && !errors[issue.path]) {
      errors[issue.path] = issue.message;
    }
  }

  return errors;
}

async function sendAccountRequest(
  method: 'POST' | 'PATCH',
  path: string,
  body: unknown,
  fallbackMessage: string,
): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/users/me${path}`, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AccountRequestError('Network error. Check your connection and try again.', 0);
  }

  if (response.ok) {
    return response;
  }

  const errorBody = (await response.json().catch(() => null)) as ApiErrorResponse | null;

  throw new AccountRequestError(
    errorBody?.error?.message || fallbackMessage,
    response.status,
    toFieldErrors(errorBody?.error?.details),
  );
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await sendAccountRequest('PATCH', '/password', input, 'Unable to change your password.');
}

/** Emails a confirmation link to the new address. The email changes only once that link is confirmed. */
export async function requestEmailChange(input: RequestEmailChangeInput): Promise<PendingEmailChange> {
  const response = await sendAccountRequest('POST', '/email', input, 'Unable to change your email.');
  const result = (await response.json()) as { data: PendingEmailChange };

  return result.data;
}

export async function confirmEmailChange(token: string): Promise<AuthUser> {
  const response = await sendAccountRequest('POST', '/email/confirm', { token }, 'Unable to confirm your email.');
  const result = (await response.json()) as { data: AuthUser };

  return result.data;
}
