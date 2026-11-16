export type UserRole = 'USER' | 'ADMIN';

export type UserDto = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
};

export type UserResponse = {
  data: UserDto;
};
