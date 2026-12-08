import path from 'node:path';
import dotenv from 'dotenv';
import { defineConfig } from 'vitest/config';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Provide isolated test-only fallback secrets when running unit tests without .env
if (!process.env.SESSION_SECRET) {
  process.env.SESSION_SECRET = 'test-only-session-secret-minimum-32-characters-long';
}
if (!process.env.CSRF_SECRET) {
  process.env.CSRF_SECRET = 'test-only-csrf-secret-minimum-32-characters-long';
}
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres:YOUR_PASSWORD@localhost:5432/trustvault?schema=public';
}

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['src/**/*.test.ts', '../tests/**/*.test.ts'],
    testTimeout: 20000,
    hookTimeout: 20000,
    fileParallelism: false,
  },
});
