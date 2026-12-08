import { AuditAction, PrismaClient } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  computeAuditEntryHash,
  GENESIS_HASH,
  verifyAuditChain,
} from '../services/audit.service';

function makeChain(count: number) {
  const rows: Array<{
    id: string;
    sequenceNum: bigint;
    actorId: string;
    action: AuditAction;
    documentId: string | null;
    metadata: Record<string, unknown>;
    timestamp: Date;
    previousHash: string;
    entryHash: string;
  }> = [];

  let prev = GENESIS_HASH;
  for (let i = 1; i <= count; i++) {
    const id = `00000000-0000-4000-8000-00000000000${i}`;
    const timestamp = new Date(1765180000000 + i * 1000);
    const actorId = '11111111-1111-4111-8111-111111111111';
    const action: AuditAction = i === 1 ? 'REGISTER' : 'LOGIN';
    const metadata = { step: i };
    const entryHash = computeAuditEntryHash({
      id,
      actorId,
      action,
      documentId: null,
      metadata,
      timestamp,
      previousHash: prev,
    });

    rows.push({
      id,
      sequenceNum: BigInt(i),
      actorId,
      action,
      documentId: null,
      metadata,
      timestamp,
      previousHash: prev,
      entryHash,
    });
    prev = entryHash;
  }
  return rows;
}

function fakePrisma(rows: ReturnType<typeof makeChain>) {
  return {
    auditLog: {
      findMany: async () => rows,
    },
  } as unknown as PrismaClient;
}

describe('Audit Hash-Chain Verification Logic', () => {
  it('validates an empty audit log chain', async () => {
    const result = await verifyAuditChain(fakePrisma([]));
    expect(result.valid).toBe(true);
    expect(result.totalEntries).toBe(0);
  });

  it('validates an intact multi-entry hash chain', async () => {
    const rows = makeChain(4);
    const result = await verifyAuditChain(fakePrisma(rows));
    expect(result.valid).toBe(true);
    expect(result.totalEntries).toBe(4);
    expect(result.verifiedEntries).toBe(4);
    expect(result.firstTamperedId).toBeNull();
  });

  it('detects payload tampering in a historical entry', async () => {
    const rows = makeChain(4);
    rows[1].metadata = { step: 999, tampered: true };

    const result = await verifyAuditChain(fakePrisma(rows));
    expect(result.valid).toBe(false);
    expect(result.firstTamperedId).toBe(rows[1].id);
    expect(result.firstTamperedSequence).toBe(2);
    expect(result.reason).toContain('entry_hash mismatch');
  });

  it('detects broken previous_hash linkage', async () => {
    const rows = makeChain(3);
    rows[2].previousHash = 'f'.repeat(64);

    const result = await verifyAuditChain(fakePrisma(rows));
    expect(result.valid).toBe(false);
    expect(result.firstTamperedId).toBe(rows[2].id);
    expect(result.reason).toContain('previous_hash mismatch');
  });
});
