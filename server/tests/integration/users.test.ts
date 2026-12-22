import { describe, expect, it } from 'vitest';

import { api, createUser, DEFAULT_PASSWORD, prisma, sessionFor } from './helpers.ts';
import { outbox } from './setup/outbox.ts';

function confirmationToken(): string {
  const mail = outbox.find((message) => message.subject === 'Confirm your new Stockly email');
  return new URL(mail!.text.match(/https?:\/\/\S+/)![0]).searchParams.get('token')!;
}

describe('sign-up', () => {
  it('creates a user with a hashed password and never returns it', async () => {
    const response = await api('POST', '/api/users', {
      body: { name: 'Ana', email: 'Ana@Example.com', password: DEFAULT_PASSWORD },
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ name: 'Ana', email: 'ana@example.com', role: 'USER' });
    expect(JSON.stringify(response.body)).not.toMatch(/password/i);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: 'ana@example.com' } });
    expect(stored.passwordHash).not.toBe(DEFAULT_PASSWORD);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects an email that is already registered', async () => {
    await createUser({ email: 'ana@example.com' });

    const response = await api('POST', '/api/users', {
      body: { name: 'Ana', email: 'ana@example.com', password: DEFAULT_PASSWORD },
    });

    expect(response.status).toBe(409);
  });

  it('returns field errors for invalid input', async () => {
    const response = await api('POST', '/api/users', { body: { name: '', email: 'nope', password: 'short' } });

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((detail: { path: string }) => detail.path).sort()).toEqual([
      'email',
      'name',
      'password',
    ]);
  });
});

describe('password change', () => {
  it('changes the password, revokes other sessions and keeps this one', async () => {
    const user = await createUser();
    const otherSession = sessionFor(user);

    const response = await api('PATCH', '/api/users/me/password', {
      cookie: sessionFor(user),
      body: { currentPassword: DEFAULT_PASSWORD, newPassword: 'pass-word-2' },
    });

    expect(response.status).toBe(204);
    expect((await api('GET', '/api/auth/session', { cookie: otherSession })).status).toBe(401);
    expect((await api('GET', '/api/auth/session', { cookie: response.sessionCookie! })).status).toBe(200);

    const oldLogin = await api('POST', '/api/auth/login', { body: { email: user.email, password: DEFAULT_PASSWORD } });
    const newLogin = await api('POST', '/api/auth/login', { body: { email: user.email, password: 'pass-word-2' } });
    expect([oldLogin.status, newLogin.status]).toEqual([401, 200]);

    expect(outbox.map((mail) => [mail.to, mail.subject])).toEqual([[user.email, 'Your Stockly password was changed']]);

    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.tokenVersion).toBe(1);
    expect(stored.passwordChangedAt).toBeInstanceOf(Date);
  });

  it('returns 401 for a wrong current password and changes nothing', async () => {
    const user = await createUser();

    const response = await api('PATCH', '/api/users/me/password', {
      cookie: sessionFor(user),
      body: { currentPassword: 'wrong-password', newPassword: 'pass-word-2' },
    });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Current password is incorrect.');
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).tokenVersion).toBe(0);
    expect(outbox).toEqual([]);
  });
});

describe('email change', () => {
  it('requests, confirms and lets the user log in with the new email', async () => {
    const user = await createUser({ email: 'ana@example.com' });
    const cookie = sessionFor(user);

    const request = await api('POST', '/api/users/me/email', {
      cookie,
      body: { newEmail: 'New@Example.com', currentPassword: DEFAULT_PASSWORD },
    });

    expect(request.status).toBe(202);
    expect(request.body.data.pendingEmail).toBe('new@example.com');
    expect(outbox.map((mail) => mail.to).sort()).toEqual(['ana@example.com', 'new@example.com']);

    const pending = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(pending.email).toBe('ana@example.com');
    expect(pending.emailChangeTokenHash).not.toBe(confirmationToken());

    const confirm = await api('POST', '/api/users/me/email/confirm', { cookie, body: { token: confirmationToken() } });
    expect(confirm.status).toBe(200);
    expect(confirm.body.data.email).toBe('new@example.com');

    const login = await api('POST', '/api/auth/login', { body: { email: 'new@example.com', password: DEFAULT_PASSWORD } });
    expect(login.status).toBe(200);
  });

  it('accepts a token only once, even when confirmed twice at the same time', async () => {
    const user = await createUser();
    const cookie = sessionFor(user);
    await api('POST', '/api/users/me/email', {
      cookie,
      body: { newEmail: 'new@example.com', currentPassword: DEFAULT_PASSWORD },
    });
    const token = confirmationToken();

    const results = await Promise.all(
      [1, 2].map(() => api('POST', '/api/users/me/email/confirm', { cookie, body: { token } })),
    );

    expect(results.map((result) => result.status).sort()).toEqual([200, 400]);
  });

  it("refuses a token from another user's request", async () => {
    const ana = await createUser();
    const bo = await createUser();
    await api('POST', '/api/users/me/email', {
      cookie: sessionFor(ana),
      body: { newEmail: 'new@example.com', currentPassword: DEFAULT_PASSWORD },
    });

    const response = await api('POST', '/api/users/me/email/confirm', {
      cookie: sessionFor(bo),
      body: { token: confirmationToken() },
    });

    expect(response.status).toBe(400);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: ana.id } })).pendingEmail).toBe('new@example.com');
  });

  it('refuses an expired token and clears the pending change', async () => {
    const user = await createUser();
    const cookie = sessionFor(user);
    await api('POST', '/api/users/me/email', {
      cookie,
      body: { newEmail: 'new@example.com', currentPassword: DEFAULT_PASSWORD },
    });
    await prisma.user.update({ where: { id: user.id }, data: { emailChangeExpiresAt: new Date(Date.now() - 1000) } });

    const response = await api('POST', '/api/users/me/email/confirm', { cookie, body: { token: confirmationToken() } });

    expect(response.status).toBe(400);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).pendingEmail).toBeNull();
  });

  it.each([
    ['registered to another account', async () => createUser({ email: 'taken@example.com' })],
    [
      'still being confirmed by another account',
      async () => {
        const other = await createUser();
        await prisma.user.update({
          where: { id: other.id },
          data: { pendingEmail: 'taken@example.com', emailChangeExpiresAt: new Date(Date.now() + 60_000) },
        });
      },
    ],
  ])('returns 409 for an email %s', async (_case, arrange) => {
    await arrange();
    const user = await createUser();

    const response = await api('POST', '/api/users/me/email', {
      cookie: sessionFor(user),
      body: { newEmail: 'taken@example.com', currentPassword: DEFAULT_PASSWORD },
    });

    expect(response.status).toBe(409);
    expect(outbox).toEqual([]);
  });

  it('returns 409 when the email is registered between request and confirmation', async () => {
    const user = await createUser();
    const cookie = sessionFor(user);
    await api('POST', '/api/users/me/email', {
      cookie,
      body: { newEmail: 'new@example.com', currentPassword: DEFAULT_PASSWORD },
    });
    await createUser({ email: 'new@example.com' });

    const response = await api('POST', '/api/users/me/email/confirm', { cookie, body: { token: confirmationToken() } });

    expect(response.status).toBe(409);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).email).not.toBe('new@example.com');
  });
});
