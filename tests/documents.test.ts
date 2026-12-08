import crypto from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../backend/src/app';
import { prisma } from '../backend/src/lib/prisma';
import { InMemoryStorageService } from '../backend/src/services/storage.service';
import { createAuthedAgent } from './helpers/testClient';

const hasRealDatabase = Boolean(
  process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('YOUR_PASSWORD')
);

describe.skipIf(!hasRealDatabase)('Suite B: Document Ownership, Private Default & IDOR Defense (G1, G4)', () => {
  const storage = new InMemoryStorageService();
  const app = createApp({ authRateLimitMax: 1000, apiRateLimitMax: 1000, storageService: storage });

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('enforces private-by-default uploads, hides storageKey, blocks IDOR & non-owner delete', async () => {
    const owner = await createAuthedAgent(app);
    const attacker = await createAuthedAgent(app);

    await owner.post('/api/auth/register').send({
      name: 'Owner User',
      email: `owner-${Date.now()}@example.com`,
      password: 'Password123',
    });

    await attacker.post('/api/auth/register').send({
      name: 'Attacker User',
      email: `attacker-${Date.now()}@example.com`,
      password: 'Password123',
    });

    // Unauthenticated upload must fail
    const unauthUpload = await request(app)
      .post('/api/documents/upload')
      .attach('file', Buffer.from('%PDF-1.7\nConfidential'), {
        filename: 'secret.pdf',
        contentType: 'application/pdf',
      });
    expect([401, 403]).toContain(unauthUpload.status);

    // Owner uploads a valid PDF
    await owner.refreshCsrf();
    const uploadRes = await owner
      .post('/api/documents/upload')
      .attach('file', Buffer.from('%PDF-1.7\nConfidential'), {
        filename: 'secret.pdf',
        contentType: 'application/pdf',
      });

    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.document.id as string;
    expect(uploadRes.body.document.storageKey).toBeUndefined();

    // Owner can list, view, and download own document
    const ownedRes = await owner.get('/api/documents/owned');
    expect(ownedRes.status).toBe(200);
    expect(ownedRes.body.documents.some((d: { id: string }) => d.id === docId)).toBe(true);

    const ownerView = await owner.get(`/api/documents/${docId}/view`);
    expect(ownerView.status).toBe(200);
    expect(ownerView.headers['content-disposition']).toContain('inline');
    expect(ownerView.headers['cache-control']).toContain('no-store');

    const ownerDownload = await owner.get(`/api/documents/${docId}/download`);
    expect(ownerDownload.status).toBe(200);
    expect(ownerDownload.headers['content-disposition']).toContain('attachment');

    // Attacker IDOR attempts on unshared document must all fail with 403
    expect((await attacker.get(`/api/documents/${docId}`)).status).toBe(403);
    expect((await attacker.get(`/api/documents/${docId}/view`)).status).toBe(403);
    expect((await attacker.get(`/api/documents/${docId}/download`)).status).toBe(403);
    expect((await attacker.get(`/api/documents/${docId}/permissions`)).status).toBe(403);

    await attacker.refreshCsrf();
    expect((await attacker.delete(`/api/documents/${docId}`)).status).toBe(403);

    // Random non-existent UUID returns 404; malformed ID returns 400
    expect((await attacker.get(`/api/documents/${crypto.randomUUID()}`)).status).toBe(404);
    expect((await attacker.get('/api/documents/not-a-valid-uuid')).status).toBe(400);

    // Owner deletes document -> returns 404 afterwards, audit logs preserved
    await owner.refreshCsrf();
    const delRes = await owner.delete(`/api/documents/${docId}`);
    expect(delRes.status).toBe(200);
    expect((await owner.get(`/api/documents/${docId}`)).status).toBe(404);

    const auditCount = await prisma.auditLog.count({ where: { documentId: docId } });
    expect(auditCount).toBeGreaterThanOrEqual(4); // UPLOAD, VIEW, DOWNLOAD, DELETE
  });
});
