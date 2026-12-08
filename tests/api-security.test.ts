import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../backend/src/app';
import { prisma } from '../backend/src/lib/prisma';
import { createAuthedAgent } from './helpers/testClient';

const hasRealDatabase = Boolean(
  process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('YOUR_PASSWORD')
);

describe.skipIf(!hasRealDatabase)('Suite F: API Security, SQL Injection & Input Validation', () => {
  const app = createApp({ authRateLimitMax: 1000, apiRateLimitMax: 1000 });

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('safely neutralizes SQL injection payloads in auth, document IDs, and audit search', async () => {
    const client = await createAuthedAgent(app);
    const email = `sqli-${Date.now()}@example.com`;
    await client.post('/api/auth/register').send({
      name: 'SQLi Tester',
      email,
      password: 'Password123',
    });

    // SQLi in login email
    await client.refreshCsrf();
    const sqliLogin = await client.post('/api/auth/login').send({
      email: "' OR 1=1 --@example.com",
      password: "' OR '1'='1",
    });
    expect([400, 401]).toContain(sqliLogin.status);

    // SQLi in document ID parameter
    const sqliDoc = await client.get("/api/documents/' OR 1=1;--/view");
    expect(sqliDoc.status).toBe(400);

    // SQLi in audit search query string (parameterized via Prisma)
    const sqliSearch = await client.get(
      "/api/audit/my-activity?search='; DROP TABLE audit_logs;--"
    );
    expect(sqliSearch.status).toBe(200);
    expect(Array.isArray(sqliSearch.body.logs)).toBe(true);
  });
});
