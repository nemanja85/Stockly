import { execFileSync } from 'node:child_process';

import { getTestDatabaseUrl } from './test-database.ts';

export default function setup(): void {
  const databaseUrl = getTestDatabaseUrl();

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
  });
}
