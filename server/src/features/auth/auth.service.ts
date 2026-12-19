import bcrypt from 'bcrypt';

import { ApiError } from '../../lib/api-error.ts';
import { signAccessToken, verifyAccessToken } from '../../lib/jwt.ts';
import { prisma } from '../../lib/prisma.ts';
import type { LoginInput } from './validation.ts';

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  const isPasswordValid = user
    ? await bcrypt.compare(input.password, user.passwordHash)
    : false;

  if (!user || !isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    accessToken,
  };
}

export async function findUserIdByEmail(email: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  return user?.id ?? null;
}

export async function validateSession(token: string) {
  let userId: string;
  let expiresAt: number;
  let tokenVersion: number;

  try {
    const payload = verifyAccessToken(token);

    userId = payload.sub;
    expiresAt = payload.exp;
    tokenVersion = payload.tokenVersion;
  } catch {
    throw ApiError.unauthorized('Invalid or expired session.');
  }

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tokenVersion: true,
    },
  });

  if (!user || user.tokenVersion !== tokenVersion) {
    throw ApiError.unauthorized('Invalid or expired session.');
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    expiresAt: new Date(expiresAt * 1_000).toISOString(),
  };
}
