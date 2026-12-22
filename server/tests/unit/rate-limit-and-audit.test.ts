// @vitest-environment node
import bcrypt from 'bcrypt';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  auditLog: { create: vi.fn() },
}));

vi.mock('../../src/lib/prisma.ts', () => ({ prisma: prismaMock }));
vi.mock('../../src/lib/mailer.ts', () => ({ sendMail: vi.fn().mockResolvedValue(undefined) }));

const origin = 'http://localhost:5173';
const password = 'current-pass-1';

let server: Server;
let baseUrl: string;
let passwordHash: string;
let signAccessToken: typeof import('../../src/lib/jwt.ts').signAccessToken;

beforeAll(async () => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('DATABASE_URL', 'postgresql://user@127.0.0.1:1/unused');
  vi.stubEnv('CLIENT_ORIGIN', origin);
  vi.stubEnv('CORS_ALLOWED_ORIGINS', origin);
  vi.stubEnv('JWT_SECRET', 'test-secret');
  vi.stubEnv('TRUST_PROXY', '1');

  passwordHash = await bcrypt.hash(password, 4);
  ({ signAccessToken } = await import('../../src/lib/jwt.ts'));
  const { app } = await import('../../src/app.ts');

  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

afterAll(() => {
  server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.auditLog.create.mockResolvedValue({});
  // Every id resolves to its own user; only known@example.com is registered.
  prismaMock.user.findUnique.mockImplementation(async ({ where }) => {
    if (where.id) return buildUser(where.id);
    if (where.email === 'known@example.com') return buildUser('known');
    return null;
  });
  prismaMock.user.update.mockImplementation(async ({ where }) => buildUser(where.id));
  prismaMock.user.create.mockImplementation(async () => buildUser('created'));
});

function buildUser(id: string) {
  return {
    id,
    name: 'Ana',
    email: `${id}@example.com`,
    passwordHash,
    role: 'USER' as const,
    tokenVersion: 0,
    pendingEmail: null,
    emailChangeTokenHash: null,
    emailChangeExpiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Limits are kept in memory for the whole file, so each test uses its own IPs and users.
function send(
  method: string,
  path: string,
  { body = {}, ip, userId }: { body?: unknown; ip: string; userId?: string },
) {
  const headers: Record<string, string> = {
    Origin: origin,
    'Content-Type': 'application/json',
    'User-Agent': 'vitest',
    'X-Forwarded-For': ip,
  };

  if (userId) {
    headers.Cookie = `stockly-session=${signAccessToken({ sub: userId, role: 'USER', tokenVersion: 0 })}`;
  }

  return fetch(`${baseUrl}${path}`, { method, headers, body: JSON.stringify(body) });
}

const auditEntries = () => prismaMock.auditLog.create.mock.calls.map(([{ data }]) => data);

describe('rate limiting', () => {
  it('blocks the sixth failed login from one IP but not another IP', async () => {
    const attempt = (ip: string) =>
      send('POST', '/auth/login', { ip, body: { email: 'known@example.com', password: 'wrong' } });

    for (let i = 0; i < 5; i++) {
      expect((await attempt('10.0.0.1')).status).toBe(401);
    }

    const blocked = await attempt('10.0.0.1');
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({
      error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many login attempts. Please try again later.' },
    });
    expect(blocked.headers.get('retry-after')).toBeTruthy();
    expect((await attempt('10.0.0.2')).status).toBe(401);
  });

  it('records only the first blocked request', async () => {
    for (let i = 0; i < 8; i++) {
      await send('POST', '/auth/login', { ip: '10.0.0.3', body: { email: 'known@example.com', password: 'wrong' } });
    }

    const limited = auditEntries().filter((entry) => entry.action === 'RATE_LIMITED');
    expect(limited).toEqual([expect.objectContaining({ ipAddress: '10.0.0.3', metadata: { limiter: 'login' } })]);
  });

  it('counts password changes per user, whatever IP they come from', async () => {
    const attempt = (userId: string, ip: string) =>
      send('PATCH', '/users/me/password', {
        ip,
        userId,
        body: { currentPassword: 'wrong-pass', newPassword: 'new-password-2' },
      });

    for (let i = 0; i < 5; i++) {
      expect((await attempt('user-a', `10.1.0.${i}`)).status).toBe(401);
    }

    expect((await attempt('user-a', '10.1.0.99')).status).toBe(429);
    expect((await attempt('user-b', '10.1.0.99')).status).toBe(401);
  });

  it('limits email confirmation guesses', async () => {
    const attempt = () =>
      send('POST', '/users/me/email/confirm', { ip: '10.2.0.1', userId: 'user-c', body: { token: 'guess' } });

    for (let i = 0; i < 10; i++) {
      expect((await attempt()).status).toBe(400);
    }

    expect((await attempt()).status).toBe(429);
  });

  it('limits sign-ups per IP, including successful ones', async () => {
    const attempt = (i: number) =>
      send('POST', '/users', { ip: '10.3.0.1', body: { name: 'Ana', email: `new${i}@example.com`, password } });

    for (let i = 0; i < 10; i++) {
      expect((await attempt(i)).status).toBe(201);
    }

    expect((await attempt(10)).status).toBe(429);
  });
});

describe('audit log', () => {
  it('records a successful login with the client details', async () => {
    const response = await send('POST', '/auth/login', {
      ip: '10.4.0.1',
      body: { email: 'known@example.com', password },
    });

    expect(response.status).toBe(200);
    expect(auditEntries()).toEqual([
      expect.objectContaining({
        action: 'LOGIN_SUCCEEDED',
        userId: 'known',
        ipAddress: '10.4.0.1',
        userAgent: 'vitest',
      }),
    ]);
  });

  it('records failed logins for known and unknown emails', async () => {
    for (const email of ['known@example.com', 'nobody@example.com']) {
      await send('POST', '/auth/login', { ip: '10.4.0.2', body: { email, password: 'wrong-secret' } });
    }

    expect(auditEntries()).toEqual([
      expect.objectContaining({
        action: 'LOGIN_FAILED',
        userId: 'known',
        metadata: { email: 'known@example.com', reason: 'Invalid email or password.' },
      }),
      expect.objectContaining({ action: 'LOGIN_FAILED', userId: null }),
    ]);
  });

  it('never stores passwords', async () => {
    const body = { currentPassword: password, newPassword: 'new-password-2' };

    await send('PATCH', '/users/me/password', { ip: '10.4.0.3', userId: 'user-d', body });
    await send('PATCH', '/users/me/password', {
      ip: '10.4.0.3',
      userId: 'user-d',
      body: { ...body, currentPassword: 'wrong-secret' },
    });

    expect(auditEntries().map((entry) => entry.action)).toEqual(['PASSWORD_CHANGED', 'PASSWORD_CHANGE_FAILED']);
    expect(JSON.stringify(auditEntries())).not.toMatch(/current-pass-1|new-password-2|wrong-secret/);
  });

  it('records a logout only for a valid session', async () => {
    expect((await send('POST', '/auth/logout', { ip: '10.4.0.4' })).status).toBe(204);
    expect(auditEntries()).toEqual([]);

    expect((await send('POST', '/auth/logout', { ip: '10.4.0.4', userId: 'user-e' })).status).toBe(204);
    expect(auditEntries()).toEqual([expect.objectContaining({ action: 'LOGOUT', userId: 'user-e' })]);
  });

  it('does not fail the request when the audit write fails', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    prismaMock.auditLog.create.mockRejectedValue(new Error('database down'));

    const response = await send('POST', '/auth/login', {
      ip: '10.4.0.5',
      body: { email: 'known@example.com', password },
    });

    expect(response.status).toBe(200);
    expect(consoleError).toHaveBeenCalledOnce();
    consoleError.mockRestore();
  });
});
