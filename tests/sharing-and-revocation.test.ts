import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../backend/src/app';
import { prisma } from '../backend/src/lib/prisma';
import { InMemoryStorageService } from '../backend/src/services/storage.service';
import { createAuthedAgent } from './helpers/testClient';

const hasRealDatabase = Boolean(
  process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('YOUR_PASSWORD')
);

describe.skipIf(!hasRealDatabase)('Suites C & D: Sharing Permissions (G3) & Immediate Revocation (G2)', () => {
  const storage = new InMemoryStorageService();
  const app = createApp({ authRateLimitMax: 1000, apiRateLimitMax: 1000, storageService: storage });

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('enforces VIEW vs DOWNLOAD permissions, prevents duplicates/unauthorized shares, and revokes immediately', async () => {
    const owner = await createAuthedAgent(app);
    const viewer = await createAuthedAgent(app);
    const downloader = await createAuthedAgent(app);
    const outsider = await createAuthedAgent(app);

    const suffix = Date.now();
    const ownerEmail = `share-owner-${suffix}@example.com`;
    const viewerEmail = `share-viewer-${suffix}@example.com`;
    const downloaderEmail = `share-downloader-${suffix}@example.com`;
    const outsiderEmail = `share-outsider-${suffix}@example.com`;

    await owner.post('/api/auth/register').send({ name: 'Owner', email: ownerEmail, password: 'Password123' });
    const viewerReg = await viewer.post('/api/auth/register').send({ name: 'Viewer', email: viewerEmail, password: 'Password123' });
    await downloader.post('/api/auth/register').send({ name: 'Downloader', email: downloaderEmail, password: 'Password123' });
    await outsider.post('/api/auth/register').send({ name: 'Outsider', email: outsiderEmail, password: 'Password123' });

    const viewerId = viewerReg.body.user.id as string;

    await owner.refreshCsrf();
    const uploadRes = await owner
      .post('/api/documents/upload')
      .attach('file', Buffer.from('%PDF-1.7\nTopSecretReport'), {
        filename: 'board-report.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadRes.status).toBe(201);
    const docId = uploadRes.body.document.id as string;

    // Self-share blocked
    await owner.refreshCsrf();
    const selfShare = await owner.post(`/api/documents/${docId}/share`).send({
      recipientEmail: ownerEmail,
      permissionLevel: 'VIEW',
    });
    expect(selfShare.status).toBe(400);

    // Non-owner share blocked (G4)
    await outsider.refreshCsrf();
    const nonOwnerShare = await outsider.post(`/api/documents/${docId}/share`).send({
      recipientEmail: outsiderEmail,
      permissionLevel: 'DOWNLOAD',
    });
    expect(nonOwnerShare.status).toBe(403);

    // Grant VIEW to viewer
    await owner.refreshCsrf();
    const shareView = await owner.post(`/api/documents/${docId}/share`).send({
      recipientEmail: viewerEmail,
      permissionLevel: 'VIEW',
    });
    expect(shareView.status).toBe(201);

    // Duplicate active share rejected (409)
    const dupShare = await owner.post(`/api/documents/${docId}/share`).send({
      recipientEmail: viewerEmail,
      permissionLevel: 'DOWNLOAD',
    });
    expect(dupShare.status).toBe(409);

    // Grant DOWNLOAD to downloader
    const shareDownload = await owner.post(`/api/documents/${docId}/share`).send({
      recipientEmail: downloaderEmail,
      permissionLevel: 'DOWNLOAD',
    });
    expect(shareDownload.status).toBe(201);

    // Matrix G3: VIEW recipient can view, CANNOT download
    expect((await viewer.get(`/api/documents/${docId}/view`)).status).toBe(200);
    expect((await viewer.get(`/api/documents/${docId}/download`)).status).toBe(403);

    // Matrix G3: DOWNLOAD recipient can view AND download
    expect((await downloader.get(`/api/documents/${docId}/view`)).status).toBe(200);
    expect((await downloader.get(`/api/documents/${docId}/download`)).status).toBe(200);

    // Matrix G3: Outsider can neither view nor download
    expect((await outsider.get(`/api/documents/${docId}/view`)).status).toBe(403);
    expect((await outsider.get(`/api/documents/${docId}/download`)).status).toBe(403);

    // Viewer cannot revoke downloader
    await viewer.refreshCsrf();
    expect((await viewer.delete(`/api/documents/${docId}/share/${viewerId}`)).status).toBe(403);

    // G2: Immediate revocation by owner
    await owner.refreshCsrf();
    const revokeRes = await owner.delete(`/api/documents/${docId}/share/${viewerId}`);
    expect(revokeRes.status).toBe(200);

    // Subsequent requests by revoked user MUST fail immediately
    expect((await viewer.get(`/api/documents/${docId}`)).status).toBe(403);
    expect((await viewer.get(`/api/documents/${docId}/view`)).status).toBe(403);
    expect((await viewer.get(`/api/documents/${docId}/download`)).status).toBe(403);

    const sharedList = await viewer.get('/api/documents/shared');
    expect(sharedList.status).toBe(200);
    expect(sharedList.body.documents.some((s: { document: { id: string } }) => s.document.id === docId)).toBe(false);

    // Re-sharing with previously revoked user works while preserving revocation history
    const reshareRes = await owner.post(`/api/documents/${docId}/share`).send({
      recipientEmail: viewerEmail,
      permissionLevel: 'DOWNLOAD',
    });
    expect(reshareRes.status).toBe(201);
    expect((await viewer.get(`/api/documents/${docId}/download`)).status).toBe(200);
  });
});
