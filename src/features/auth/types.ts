export type UserRole = 'USER' | 'ADMIN';

export type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type LoginInput = {
  email: string;
  password: string;
}

export type LoginResult = {
  user: AuthUser;
}

export type LoginResponse = {
  data: LoginResult;
}

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
}

export type AuthSession = {
  user: AuthUser;
  expiredAt: string;
}

export type SessionResponse = {
  data: AuthSession
}


