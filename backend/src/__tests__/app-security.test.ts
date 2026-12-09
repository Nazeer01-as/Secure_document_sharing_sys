import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';

describe('HTTP Security Middleware (Health, CORS, CSRF, Input Validation, Auth Guard)', () => {
  const app = createApp({ authRateLimitMax: 5, apiRateLimitMax: 100 });

  it('returns 200 OK from /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('trustvault-api');
  });

  it('blocks requests from disallowed CORS origins', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-attacker.example.com');
    expect(res.status).toBe(403);
  });

  it('rejects state-changing auth requests without a CSRF cookie/header', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'Password123',
    });
    expect(res.status).toBe(403);
    expect(res.body.error).toContain('CSRF');
  });

  it('rejects weak passwords via Zod validation after valid CSRF check', async () => {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf-token');
    const csrfToken = csrfRes.body.csrfToken as string;

    const res = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'weak',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('rejects unauthenticated requests to /api/auth/me and /api/audit/admin/users with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);

    const adminUsersRes = await request(app).get('/api/audit/admin/users');
    expect(adminUsersRes.status).toBe(401);
  });

  it('rejects state-changing profile and password endpoints without CSRF token', async () => {
    const profileRes = await request(app).patch('/api/auth/profile').send({ name: 'New Name' });
    expect(profileRes.status).toBe(403);

    const pwRes = await request(app)
      .post('/api/auth/change-password')
      .send({ currentPassword: 'old', newPassword: 'NewPassword1' });
    expect(pwRes.status).toBe(403);
  });

  it('enforces rate limiting on authentication endpoints', async () => {
    const rateLimitedApp = createApp({ authRateLimitMax: 2, apiRateLimitMax: 100 });
    const agent = request.agent(rateLimitedApp);
    const csrfRes = await agent.get('/api/auth/csrf-token');
    const csrfToken = csrfRes.body.csrfToken as string;

    await agent.post('/api/auth/login').set('X-CSRF-Token', csrfToken).send({ email: 'bad', password: '' });
    await agent.post('/api/auth/login').set('X-CSRF-Token', csrfToken).send({ email: 'bad', password: '' });
    const third = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'bad', password: '' });

    expect(third.status).toBe(429);
  });
});
