# TrustVault Security Test Report

## Execution Summary

Tests are implemented with **Vitest** and **Supertest**.

### Executed Test Results (Without Live PostgreSQL Configured)

Command: `npm test`

| Test File | Scope | Executed | Passed | Skipped | Notes |
|---|---|---|---|---|---|
| `backend/src/__tests__/app-security.test.ts` | Health check, CORS origin rejection, CSRF rejection, Zod validation, 401 guard, 429 rate limiting | 6 | 6 | 0 | All passed |
| `backend/src/__tests__/crypto.test.ts` | CSPRNG tokens, SHA-256, `stableStringify`, audit hash tamper detection, constant-time HMAC | 4 | 4 | 0 | All passed |
| `backend/src/__tests__/fileValidation.test.ts` | Magic bytes (PDF/PNG/JPG/TXT), spoofed `.pdf` rejection, binary `.txt` rejection, disallowed extensions, 10 MB limit, path traversal | 6 | 6 | 0 | All passed |
| `backend/src/__tests__/auditVerify.test.ts` | Empty chain, intact chain, payload tamper detection, broken `previous_hash` detection | 4 | 4 | 0 | All passed |
| `tests/auth.test.ts` | Suite A: Registration, mass-assignment role prevention, login, invalid password, session expiry, forged cookies | 0 | 0 | 5 | Skipped until `DATABASE_URL` is configured |
| `tests/documents.test.ts` | Suite B: Private-by-default upload, `storageKey` hiding, IDOR (`403`/`404`/`400`), non-owner delete, soft delete | 0 | 0 | 1 | Skipped until `DATABASE_URL` is configured |
| `tests/sharing-and-revocation.test.ts` | Suites C & D: `VIEW` vs `DOWNLOAD` matrix, duplicate/self/non-owner share blocking, immediate revocation | 0 | 0 | 1 | Skipped until `DATABASE_URL` is configured |
| `tests/audit-trail.test.ts` | Suite E: 1:1 audit trail, unauthorized audit denial, DB trigger `UPDATE`/`DELETE` blocking, live DB tamper detection | 0 | 0 | 1 | Skipped until `DATABASE_URL` is configured |
| `tests/api-security.test.ts` | Suite F: SQL injection payloads in login, UUID params, and audit search | 0 | 0 | 1 | Skipped until `DATABASE_URL` is configured |

**Total on this environment:** `20 passed`, `9 skipped` (awaiting a real PostgreSQL `DATABASE_URL` in `.env`).

---

## How to Run All 29 Tests Against Live PostgreSQL

1. Configure `DATABASE_URL` in `.env` pointing to your Supabase PostgreSQL (or local PostgreSQL) database.
2. Apply migrations (including `audit_logs` immutability triggers and partial unique index):
   ```bash
   npm run prisma:migrate:deploy
   ```
3. Run the full suite:
   ```bash
   npm test
   ```
