import { describe, expect, it } from 'vitest';
import { computeAuditEntryHash, GENESIS_HASH } from '../services/audit.service';
import {
  generateOpaqueToken,
  hmacSha256Hex,
  sha256Hex,
  stableStringify,
  timingSafeEqualStr,
} from '../utils/crypto';

describe('Crypto & Audit Hash Utilities', () => {
  it('generates distinct 64-char opaque tokens and deterministic SHA-256 hashes', () => {
    const t1 = generateOpaqueToken(32);
    const t2 = generateOpaqueToken(32);
    expect(t1).toMatch(/^[a-f0-9]{64}$/);
    expect(t2).toMatch(/^[a-f0-9]{64}$/);
    expect(t1).not.toBe(t2);
    expect(sha256Hex('trustvault')).toBe(sha256Hex('trustvault'));
    expect(sha256Hex('trustvault')).not.toBe(sha256Hex('trustvault2'));
  });

  it('produces identical canonical JSON regardless of object key order', () => {
    const a = { z: 1, nested: { b: 'two', a: 'one' }, arr: [{ y: 2, x: 1 }] };
    const b = { arr: [{ x: 1, y: 2 }], nested: { a: 'one', b: 'two' }, z: 1 };
    expect(stableStringify(a)).toBe(stableStringify(b));
  });

  it('detects any modification in audit entry fields via entry hash', () => {
    const timestamp = new Date('2026-12-08T10:00:00.000Z');
    const base = {
      id: '11111111-1111-4111-8111-111111111111',
      actorId: '22222222-2222-4222-8222-222222222222',
      action: 'LOGIN' as const,
      documentId: null,
      metadata: { email: 'alice@example.com' },
      timestamp,
      previousHash: GENESIS_HASH,
    };

    const originalHash = computeAuditEntryHash(base);
    const tamperedHash = computeAuditEntryHash({
      ...base,
      metadata: { email: 'mallory@example.com' },
    });

    expect(originalHash).toMatch(/^[a-f0-9]{64}$/);
    expect(tamperedHash).not.toBe(originalHash);
  });

  it('verifies HMAC signatures in constant time', () => {
    const sig = hmacSha256Hex('secret-key-at-least-32-chars-long!!', 'payload');
    expect(timingSafeEqualStr(sig, sig)).toBe(true);
    expect(timingSafeEqualStr(sig, '0'.repeat(sig.length))).toBe(false);
    expect(timingSafeEqualStr(sig, 'short')).toBe(false);
  });
});
