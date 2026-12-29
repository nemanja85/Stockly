import { api, isApiError } from '../../lib/api-client';
import type { AuthSession, LoginInput, LoginResult, RegisterInput } from './types';

// A 401 from these endpoints is an answer (wrong credentials, no session), not an ended session.
const ownSessionCheck = { skipSessionCheck: true };

export function login(input: LoginInput): Promise<LoginResult> {
  return api.post<LoginResult>('/auth/login', input, ownSessionCheck);
}

/** The signed-in user, or null when there is no valid session. */
export async function getSession(): Promise<AuthSession | null> {
  try {
    return await api.get<AuthSession>('/auth/session', ownSessionCheck);
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export function logout(): Promise<void> {
  return api.send('POST', '/auth/logout', undefined, ownSessionCheck);
}

export function register(data: RegisterInput): Promise<void> {
  return api.send('POST', '/users', data, ownSessionCheck);
}
