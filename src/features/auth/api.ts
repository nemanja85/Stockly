import type {
  ApiErrorResponse,
  AuthSession,
  LoginInput,
  LoginResponse,
  LoginResult,
  RegisterInput,
  SessionResponse
} from './types';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');

async function createRequestError(
  response: Response,
  fallbackMessage: string,
): Promise<Error> {
  try {
    const result = (await response.json()) as ApiErrorResponse;

    return new Error(result.error?.message || fallbackMessage);
  } catch {
    return new Error(fallbackMessage);
  }
}

export async function login(
  input: LoginInput,
): Promise<LoginResult> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw await createRequestError(response, 'Unable to log in.');
  }

  const result = (await response.json()) as LoginResponse;

  return result.data;
}

export async function getSession(): Promise<AuthSession | null> {
  const response = await fetch(`${API_BASE_URL}/api/auth/session`, {
    credentials: 'include',
    cache: 'no-store',
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw await createRequestError(
      response,
      'Unable to validate your session.',
    );
  }

  const result = (await response.json()) as SessionResponse;

  return result.data;
}

export async function logout(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!response.ok) {
    throw await createRequestError(response, 'Unable to log out.');
  }
}

export async function register(data: RegisterInput): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/register`,{
    method: 'POST',
    headers: {
      'Content-type': 'application/type',
      credentials: 'include',
    },
    body: JSON.stringify(data),
  });

  if(!response.ok) {
    throw await createRequestError(
      response,
      'Unable to create your account',
    )
  }
}

