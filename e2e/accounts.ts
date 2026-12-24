import { createHash, randomUUID } from 'node:crypto';

import bcrypt from 'bcrypt';
import pg from 'pg';

import { expect, type APIRequestContext } from '@playwright/test';

export const apiUrl = 'http://localhost:3000/api';
// The API rejects state-changing requests that don't come from the client origin.
export const headers = { Origin: 'http://localhost:5173' };

export type TestAccount = { id: string; name: string; email: string; password: string };

let pool: pg.Pool | undefined;

function db(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL must be set (in .env.server) for the account tests');
  }

  pool ??= new pg.Pool({ connectionString, max: 2 });
  return pool;
}

export function uniqueEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

/**
 * Creates a user straight in the database. The account tests change the password and
 * email, which would sign the shared e2e account out of every other test, and going
 * through sign-up would soon hit its hourly rate limit.
 */
export async function createAccount(): Promise<TestAccount> {
  const account = {
    id: randomUUID(),
    name: 'E2E Account',
    email: uniqueEmail('account'),
    password: 'Original-pass-123',
  };

  await db().query(
    `INSERT INTO users (id, name, email, "passwordHash", role, "updatedAt")
     VALUES ($1, $2, $3, $4, 'USER', now())`,
    [account.id, account.name, account.email, await bcrypt.hash(account.password, 10)],
  );

  return account;
}

export async function deleteAccount(id: string): Promise<void> {
  await db().query('DELETE FROM users WHERE id = $1', [id]);
}

/**
 * The confirmation link only exists in the email, so this swaps the stored token hash
 * for one whose token the test knows. It only matches if the request stored the
 * pending email, so it also checks that the request reached the database.
 */
export async function issueEmailChangeToken(userId: string, pendingEmail: string): Promise<string> {
  const token = randomUUID();
  const result = await db().query(
    `UPDATE users SET "emailChangeTokenHash" = $1
     WHERE id = $2 AND "pendingEmail" = $3`,
    [createHash('sha256').update(token).digest('hex'), userId, pendingEmail],
  );

  expect(result.rowCount, `no pending email change to ${pendingEmail}`).toBe(1);
  return token;
}

/** Logs in through the API. The session cookie is shared by every page of the request's context. */
export async function logIn(request: APIRequestContext, email: string, password: string) {
  const response = await request.post(`${apiUrl}/auth/login`, { headers, data: { email, password } });
  expect(response.status(), `log in as ${email}: ${await response.text()}`).toBe(200);
}

export async function closeDatabase(): Promise<void> {
  await pool?.end();
  pool = undefined;
}
