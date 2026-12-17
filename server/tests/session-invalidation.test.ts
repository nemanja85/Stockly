// @vitest-environment node
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const JWT_SECRET = 'test-secret';

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../src/lib/prisma.ts', () => ({ prisma: prismaMock }));

type AuthService = typeof import('../src/features/auth/auth.service.ts');
type Jwt = typeof import('../src/lib/jwt.ts');

let auth: AuthService;
let tokens: Jwt;

beforeAll(async () => {
  vi.stubEnv('JWT_SECRET', JWT_SECRET);
  vi.stubEnv('JWT_EXPIRES_IN', '15m');
  tokens = await import('../src/lib/jwt.ts');
  auth = await import('../src/features/auth/auth.service.ts');
});

beforeEach(() => {
  vi.clearAllMocks();
});

const sessionUser = { id: 'user-1', name: 'Ana', email: 'ana@example.com', role: 'USER' as const };

describe('access token', () => {
  it('carries the token version', () => {
    const token = tokens.signAccessToken({ sub: 'user-1', role: 'USER', tokenVersion: 3 });

    expect(tokens.verifyAccessToken(token).tokenVersion).toBe(3);
  });

  it('rejects a token issued without a token version', () => {
    const legacyToken = jwt.sign({ sub: 'user-1', role: 'USER' }, JWT_SECRET, { expiresIn: '15m' });

    expect(() => tokens.verifyAccessToken(legacyToken)).toThrow('Invalid access token payload');
  });
});

describe('validateSession', () => {
  it('accepts a token whose version matches the user', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...sessionUser, tokenVersion: 2 });
    const token = tokens.signAccessToken({ sub: 'user-1', role: 'USER', tokenVersion: 2 });

    const session = await auth.validateSession(token);

    expect(session.user).toEqual(sessionUser);
  });

  it('rejects a token issued before the version was incremented', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ ...sessionUser, tokenVersion: 3 });
    const staleToken = tokens.signAccessToken({ sub: 'user-1', role: 'USER', tokenVersion: 2 });

    await expect(auth.validateSession(staleToken)).rejects.toMatchObject({ status: 401 });
  });
});

describe('changePassword', () => {
  const currentPassword = 'old-password-1';

  beforeEach(async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      ...sessionUser,
      passwordHash: await bcrypt.hash(currentPassword, 4),
      tokenVersion: 2,
    });
    prismaMock.user.update.mockImplementation(async ({ data }) => ({
      ...sessionUser,
      passwordHash: data.passwordHash,
      tokenVersion: 3,
    }));
  });

  it('increments the token version and returns a token for the new version', async () => {
    const before = Date.now();

    const { accessToken } = await auth.changePassword('user-1', {
      currentPassword,
      newPassword: 'new-password-2',
    });

    const { data } = prismaMock.user.update.mock.calls[0][0];
    expect(data.tokenVersion).toEqual({ increment: 1 });
    expect(data.passwordChangedAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(await bcrypt.compare('new-password-2', data.passwordHash)).toBe(true);
    expect(tokens.verifyAccessToken(accessToken).tokenVersion).toBe(3);
  });

  it('rejects a wrong current password without changing anything', async () => {
    await expect(
      auth.changePassword('user-1', { currentPassword: 'wrong-password', newPassword: 'new-password-2' }),
    ).rejects.toMatchObject({ status: 400 });

    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});
