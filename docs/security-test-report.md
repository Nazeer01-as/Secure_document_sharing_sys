# TrustVault Security Test Report

## Execution Summary

All automated tests are implemented with **Vitest** and **Supertest** and executed against a live **Neon PostgreSQL** database (`ep-mute-brook-bdwpaf1p.c-8.us-east-2.aws.neon.tech/neondb`) with all Prisma migrations and database triggers applied.

### Executed Test Results

Command: `npm run typecheck --workspace=backend && npm test`  
Result: **9 passed (9 test files), 29 passed (29 tests), 0 skipped, 0 failed** (Duration: `234.82s`)

| Test File | Scope | Passed | Failed | Skipped | Duration |
|---|---|---|---|---|---|
| `tests/auth.test.ts` | Suite A: CSRF enforcement, registration, bcrypt hashing, role mass-assignment defense, login, invalid password, expired session, forged cookie | 5 | 0 | 0 | 29.68s |
| `tests/documents.test.ts` | Suite B: Private-by-default upload, `storageKey` hiding, IDOR (`403`/`404`/`400`), non-owner delete rejection, soft delete + audit retention | 1 | 0 | 0 | 52.64s |
| `tests/sharing-and-revocation.test.ts` | Suites C & D: `VIEW` vs `DOWNLOAD` matrix, self/duplicate/non-owner share blocking, immediate revocation (G2/G3/G4), re-share history | 1 | 0 | 0 | 76.12s |
| `tests/audit-trail.test.ts` | Suite E: 1:1 audit entries (`UPLOAD`, `SHARE`, `VIEW`, `DOWNLOAD`, `REVOKE`), unauthorized audit denial (`403`), DB trigger rejection (`P0001`), simulated tamper detection via `/api/audit/verify` | 1 | 0 | 0 | 49.36s |
| `tests/api-security.test.ts` | Suite F: SQL injection neutralization in login, UUID parameters, and audit search | 1 | 0 | 0 | 12.10s |
| `backend/src/__tests__/app-security.test.ts` | Health check, CORS origin rejection, CSRF rejection, Zod validation, 401 guard, 429 rate limiting | 6 | 0 | 0 | 178ms |
| `backend/src/__tests__/crypto.test.ts` | CSPRNG tokens, SHA-256, `stableStringify`, audit hash tamper detection, constant-time HMAC | 4 | 0 | 0 | 9ms |
| `backend/src/__tests__/auditVerify.test.ts` | Empty chain, intact chain, payload tamper detection, broken `previous_hash` detection | 4 | 0 | 0 | 11ms |
| `backend/src/__tests__/fileValidation.test.ts` | Magic bytes (PDF/PNG/JPG/TXT), spoofed `.pdf` rejection, binary `.txt` rejection, disallowed extensions, 10 MB limit, path traversal | 6 | 0 | 0 | 7ms |

---

## Key Verified Security Guarantees

- **G1 (No Unauthorized Access):** Unauthenticated and unshared requests to `/api/documents/:id`, `/view`, `/download`, `/permissions`, `/audit`, and `DELETE` are rejected with `401`/`403`/`404`.
- **G2 (Immediate Revocation):** Revoking a recipient immediately blocks subsequent `/api/documents/:id`, `/view`, `/download`, and removes the document from `/api/documents/shared`.
- **G3 (Permission Enforcement):** `VIEW` recipients receive `200` on `/view` and `403` on `/download`; `DOWNLOAD` recipients receive `200` on both.
- **G4 (Owner-Only Operations):** Non-owners receive `403` on sharing, revoking, viewing permissions, and deleting.
- **G5 (Tamper-Evident Audit Trail):** Direct SQL `UPDATE` and `DELETE` against `audit_logs` failed with PostgreSQL `P0001` (`Audit logs are append-only`), and `GET /api/audit/verify` detected simulated row modification and pinpointed the tampered record ID.
