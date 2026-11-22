export type AppRole = 'ADMIN' | 'USER';

export type Permission =
  | 'products:read'
  | 'products:create'
  | 'products:update'
  | 'products:delete'
  | 'stock:read'
  | 'stock:adjust'
  | 'users:manage';

export const rolePermissions: Record<AppRole, readonly Permission[]> = {
  ADMIN: [
    'products:read',
    'products:create',
    'products:update',
    'products:delete',
    'stock:read',
    'stock:adjust',
    'users:manage',
  ],

  USER: [
    'products:read',
    'stock:read',
    'stock:adjust',
  ],
};

export function hasPermission(
  role: unknown,
  permission: Permission,
): boolean {
  if (role !== 'ADMIN' && role !== 'USER') {
    return false;
  }

  return rolePermissions[role].includes(permission);
}
