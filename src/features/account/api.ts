import { API_BASE_URL } from '../auth/api';
import type { ApiErrorResponse } from '../auth/types';

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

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

export async function changePassword(input: ChangePasswordInput): Promise<void> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/users/me/password`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new AccountRequestError('Network error. Check your connection and try again.', 0);
  }

  if (response.ok) {
    return;
  }

  const body = (await response.json().catch(() => null)) as ApiErrorResponse | null;

  throw new AccountRequestError(
    body?.error?.message || 'Unable to change your password.',
    response.status,
    toFieldErrors(body?.error?.details),
  );
}
