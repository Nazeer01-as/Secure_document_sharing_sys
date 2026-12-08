import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../backend/src/app';
import { prisma } from '../backend/src/lib/prisma';
import { InMemoryStorageService } from '../backend/src/services/storage.service';
import { createAuthedAgent } from './helpers/testClient';

const hasRealDatabase = Boolean(
  process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('YOUR_PASSWORD')
);

describe.skipIf(!hasRealDatabase)('Suite E: Tamper-Evident Append-Only Audit Trail (G5)', () => {
  const storage = new InMemoryStorageService();
  const app = createApp({ authRateLimitMax: 1000, apiRateLimitMax: 1000, storageService: storage });

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('records 1:1 audit entries, enforces access control, blocks DB mutations, and detects hash-chain tampering', async () => {
    const owner = await createAuthedAgent(app);
    const recipient = await createAuthedAgent(app);
    const suffix = Date.now();

    const ownerEmail = `audit-owner-${suffix}@example.com`;
    const recipientEmail = `audit-recipient-${suffix}@example.com`;

    const ownerReg = await owner.post('/api/auth/register').send({
      name: 'Audit Owner',
      email: ownerEmail,
      password: 'Password123',
    });
    const recipientReg = await recipient.post('/api/auth/register').send({
      name: 'Audit Recipient',
      email: recipientEmail,
      password: 'Password123',
    });
    const ownerId = ownerReg.body.user.id as string;
    const recipientId = recipientReg.body.user.id as string;

    // Upload -> Share -> View -> Download -> Revoke
    await owner.refreshCsrf();
    const uploadRes = await owner
      .post('/api/documents/upload')
      .attach('file', Buffer.from('%PDF-1.7\nAuditEvidence'), {
        filename: 'audit-doc.pdf',
        contentType: 'application/pdf',
      });
    const docId = uploadRes.body.document.id as string;

    await owner.post(`/api/documents/${docId}/share`).send({
      recipientEmail,
      permissionLevel: 'DOWNLOAD',
    });
    await recipient.get(`/api/documents/${docId}/view`);
    await recipient.get(`/api/documents/${docId}/download`);
    await owner.delete(`/api/documents/${docId}/share/${recipientId}`);

    // Verify exact 1:1 audit logs for this document
    const docAuditRes = await owner.get(`/api/documents/${docId}/audit?order=asc`);
    expect(docAuditRes.status).toBe(200);
    const actions = docAuditRes.body.logs.map((l: { action: string }) => l.action);
    expect(actions).toEqual(['UPLOAD', 'SHARE', 'VIEW', 'DOWNLOAD', 'REVOKE']);

    // Verify actors & timestamps
    expect(docAuditRes.body.logs[0].actorId).toBe(ownerId);
    expect(docAuditRes.body.logs[2].actorId).toBe(recipientId);
    expect(docAuditRes.body.logs[3].actorId).toBe(recipientId);
    expect(new Date(docAuditRes.body.logs[0].timestamp).getTime()).toBeGreaterThan(0);

    // Unauthorized recipient cannot read document audit trail or admin audit endpoint
    expect((await recipient.get(`/api/documents/${docId}/audit`)).status).toBe(403);
    expect((await recipient.get('/api/audit/admin')).status).toBe(403);

    // Application API does not allow updating or deleting audit records
    await owner.refreshCsrf();
    const targetAuditId = docAuditRes.body.logs[0].id as string;
    expect((await owner.delete(`/api/audit/${targetAuditId}`)).status).toBe(404);

    // Database-level trigger must reject UPDATE and DELETE on audit_logs
    await expect(
      prisma.$executeRaw`UPDATE "audit_logs" SET "action" = 'LOGIN' WHERE "id" = ${targetAuditId}::uuid`
    ).rejects.toThrow(/append-only/i);

    await expect(
      prisma.$executeRaw`DELETE FROM "audit_logs" WHERE "id" = ${targetAuditId}::uuid`
    ).rejects.toThrow(/append-only/i);

    // Verify hash chain passes while untampered
    const validCheck = await owner.get('/api/audit/verify');
    expect(validCheck.status).toBe(200);
    expect(validCheck.body.valid).toBe(true);

    // Simulate privileged DB tampering (temporarily bypass trigger) and prove verify detects it
    const originalRow = await prisma.auditLog.findUniqueOrThrow({
      where: { id: targetAuditId },
    });

    try {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "audit_logs" DISABLE TRIGGER "trg_audit_logs_no_update"`
      );
      await prisma.$executeRaw`UPDATE "audit_logs" SET "metadata" = '{"tampered":true}'::jsonb WHERE "id" = ${targetAuditId}::uuid`;
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "audit_logs" ENABLE TRIGGER "trg_audit_logs_no_update"`
      );

      const tamperedCheck = await owner.get('/api/audit/verify');
      expect(tamperedCheck.status).toBe(200);
      expect(tamperedCheck.body.valid).toBe(false);
      expect(tamperedCheck.body.firstTamperedId).toBe(targetAuditId);
    } finally {
      // Restore original metadata so shared test DB chain remains valid
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "audit_logs" DISABLE TRIGGER "trg_audit_logs_no_update"`
      );
      await prisma.$executeRaw`UPDATE "audit_logs" SET "metadata" = ${JSON.stringify(originalRow.metadata)}::jsonb WHERE "id" = ${targetAuditId}::uuid`;
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "audit_logs" ENABLE TRIGGER "trg_audit_logs_no_update"`
      );
    }
  });
});
