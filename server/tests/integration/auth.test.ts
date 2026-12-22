import { describe, expect, it } from 'vitest';

import { api, createUser, DEFAULT_PASSWORD, prisma } from './helpers.ts';

describe('auth', () => {
  it('logs in, reads the session and logs out', async () => {
    const user = await createUser({ email: 'ana@example.com', name: 'Ana' });

    const login = await api('POST', '/api/auth/login', {
      body: { email: 'ANA@example.com', password: DEFAULT_PASSWORD },
    });

    expect(login.status).toBe(200);
    expect(login.body.data.user).toEqual({ id: user.id, name: 'Ana', email: 'ana@example.com', role: 'USER' });
    expect(login.headers.get('set-cookie')).toMatch(/HttpOnly/i);

    const session = await api('GET', '/api/auth/session', { cookie: login.sessionCookie! });
    expect(session.status).toBe(200);
    expect(session.body.data.user.id).toBe(user.id);

    const logout = await api('POST', '/api/auth/logout', { cookie: login.sessionCookie! });
    expect(logout.status).toBe(204);
    expect(logout.headers.get('set-cookie')).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it.each([
    ['a wrong password', 'ana@example.com', 'wrong-password'],
    ['an unknown email', 'nobody@example.com', DEFAULT_PASSWORD],
  ])('rejects %s with the same message', async (_case, email, password) => {
    await createUser({ email: 'ana@example.com' });

    const response = await api('POST', '/api/auth/login', { body: { email, password } });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid email or password.');
    expect(response.sessionCookie).toBeNull();
  });

  it('rejects a missing or tampered session', async () => {
    const user = await createUser();
    const login = await api('POST', '/api/auth/login', { body: { email: user.email, password: DEFAULT_PASSWORD } });
    const tampered = `${login.sessionCookie!.slice(0, -2)}xx`;

    expect((await api('GET', '/api/auth/session')).status).toBe(401);
    expect((await api('GET', '/api/auth/session', { cookie: tampered })).status).toBe(401);
  });

  it('rejects a session once the user is deleted', async () => {
    const user = await createUser();
    const login = await api('POST', '/api/auth/login', { body: { email: user.email, password: DEFAULT_PASSWORD } });

    await prisma.user.delete({ where: { id: user.id } });

    expect((await api('GET', '/api/products', { cookie: login.sessionCookie! })).status).toBe(401);
  });

  it('blocks the sixth failed login from one IP', async () => {
    const user = await createUser();
    const attempt = () =>
      api('POST', '/api/auth/login', { ip: '192.0.2.10', body: { email: user.email, password: 'wrong-password' } });

    for (let i = 0; i < 5; i++) {
      expect((await attempt()).status).toBe(401);
    }

    expect((await attempt()).status).toBe(429);
  });

  it('records logins in the audit log', async () => {
    const user = await createUser();

    await api('POST', '/api/auth/login', { ip: '192.0.2.20', body: { email: user.email, password: 'wrong-password' } });
    await api('POST', '/api/auth/login', { ip: '192.0.2.20', body: { email: user.email, password: DEFAULT_PASSWORD } });

    const entries = await prisma.auditLog.findMany({ orderBy: { createdAt: 'asc' } });
    expect(entries.map(({ action, userId, ipAddress }) => ({ action, userId, ipAddress }))).toEqual([
      { action: 'LOGIN_FAILED', userId: user.id, ipAddress: '192.0.2.20' },
      { action: 'LOGIN_SUCCEEDED', userId: user.id, ipAddress: '192.0.2.20' },
    ]);
  });
});
