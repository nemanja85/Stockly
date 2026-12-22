import { describe, expect, it } from 'vitest';

import { api, createUser, sessionFor } from './helpers.ts';

describe('app', () => {
  it('reports a healthy database', async () => {
    const response = await api('GET', '/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', database: 'connected' });
  });

  it('returns JSON for an unknown endpoint', async () => {
    const response = await api('GET', '/api/nope');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it.each([
    ['without an Origin header', null],
    ['from another site', 'https://evil.test'],
  ])('refuses a state-changing request %s', async (_case, origin) => {
    const user = await createUser();

    const response = await api('POST', '/api/auth/logout', { origin, cookie: sessionFor(user) });

    expect(response.status).toBe(403);
  });

  it('returns 400 for a malformed JSON body', async () => {
    const response = await api('POST', '/api/auth/login', { rawBody: '{"email":' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 413 for a body over 1 MB', async () => {
    const response = await api('POST', '/api/auth/login', {
      rawBody: JSON.stringify({ email: 'a@example.com', password: 'x'.repeat(1_100_000) }),
    });

    expect(response.status).toBe(413);
  });

  it('sets CORS headers only for the client origin', async () => {
    const allowed = await api('GET', '/api/health', { origin: 'http://localhost:5173' });
    const other = await api('GET', '/api/health', { origin: 'https://evil.test' });

    expect(allowed.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(allowed.headers.get('access-control-allow-credentials')).toBe('true');
    expect(other.headers.get('access-control-allow-origin')).toBeNull();
  });
});
