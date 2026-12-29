/**
 * The one way the client talks to the API. Every request goes through `api`, so errors
 * look the same everywhere: an `ApiError` with the server's status, code and message,
 * or a friendly message when the server sent none or couldn't be reached.
 */

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api').replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 15_000;

export const NETWORK_ERROR_MESSAGE = "Can't reach the server. Check your connection and try again.";
export const TIMEOUT_MESSAGE = 'The server took too long to respond. Please try again.';

const fallbackMessages: Record<number, string> = {
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have permission to do that.',
  404: 'We could not find what you were looking for.',
  409: 'That conflicts with existing data.',
  413: 'That request is too large.',
  429: 'Too many requests. Please wait a moment and try again.',
};

const SERVER_ERROR_MESSAGE = 'Something went wrong on our side. Please try again.';

type FieldIssue = { path: string; message: string };

export class ApiError extends Error {
  /** The HTTP status, or 0 when no response arrived (offline, timeout). */
  readonly status: number;
  /** The server's error code, such as `VALIDATION_ERROR`. */
  readonly code: string;
  readonly details: unknown;

  constructor(message: string, status: number, code = 'UNKNOWN', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }

  /** Validation messages by field name, from `details: [{ path, message }]`. */
  get fieldErrors(): Record<string, string> {
    if (!Array.isArray(this.details)) {
      return {};
    }

    const errors: Record<string, string> = {};

    for (const issue of this.details as FieldIssue[]) {
      if (typeof issue?.path === 'string' && typeof issue.message === 'string' && !errors[issue.path]) {
        errors[issue.path] = issue.message;
      }
    }

    return errors;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** A message that is safe to show for any error. */
export function getErrorMessage(error: unknown, fallback = SERVER_ERROR_MESSAGE): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

type Params = Record<string, string | number | boolean | undefined>;

export type RequestOptions = {
  params?: Params;
  signal?: AbortSignal;
  timeoutMs?: number;
  /**
   * Don't treat a 401 as an ended session. For requests where 401 means something
   * else (wrong credentials, wrong current password) or that check the session themselves.
   */
  skipSessionCheck?: boolean;
};

export type ApiErrorListener = (error: ApiError, request: { method: string; path: string; options: RequestOptions }) => void;

const listeners = new Set<ApiErrorListener>();

/** Runs for every failed request. Returns a function that removes the listener. */
export function onApiError(listener: ApiErrorListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function buildUrl(path: string, params?: Params): string {
  const url = `${API_URL}${path}`;
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `${url}?${query}` : url;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text().catch(() => '');

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function toApiError(response: Response, body: unknown): ApiError {
  const error =
    typeof body === 'object' && body !== null && 'error' in body
      ? (body as { error?: { code?: unknown; message?: unknown; details?: unknown } }).error
      : undefined;

  const fallback = response.status >= 500 ? SERVER_ERROR_MESSAGE : (fallbackMessages[response.status] ?? SERVER_ERROR_MESSAGE);
  const message = typeof error?.message === 'string' && error.message ? error.message : fallback;
  const code = typeof error?.code === 'string' ? error.code : `HTTP_${response.status}`;

  return new ApiError(message, response.status, code, error?.details);
}

async function request<T>(method: string, path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
  const { params, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const timeout = AbortSignal.timeout(timeoutMs);
  const headers: HeadersInit = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;

  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers,
      credentials: 'include',
      cache: 'no-store',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    // The caller cancelled it (e.g. React Query dropped the query): not an error to report.
    if (signal?.aborted) {
      throw error;
    }

    const isTimeout = timeout.aborted;
    const apiError = new ApiError(isTimeout ? TIMEOUT_MESSAGE : NETWORK_ERROR_MESSAGE, 0, isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR');
    notify(apiError, method, path, options);
    throw apiError;
  }

  const responseBody = await readBody(response);

  if (!response.ok) {
    const apiError = toApiError(response, responseBody);
    notify(apiError, method, path, options);
    throw apiError;
  }

  return responseBody as T;
}

function notify(error: ApiError, method: string, path: string, options: RequestOptions) {
  for (const listener of listeners) {
    listener(error, { method, path, options });
  }
}

/** Unwraps the `{ data }` envelope the API puts around every successful result. */
async function data<T>(promise: Promise<{ data: T }>): Promise<T> {
  return (await promise).data;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => data(request<{ data: T }>('GET', path, undefined, options)),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => data(request<{ data: T }>('POST', path, body, options)),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => data(request<{ data: T }>('PATCH', path, body, options)),
  /** For endpoints that answer 204 No Content, or whose body isn't needed. */
  send: (method: 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown, options?: RequestOptions) =>
    request<unknown>(method, path, body, options).then(() => undefined),
  /** For list endpoints, which return `{ data, meta }`. */
  list: <T, M = unknown>(path: string, options?: RequestOptions) => request<{ data: T[]; meta: M }>('GET', path, undefined, options),
};
