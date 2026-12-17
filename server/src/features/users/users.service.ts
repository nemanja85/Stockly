import bcrypt from 'bcrypt';

import { ApiError } from '../../lib/api-error.ts';
import { prisma } from '../../lib/prisma.ts';
import type { UserDto } from './types.ts';
import type { CreateUserInput } from './validation.ts';

export const BCRYPT_SALT_ROUNDS = 10;

export async function createUserRecord(
  input: CreateUserInput,
): Promise<UserDto> {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (existingUser) {
    throw ApiError.conflict('A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(
    input.password,
    BCRYPT_SALT_ROUNDS,
  );

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
    },
  });

  return serializeUser(user);
}

function serializeUser(user: {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
}): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
