import bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
}));
const sendMailMock = vi.hoisted(() => vi.fn());

vi.mock('../../src/lib/prisma.ts', () => ({ prisma: prismaMock }));
vi.mock('../../src/lib/mailer.ts', () => ({ sendMail: sendMailMock }));

type Service = typeof import('../../src/features/users/email-change.service.ts');
let service: Service;

const password = 'current-pass-1';
let passwordHash: string;

beforeAll(async () => {
  vi.stubEnv('CLIENT_ORIGIN', 'http://localhost:5173');
  passwordHash = await bcrypt.hash(password, 4);
  service = await import('../../src/features/users/email-change.service.ts');
});

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function buildUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    name: 'Ana',
    email: 'ana@example.com',
    passwordHash,
    role: 'USER',
    pendingEmail: null,
    emailChangeTokenHash: null,
    emailChangeExpiresAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function usersBy(lookup: { id?: object; email?: object | null; pendingEmail?: object | null }) {
  prismaMock.user.findUnique.mockImplementation(async ({ where }) => {
    if ('id' in where) return lookup.id ?? null;
    if ('email' in where) return lookup.email ?? null;
    if ('pendingEmail' in where) return lookup.pendingEmail ?? null;
    return null;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  sendMailMock.mockResolvedValue(undefined);
  prismaMock.user.update.mockImplementation(async ({ data }) => buildUser(data));
});

describe('requestEmailChange', () => {
  const input = { currentPassword: password, newEmail: 'new@example.com' };

  it('stores the pending email with a hashed token valid for one hour', async () => {
    usersBy({ id: buildUser() });
    const before = Date.now();

    const result = await service.requestEmailChange('user-1', input);

    const { data } = prismaMock.user.update.mock.calls[0][0];
    expect(data.pendingEmail).toBe('new@example.com');
    expect(data.emailChangeExpiresAt.getTime() - before).toBeGreaterThanOrEqual(60 * 60 * 1000 - 50);
    expect(data.emailChangeExpiresAt.getTime() - before).toBeLessThanOrEqual(60 * 60 * 1000 + 1000);
    expect(result).toEqual({ pendingEmail: 'new@example.com', expiresAt: data.emailChangeExpiresAt });

    const confirmation = sendMailMock.mock.calls.find(([mail]) => mail.to === 'new@example.com')![0];
    const token = new URL(confirmation.text.match(/https?:\/\/\S+/)![0]).searchParams.get('token')!;
    expect(data.emailChangeTokenHash).toBe(sha256(token));
    expect(data.emailChangeTokenHash).not.toBe(token);
  });

  it('emails a confirmation link to the new address and a notice to the old one', async () => {
    usersBy({ id: buildUser() });

    await service.requestEmailChange('user-1', input);

    const recipients = sendMailMock.mock.calls.map(([mail]) => [mail.to, mail.subject]);
    expect(recipients).toEqual(
      expect.arrayContaining([
        ['new@example.com', 'Confirm your new Stockly email'],
        ['ana@example.com', 'Your Stockly email is being changed'],
      ]),
    );
    const confirmation = sendMailMock.mock.calls.find(([mail]) => mail.to === 'new@example.com')![0];
    expect(confirmation.text).toContain('http://localhost:5173/confirm-email?token=');
  });

  it('returns 401 for a wrong current password', async () => {
    usersBy({ id: buildUser() });

    await expect(
      service.requestEmailChange('user-1', { ...input, currentPassword: 'wrong-pass' }),
    ).rejects.toMatchObject({ status: 401 });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('rejects the current email', async () => {
    usersBy({ id: buildUser() });

    await expect(
      service.requestEmailChange('user-1', { ...input, newEmail: 'ana@example.com' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('returns 409 when another account uses the email', async () => {
    usersBy({ id: buildUser(), email: buildUser({ id: 'user-2', email: 'new@example.com' }) });

    await expect(service.requestEmailChange('user-1', input)).rejects.toMatchObject({ status: 409 });
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('returns 409 when another account is still confirming the email', async () => {
    usersBy({
      id: buildUser(),
      pendingEmail: buildUser({ id: 'user-2', pendingEmail: 'new@example.com', emailChangeExpiresAt: new Date(Date.now() + 60_000) }),
    });

    await expect(service.requestEmailChange('user-1', input)).rejects.toMatchObject({ status: 409 });
  });

  it("releases another account's expired claim on the email", async () => {
    usersBy({
      id: buildUser(),
      pendingEmail: buildUser({ id: 'user-2', pendingEmail: 'new@example.com', emailChangeExpiresAt: new Date(Date.now() - 1) }),
    });

    await service.requestEmailChange('user-1', input);

    expect(prismaMock.user.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'user-2', pendingEmail: 'new@example.com' } }),
    );
  });
});

describe('confirmEmailChange', () => {
  const token = 'valid-token';

  function pendingUser(expiresInMs: number) {
    return buildUser({
      pendingEmail: 'new@example.com',
      emailChangeTokenHash: sha256(token),
      emailChangeExpiresAt: new Date(Date.now() + expiresInMs),
    });
  }

  it('activates the new email and clears the pending fields', async () => {
    usersBy({ id: pendingUser(60_000) });

    const user = await service.confirmEmailChange('user-1', { token });

    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1', emailChangeTokenHash: sha256(token) },
      data: { email: 'new@example.com', pendingEmail: null, emailChangeTokenHash: null, emailChangeExpiresAt: null },
    });
    expect(user.email).toBe('new@example.com');
  });

  it('rejects a wrong token', async () => {
    usersBy({ id: pendingUser(60_000) });

    await expect(service.confirmEmailChange('user-1', { token: 'other-token' })).rejects.toMatchObject({ status: 400 });
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('rejects an expired token and clears the pending change', async () => {
    usersBy({ id: pendingUser(-1) });

    await expect(service.confirmEmailChange('user-1', { token })).rejects.toMatchObject({ status: 400 });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { pendingEmail: null, emailChangeTokenHash: null, emailChangeExpiresAt: null },
    });
  });

  it('rejects when nothing is pending', async () => {
    usersBy({ id: buildUser() });

    await expect(service.confirmEmailChange('user-1', { token })).rejects.toMatchObject({ status: 400 });
  });
});
