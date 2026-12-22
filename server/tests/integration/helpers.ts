import bcrypt from 'bcrypt';

import { sessionCookieName } from '../../src/config/session.ts';
import { signAccessToken } from '../../src/lib/jwt.ts';
import { prisma } from '../../src/lib/prisma.ts';
import { getBaseUrl } from './setup/server.ts';

export const CLIENT_ORIGIN = 'http://localhost:5173';
export const DEFAULT_PASSWORD = 'pass-word-1';

let ipCounter = 0;

/** A different client IP for each request, unless the test picks one. */
function nextIp(): string {
  ipCounter += 1;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}

type RequestOptions = {
  body?: unknown;
  cookie?: string;
  ip?: string;
  origin?: string | null;
  rawBody?: string;
};

// Tests read whatever JSON an endpoint returns, so bodies are loosely typed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ApiResponse<T = any> = {
  status: number;
  body: T;
  headers: Headers;
  /** The session cookie the response set, ready to send back. */
  sessionCookie: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(
  method: string,
  path: string,
  { body, cookie, ip = nextIp(), origin = CLIENT_ORIGIN, rawBody }: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    'X-Forwarded-For': ip,
    'User-Agent': 'integration-test',
  };

  if (origin) headers.Origin = origin;
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined || rawBody !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${getBaseUrl()}${path}`, {
    method,
    headers,
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });

  const text = await response.text();
  const setCookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith(`${sessionCookieName}=`));

  return {
    status: response.status,
    body: text ? JSON.parse(text) : undefined,
    headers: response.headers,
    sessionCookie: setCookie ? setCookie.split(';')[0] : null,
  };
}

const hashes = new Map<string, Promise<string>>();

function hashPassword(password: string): Promise<string> {
  if (!hashes.has(password)) {
    hashes.set(password, bcrypt.hash(password, 4));
  }

  return hashes.get(password)!;
}

let userCounter = 0;

export async function createUser(
  overrides: { email?: string; name?: string; role?: 'USER' | 'ADMIN'; password?: string } = {},
) {
  userCounter += 1;
  const { password = DEFAULT_PASSWORD, ...rest } = overrides;

  return prisma.user.create({
    data: {
      name: `User ${userCounter}`,
      email: `user${userCounter}@example.com`,
      role: 'USER',
      ...rest,
      passwordHash: await hashPassword(password),
    },
  });
}

/** A session cookie for the user, signed like the login endpoint does. */
export function sessionFor(user: { id: string; role: string; tokenVersion: number }): string {
  return `${sessionCookieName}=${signAccessToken({ sub: user.id, role: user.role, tokenVersion: user.tokenVersion })}`;
}

let productCounter = 0;

export async function createProduct(
  overrides: Partial<{
    name: string;
    sku: string;
    category: string;
    price: number;
    quantity: number;
    lowStockThreshold: number;
    createdAt: Date;
  }> = {},
) {
  productCounter += 1;

  return prisma.product.create({
    data: {
      name: `Product ${productCounter}`,
      sku: `SKU-${productCounter}`,
      category: 'General',
      price: 10,
      quantity: 10,
      lowStockThreshold: 3,
      ...overrides,
    },
  });
}

export { prisma };
