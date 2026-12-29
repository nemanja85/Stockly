import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchProducts } from '../features/products/api';
import { api, ApiError, NETWORK_ERROR_MESSAGE, onApiError } from './api-client';

function respond(status: number, body?: unknown, contentType = 'application/json') {
  const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
  return new Response(text || null, { status, headers: { 'Content-Type': contentType } });
}

function stubFetch(...responses: unknown[]) {
  const fetchMock = vi.fn();
  for (const response of responses) {
    if (response instanceof Response) {
      fetchMock.mockResolvedValueOnce(response);
    } else {
      fetchMock.mockRejectedValueOnce(response);
    }
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api client', () => {
  it('unwraps data and sends credentials and JSON', async () => {
    const fetchMock = stubFetch(respond(201, { data: { id: 'p1' } }));

    await expect(api.post('/products', { name: 'Mouse' })).resolves.toEqual({ id: 'p1' });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3000/api/products');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include', body: '{"name":"Mouse"}' });
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
  });

  it('adds query parameters and leaves out empty ones', async () => {
    const fetchMock = stubFetch(respond(200, { data: [], meta: {} }));

    await api.list('/products', { params: { page: 2, search: '', stockStatus: undefined } });

    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:3000/api/products?page=2');
  });

  it("keeps the server's status, code, message and field errors", async () => {
    stubFetch(
      respond(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request body validation failed.',
          details: [
            { path: 'sku', message: 'SKU is required.' },
            { path: 'sku', message: 'A second message for the same field.' },
          ],
        },
      }),
    );

    const error = await caught(api.post('/products', {}));

    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_ERROR', message: 'Request body validation failed.' });
    expect(error.fieldErrors).toEqual({ sku: 'SKU is required.' });
  });

  it.each([
    [403, 'You do not have permission to do that.'],
    [429, 'Too many requests. Please wait a moment and try again.'],
    [500, 'Something went wrong on our side. Please try again.'],
    [502, 'Something went wrong on our side. Please try again.'],
  ])('gives a %i without a message a friendly one', async (status, message) => {
    stubFetch(respond(status, '<h1>Error</h1>', 'text/html'));

    const error = await caught(api.get('/products/p1'));

    expect(error).toMatchObject({ status, code: `HTTP_${status}`, message });
  });

  it('reports a lost connection as a network error', async () => {
    stubFetch(new TypeError('Failed to fetch'));

    const error = await caught(api.get('/products'));

    expect(error).toMatchObject({ status: 0, code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE });
    expect(error.isNetworkError).toBe(true);
  });

  it('passes a cancelled request through untouched', async () => {
    const controller = new AbortController();
    controller.abort();
    stubFetch(new DOMException('Aborted', 'AbortError'));

    await expect(api.get('/products', { signal: controller.signal })).rejects.toThrow('Aborted');
  });

  it('tells error listeners about each failure and whether it skips the session check', async () => {
    const listener = vi.fn();
    const stop = onApiError(listener);
    stubFetch(respond(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session.' } }), respond(401));

    await caught(api.get('/products'));
    await caught(api.post('/auth/login', {}, { skipSessionCheck: true }));
    stop();

    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener.mock.calls[0][1]).toMatchObject({ method: 'GET', path: '/products', options: {} });
    expect(listener.mock.calls[1][1].options).toEqual({ skipSessionCheck: true });
  });
});

describe('fetchProducts', () => {
  it('follows every page of the product list', async () => {
    const fetchMock = stubFetch(
      respond(200, { data: [{ id: 'p1' }], meta: { page: 1, totalPages: 2 } }),
      respond(200, { data: [{ id: 'p2' }], meta: { page: 2, totalPages: 2 } }),
    );

    await expect(fetchProducts()).resolves.toEqual([{ id: 'p1' }, { id: 'p2' }]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'http://localhost:3000/api/products?page=1&pageSize=100',
      'http://localhost:3000/api/products?page=2&pageSize=100',
    ]);
  });

  it('stops after one request when there are no products', async () => {
    const fetchMock = stubFetch(respond(200, { data: [], meta: { page: 1, totalPages: 0 } }));

    await expect(fetchProducts()).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
