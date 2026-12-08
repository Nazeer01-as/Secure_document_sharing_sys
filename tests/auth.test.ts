import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../backend/src/app';
import { prisma } from '../backend/src/lib/prisma';
import { sha256Hex } from '../backend/src/utils/crypto';
import { createAuthedAgent } from './helpers/testClient';

const hasRealDatabase = Boolean(
  process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('YOUR_PASSWORD')
);

describe.skipIf(!hasRealDatabase)('Suite A: Authentication & Session Security', () => {
  const app = createApp({ authRateLimitMax: 1000, apiRateLimitMax: 1000 });

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    // Clean sessions, permissions, documents, users — audit_logs cannot be deleted by trigger;
    // tests assert specific user/action counts rather than truncating audit_logs.
    await prisma.session.deleteMany();
    await prisma.documentPermission.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects registration or login without a valid CSRF token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'No CSRF User',
      email: `nocsrf-${Date.now()}@example.com`,
      password: 'Password123',
    });
    expect(res.status).toBe(403);
  });

  it('registers a new user, hashes password with bcrypt, sets HttpOnly session cookie, and logs REGISTER', async () => {
    const client = await createAuthedAgent(app);
    const email = `alice-${Date.now()}@example.com`;

    const res = await client.post('/api/auth/register').send({
      name: 'Alice Security',
      email,
      password: 'StrongPassword1',
      role: 'ADMIN', // Attempted mass-assignment must be ignored
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.role).toBe('USER');
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookieHeader = res.headers['set-cookie']?.join(';') ?? '';
    expect(setCookieHeader).toContain('tv_session=');
    expect(setCookieHeader).toContain('HttpOnly');

    const dbUser = await prisma.user.findUnique({ where: { email } });
    expect(dbUser).not.toBeNull();
    expect(dbUser!.passwordHash.startsWith('$2b$')).toBe(true);
    expect(dbUser!.role).toBe('USER');

    const auditCount = await prisma.auditLog.count({
      where: { actorId: dbUser!.id, action: 'REGISTER' },
    });
    expect(auditCount).toBe(1);
  });

  it('logs in with valid credentials, rejects invalid password, and enforces /api/auth/me', async () => {
    const client = await createAuthedAgent(app);
    const email = `bob-${Date.now()}@example.com`;
    await client.post('/api/auth/register').send({
      name: 'Bob User',
      email,
      password: 'StrongPassword1',
    });

    // Logout first
    await client.refreshCsrf();
    const logoutRes = await client.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    // Unauthenticated /me must fail
    const unauthMe = await client.get('/api/auth/me');
    expect(unauthMe.status).toBe(401);

    // Invalid password must return 401
    await client.refreshCsrf();
    const badLogin = await client.post('/api/auth/login').send({
      email,
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    // Valid login must succeed and log LOGIN
    const goodLogin = await client.post('/api/auth/login').send({
      email,
      password: 'StrongPassword1',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.user.email).toBe(email);

    const meRes = await client.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe(email);

    const dbUser = await prisma.user.findUnique({ where: { email } });
    const loginAuditCount = await prisma.auditLog.count({
      where: { actorId: dbUser!.id, action: 'LOGIN' },
    });
    expect(loginAuditCount).toBe(1);
  });

  it('rejects expired sessions', async () => {
    const client = await createAuthedAgent(app);
    const email = `expired-${Date.now()}@example.com`;
    const regRes = await client.post('/api/auth/register').send({
      name: 'Expired User',
      email,
      password: 'StrongPassword1',
    });
    expect(regRes.status).toBe(201);

    // Force session expiration in DB
    await prisma.session.updateMany({
      where: { userId: regRes.body.user.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const meRes = await client.get('/api/auth/me');
    expect(meRes.status).toBe(401);
  });

  it('rejects forged or unknown session cookies', async () => {
    const forgedToken = sha256Hex('forged-session');
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`tv_session=${forgedToken}`]);
    expect(res.status).toBe(401);
  });
});
