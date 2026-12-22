/**
 * Returns TEST_DATABASE_URL after checking it names a database ending in "_test",
 * because every test empties all tables.
 */
export function getTestDatabaseUrl(): string {
  const value = process.env.TEST_DATABASE_URL;

  if (!value) {
    throw new Error(
      'Integration tests need TEST_DATABASE_URL, for example ' +
        'postgresql://user:password@localhost:5432/stockly_test?schema=public',
    );
  }

  const databaseName = new URL(value).pathname.replace(/^\//, '');

  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `TEST_DATABASE_URL points at "${databaseName}". Integration tests empty every table, ` +
        'so the database name must end in "_test".',
    );
  }

  return value;
}
