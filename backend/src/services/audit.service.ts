import crypto from 'node:crypto';
import { AuditAction, Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { sha256Hex, stableStringify } from '../utils/crypto';

export const GENESIS_HASH = '0'.repeat(64);
const AUDIT_LOCK_KEY = 987654321;

export interface AuditHashInput {
  id: string;
  actorId: string;
  action: AuditAction;
  documentId: string | null;
  metadata: unknown;
  timestamp: Date;
  previousHash: string;
}

export interface AppendAuditInput {
  actorId: string;
  action: AuditAction;
  documentId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Computes the deterministic SHA-256 hash for an audit log entry.
 */
export function computeAuditEntryHash(input: AuditHashInput): string {
  const canonicalPayload = [
    input.id,
    input.actorId,
    input.action,
    input.documentId ?? '',
    stableStringify(input.metadata ?? {}),
    input.timestamp.toISOString(),
    input.previousHash,
  ].join('|');

  return sha256Hex(canonicalPayload);
}

/**
 * Appends a single tamper-evident record inside an active Prisma transaction.
 * Uses a transaction-scoped PostgreSQL advisory lock to prevent concurrent chain forks.
 */
export async function appendAuditLog(
  tx: Prisma.TransactionClient,
  input: AppendAuditInput
) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${AUDIT_LOCK_KEY})`;

  const lastEntry = await tx.auditLog.findFirst({
    orderBy: { sequenceNum: 'desc' },
    select: { entryHash: true },
  });

  const previousHash = lastEntry?.entryHash ?? GENESIS_HASH;
  const id = crypto.randomUUID();
  const timestamp = new Date();
  const metadata = input.metadata ?? {};

  const entryHash = computeAuditEntryHash({
    id,
    actorId: input.actorId,
    action: input.action,
    documentId: input.documentId ?? null,
    metadata,
    timestamp,
    previousHash,
  });

  return tx.auditLog.create({
    data: {
      id,
      actorId: input.actorId,
      action: input.action,
      documentId: input.documentId ?? null,
      metadata: metadata as Prisma.InputJsonValue,
      timestamp,
      previousHash,
      entryHash,
    },
  });
}

export interface AuditVerificationResult {
  valid: boolean;
  totalEntries: number;
  verifiedEntries: number;
  firstTamperedId: string | null;
  firstTamperedSequence: number | null;
  reason: string | null;
}

/**
 * Verifies the entire audit log SHA-256 hash chain from genesis to the latest record.
 */
export async function verifyAuditChain(
  db: PrismaClient = prisma
): Promise<AuditVerificationResult> {
  const entries = await db.auditLog.findMany({
    orderBy: { sequenceNum: 'asc' },
  });

  let expectedPreviousHash = GENESIS_HASH;
  let verifiedCount = 0;

  for (const entry of entries) {
    if (entry.previousHash !== expectedPreviousHash) {
      return {
        valid: false,
        totalEntries: entries.length,
        verifiedEntries: verifiedCount,
        firstTamperedId: entry.id,
        firstTamperedSequence: Number(entry.sequenceNum),
        reason: 'previous_hash mismatch detected (chain link broken)',
      };
    }

    const recomputedHash = computeAuditEntryHash({
      id: entry.id,
      actorId: entry.actorId,
      action: entry.action,
      documentId: entry.documentId,
      metadata: entry.metadata,
      timestamp: entry.timestamp,
      previousHash: entry.previousHash,
    });

    if (recomputedHash !== entry.entryHash) {
      return {
        valid: false,
        totalEntries: entries.length,
        verifiedEntries: verifiedCount,
        firstTamperedId: entry.id,
        firstTamperedSequence: Number(entry.sequenceNum),
        reason: 'entry_hash mismatch detected (record payload modified)',
      };
    }

    expectedPreviousHash = entry.entryHash;
    verifiedCount += 1;
  }

  return {
    valid: true,
    totalEntries: entries.length,
    verifiedEntries: verifiedCount,
    firstTamperedId: null,
    firstTamperedSequence: null,
    reason: null,
  };
}
