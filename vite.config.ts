import tailwindcss from '@tailwindcss/vite';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    TanStackRouterVite(),
    tailwindcss()
  ],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'client',
          globals: true,
          environment: 'jsdom',
          setupFiles: './src/test/setup.ts',
          css: true,
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [...configDefaults.exclude, 'e2e/**'],
        },
      },
      {
        test: {
          name: 'server',
          environment: 'node',
          include: ['server/tests/unit/**/*.test.ts'],
        },
      },
      {
        // Runs the real API against Postgres. Needs TEST_DATABASE_URL pointing at a *_test database.
        test: {
          name: 'integration',
          environment: 'node',
          include: ['server/tests/integration/**/*.test.ts'],
          globalSetup: './server/tests/integration/setup/global-setup.ts',
          setupFiles: './server/tests/integration/setup/per-file.ts',
          // Test files share one database, so they run one at a time.
          fileParallelism: false,
          testTimeout: 15_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
