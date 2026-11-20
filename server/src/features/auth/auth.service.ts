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

export async function validateSession(token: string) {
  let userId: string;
  let expiresAt: number;

  try {
    const payload = verifyAccessToken(token);

    userId = payload.sub;
    expiresAt = payload.exp;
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
    },
  });

  if (!user) {
    throw ApiError.unauthorized('Invalid or expired session.');
  }

  return {
    user,
    expiresAt: new Date(expiresAt * 1_000).toISOString(),
  };
}
