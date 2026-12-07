const API_URL: string = import.meta.env.VITE_API_URL ?? '';
const DEFAULT_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

type Params = Record<string, string | number | boolean | undefined>;

export type RequestOptions = Omit<RequestInit, 'body' | 'method'> & {
  body?: unknown;
  params?: Params;
  timeoutMs?: number;
  skipAuthRedirect?: boolean;
};

type RequestContext = {
  url: string;
  init: RequestInit;
  skipAuthRedirect: boolean;
};

type RequestInterceptor = (context: RequestContext) => RequestContext | Promise<RequestContext>;
type ResponseInterceptor = (response: Response, context: RequestContext) => Response | Promise<Response>;
type ErrorInterceptor = (error: ApiError, context: RequestContext) => void | Promise<void>;

const requestInterceptors: RequestInterceptor[] = [];
const responseInterceptors: ResponseInterceptor[] = [];
const errorInterceptors: ErrorInterceptor[] = [];

export function addRequestInterceptor(interceptor: RequestInterceptor) {
  requestInterceptors.push(interceptor);
}

export function addResponseInterceptor(interceptor: ResponseInterceptor) {
  responseInterceptors.push(interceptor);
}

export function addErrorInterceptor(interceptor: ErrorInterceptor) {
  errorInterceptors.push(interceptor);
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

addErrorInterceptor((error, context) => {
  if (error.status === 401 && !context.skipAuthRedirect) {
    unauthorizedHandler?.();
  }
});

function buildUrl(path: string, params?: Params) {
  const url = `${API_URL}${path}`;

  if (!params) {
    return url;
  }

  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      search.set(key, String(value));
    }
  }

  const query = search.toString();

  return query ? `${url}?${query}` : url;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getMessage(data: unknown, response: Response) {
  if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string') {
    return data.message;
  }

  return response.statusText || `Request failed with status ${response.status}`;
}

async function fail(error: ApiError, context: RequestContext): Promise<never> {
  for (const interceptor of errorInterceptors) {
    await interceptor(error, context);
  }

  throw error;
}

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, params, timeoutMs = DEFAULT_TIMEOUT_MS, skipAuthRedirect = false, signal, ...rest } = options;

  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  let context: RequestContext = {
    url: buildUrl(path, params),
    skipAuthRedirect,
    init: {
      ...rest,
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  };

  for (const interceptor of requestInterceptors) {
    context = await interceptor(context);
  }

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response: Response;

  try {
    response = await fetch(context.url, { ...context.init, signal: combinedSignal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }

    const message =
      error instanceof DOMException && error.name === 'TimeoutError'
        ? 'The request timed out. Please try again.'
        : 'Network error. Check your connection and try again.';

    return fail(new ApiError(message, 0), context);
  }

  for (const interceptor of responseInterceptors) {
    response = await interceptor(response, context);
  }

  const data = await parseBody(response);

  if (!response.ok) {
    return fail(new ApiError(getMessage(data, response), response.status, data), context);
  }

  return data as T;
}

type BodyOptions = Omit<RequestOptions, 'body'>;

export const api = {
  get: <T>(path: string, options?: BodyOptions) => request<T>('GET', path, options),
  post: <T>(path: string, body?: unknown, options?: BodyOptions) => request<T>('POST', path, { ...options, body }),
  put: <T>(path: string, body?: unknown, options?: BodyOptions) => request<T>('PUT', path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: BodyOptions) => request<T>('PATCH', path, { ...options, body }),
  delete: <T>(path: string, options?: BodyOptions) => request<T>('DELETE', path, options),
};
