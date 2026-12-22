// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getTestDatabaseUrl } from '../integration/setup/test-database.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getTestDatabaseUrl', () => {
  it('accepts a database whose name ends in _test', () => {
    const url = 'postgresql://user@localhost:5432/stockly_test?schema=public';
    vi.stubEnv('TEST_DATABASE_URL', url);

    expect(getTestDatabaseUrl()).toBe(url);
  });

  it.each([
    'postgresql://user@localhost:5432/stockly?schema=public',
    'postgresql://user@localhost:5432/stockly_test_copy',
    'postgresql://user@localhost:5432/test',
  ])('refuses %s, because the tests empty every table', (url) => {
    vi.stubEnv('TEST_DATABASE_URL', url);

    expect(() => getTestDatabaseUrl()).toThrow('must end in "_test"');
  });

  it('explains what to set when the variable is missing', () => {
    vi.stubEnv('TEST_DATABASE_URL', '');

    expect(() => getTestDatabaseUrl()).toThrow('Integration tests need TEST_DATABASE_URL');
  });
});
