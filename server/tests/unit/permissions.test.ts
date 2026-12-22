// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { hasPermission, type Permission } from '../../src/config/permissions.ts';

const adminOnly: Permission[] = ['products:create', 'products:update', 'products:delete', 'users:manage'];
const everyone: Permission[] = ['products:read', 'stock:read', 'stock:adjust'];

describe('hasPermission', () => {
  it.each(everyone)('lets both roles %s', (permission) => {
    expect(hasPermission('USER', permission)).toBe(true);
    expect(hasPermission('ADMIN', permission)).toBe(true);
  });

  it.each(adminOnly)('lets only admins %s', (permission) => {
    expect(hasPermission('ADMIN', permission)).toBe(true);
    expect(hasPermission('USER', permission)).toBe(false);
  });

  it.each([undefined, null, '', 'admin', 'SUPERUSER', 1])('denies an unknown role %j', (role) => {
    expect(hasPermission(role, 'products:read')).toBe(false);
  });
});
