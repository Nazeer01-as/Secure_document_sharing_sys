# THREATS.md – TrustVault Security Threat Model

This document analyzes the security threats mitigated by **TrustVault**, mapped directly to the actual backend enforcement code and automated Vitest + Supertest suites.

---

## 1. Broken Access Control
- **Attack Scenario:** An authenticated or unauthenticated user attempts to view, download, share, revoke, or delete a document they do not own and have not been granted permission to access.
- **Potential Impact:** Complete exposure or destruction of confidential documents.
- **How TrustVault Prevents It:** Every protected endpoint runs `requireAuth` and independently queries PostgreSQL (`documents` and `document_permissions`) using `req.user.id` derived solely from the server-side session—never trusting client-supplied user IDs or frontend UI state.
- **Relevant Backend Protection:**
  - `backend/src/middleware/auth.ts` (`requireAuth`)
  - `backend/src/controllers/document.controller.ts` (`getDocumentMetadata`, `viewDocument`, `downloadDocument`, `deleteDocument`, `shareDocument`, `listDocumentPermissions`, `revokeDocumentPermission`)
- **Automated Test:** `tests/documents.test.ts` (Suite B) and `backend/src/__tests__/app-security.test.ts` (`401` on unauthenticated `/api/auth/me`).

## 2. IDOR (Insecure Direct Object Reference)
- **Attack Scenario:** An attacker enumerates or substitutes another user's document UUID or recipient UUID in URLs (`/api/documents/<other-id>/view`, `/api/documents/<other-id>/audit`, `DELETE /api/documents/<other-id>`).
- **Potential Impact:** Unauthorized read, download, sharing manipulation, or deletion of another user's private documents or audit logs.
- **How TrustVault Prevents It:** UUID path parameters are validated via `uuidParamSchema` (`400` on malformed IDs). Every controller verifies `doc.ownerId === req.user.id` or an active `DocumentPermission` row matching `{ documentId, recipientId: req.user.id, isActive: true }`. Unshared/non-owner requests are rejected with `403 Forbidden`.
- **Relevant Backend Protection:**
  - `backend/src/validators/document.validators.ts` (`uuidParamSchema`)
  - `backend/src/controllers/document.controller.ts`
  - `backend/src/controllers/audit.controller.ts` (`getDocumentAuditHandler`)
- **Automated Test:** `tests/documents.test.ts` (Suite B) and `tests/audit-trail.test.ts` (Suite E).

## 3. Privilege Escalation
- **Attack Scenario:**
  1. Vertical escalation: A user supplies `"role": "ADMIN"` during registration or calls `GET /api/audit/admin` as a standard `USER`.
  2. Horizontal escalation: A shared recipient attempts to share a document further, view its permission list, or revoke another recipient.
- **Potential Impact:** Full administrative visibility over system audit logs or unauthorized permission management.
- **How TrustVault Prevents It:**
  - `registerSchema` (`backend/src/validators/auth.validators.ts`) strictly parses only `name`, `email`, and `password`, and `registerHandler` hardcodes `role: 'USER'`.
  - `requireAdmin` (`backend/src/middleware/auth.ts`) restricts `/api/audit/admin` to `req.user.role === 'ADMIN'`.
  - Sharing, permission listing, revoking, and deleting enforce `doc.ownerId === req.user.id`.
- **Relevant Backend Protection:**
  - `backend/src/controllers/auth.controller.ts` (`registerHandler`)
  - `backend/src/middleware/auth.ts` (`requireAdmin`)
  - `backend/src/controllers/document.controller.ts`
- **Automated Test:** `tests/auth.test.ts` (Suite A mass-assignment check), `tests/sharing-and-revocation.test.ts` (Suites C & D), `tests/audit-trail.test.ts` (Suite E).

## 4. Unauthorized File Download
- **Attack Scenario:** A recipient granted only `VIEW` permission calls `GET /api/documents/:id/download` directly (bypassing the React UI which hides the download button).
- **Potential Impact:** Exfiltration of view-only documents as downloadable files.
- **How TrustVault Prevents It:** Viewing (`/view`) and downloading (`/download`) are separated into distinct server endpoints. `downloadDocument` explicitly checks `permission.permissionLevel === 'DOWNLOAD'` and returns `403 Forbidden` for `VIEW`-only recipients.
- **Relevant Backend Protection:**
  - `backend/src/controllers/document.controller.ts` (`downloadDocument`)
- **Automated Test:** `tests/sharing-and-revocation.test.ts` (Suites C & D permission matrix verification).

## 5. Permission Bypass
- **Attack Scenario:** A user attempts to create duplicate active share records, share a document with themselves, or bypass missing/deleted document checks.
- **Potential Impact:** Conflicting authorization state or residual permissions after document deletion.
- **How TrustVault Prevents It:**
  - Self-sharing returns `400 Bad Request`.
  - Duplicate active shares are blocked both by application query and by the PostgreSQL partial unique index `uq_active_document_recipient ON document_permissions(document_id, recipient_id) WHERE is_active = true` (returning `409 Conflict`).
  - Document deletion atomically sets `deleted_at` on `documents` and `is_active = false` on all active `document_permissions`.
- **Relevant Backend Protection:**
  - `prisma/migrations/20261208000000_init/migration.sql`
  - `backend/src/controllers/document.controller.ts` (`shareDocument`, `deleteDocument`)
- **Automated Test:** `tests/sharing-and-revocation.test.ts` and `tests/documents.test.ts`.

## 6. Revoked Link Reuse
- **Attack Scenario:** After an owner revokes a recipient's access, the recipient reuses a bookmarked `/api/documents/:id/view` or `/download` URL, browser cache, or previously captured storage link.
- **Potential Impact:** Continued access to confidential documents after revocation.
- **How TrustVault Prevents It:**
  - TrustVault never exposes public Supabase Storage URLs or signed URLs. All file streams pass through Express.
  - Revocation immediately sets `is_active = false, revoked_at = NOW()` in PostgreSQL.
  - Every `/view` and `/download` request queries current `document_permissions` state and sets `Cache-Control: no-store, no-cache, must-revalidate, private`, `Pragma: no-cache`, and `Expires: 0`.
- **Relevant Backend Protection:**
  - `backend/src/controllers/document.controller.ts` (`revokeDocumentPermission`, `viewDocument`, `downloadDocument`)
  - `backend/src/services/storage.service.ts` (`SupabaseStorageService`)
- **Automated Test:** `tests/sharing-and-revocation.test.ts` (Suite D immediate revocation checks).

## 7. Session Hijacking
- **Attack Scenario:** Attackers attempt to steal session tokens via XSS (`document.cookie`), forge session cookies, or reuse expired/logged-out sessions.
- **Potential Impact:** Account takeover.
- **How TrustVault Prevents It:**
  - Session tokens are 32-byte CSPRNG values (`generateOpaqueToken(32)`), transmitted only in `HttpOnly`, `Secure` (production), `SameSite=None` (production cross-origin) / `Lax` (dev) cookies.
  - PostgreSQL `sessions` stores only `SHA-256(token)`.
  - `requireAuth` enforces `expiresAt > NOW()`, and `logoutHandler` deletes the session row immediately from PostgreSQL.
- **Relevant Backend Protection:**
  - `backend/src/config/cookies.ts`
  - `backend/src/middleware/auth.ts` (`requireAuth`)
  - `backend/src/controllers/auth.controller.ts`
- **Automated Test:** `tests/auth.test.ts` (expired session, forged cookie, and logout invalidation tests).

## 8. Brute Force Login
- **Attack Scenario:** Automated credential stuffing or password guessing against `POST /api/auth/login` or `POST /api/auth/register`.
- **Potential Impact:** Unauthorized account access or service degradation.
- **How TrustVault Prevents It:**
  - `createAuthRateLimiter` (`express-rate-limit`) limits authentication attempts per IP window and returns `429 Too Many Requests`.
  - Passwords are hashed with `bcrypt` (`12` rounds in dev/prod, `10` in test), and missing-user login checks still run a dummy `bcrypt.compare` to resist timing enumeration.
- **Relevant Backend Protection:**
  - `backend/src/middleware/rateLimit.ts`
  - `backend/src/controllers/auth.controller.ts` (`loginHandler`)
- **Automated Test:** `backend/src/__tests__/app-security.test.ts` (rate-limit `429` verification).

## 9. SQL Injection
- **Attack Scenario:** Malicious SQL fragments (`' OR 1=1;--`, `'; DROP TABLE audit_logs;--`) submitted in email fields, UUID params, or audit search queries.
- **Potential Impact:** Data exfiltration, authentication bypass, or database destruction.
- **How TrustVault Prevents It:**
  - All inputs are validated by strict Zod schemas (email format, UUID format, enum values, max string lengths).
  - Database access uses Prisma ORM parameterized queries and tagged template `$executeRaw` bindings—never string-concatenated SQL.
- **Relevant Backend Protection:**
  - `backend/src/validators/*.ts`
  - `backend/src/controllers/*.ts`
- **Automated Test:** `tests/api-security.test.ts` (Suite F).

## 10. Malicious File Upload
- **Attack Scenario:** An attacker renames an HTML/XSS payload or Windows executable (`payload.exe`, `<script>`) to `.pdf` or `.txt` with a spoofed `Content-Type` header, sends oversized files, or embeds path traversal / CRLF sequences (`../../evil\r\n.pdf`) in the filename.
- **Potential Impact:** Stored XSS, MIME confusion, header injection, or storage abuse.
- **How TrustVault Prevents It:**
  - Multer enforces a hard `10 MB` file size limit (`413` on overflow).
  - `validateUploadedFile` checks extension allowlist, MIME type, AND binary magic bytes (`%PDF-`, PNG header, JPEG SOI, OLE2 DOC, ZIP/OOXML DOCX, strict UTF-8 without null bytes for TXT).
  - `sanitizeFilename` strips directory paths and control/quote characters.
  - `/view` and `/download` set `X-Content-Type-Options: nosniff`.
  - Files are stored under server-generated UUID keys (`documents/<ownerId>/<uuid>.<ext>`).
- **Relevant Backend Protection:**
  - `backend/src/utils/fileValidation.ts` (`validateUploadedFile`, `sanitizeFilename`)
  - `backend/src/routes/document.routes.ts`
- **Automated Test:** `backend/src/__tests__/fileValidation.test.ts` (6 unit tests covering spoofed PDFs, binary TXT, disallowed extensions, size limits, and path traversal).

## 11. Audit Log Tampering
- **Attack Scenario:** An attacker attempts to alter or delete audit trail entries via application endpoints, cascade deletes (deleting a document to erase evidence), or direct SQL `UPDATE` / `DELETE` statements.
- **Potential Impact:** Undetected unauthorized access or destruction of forensic evidence.
- **How TrustVault Prevents It:**
  - No update or delete endpoints exist for audit logs.
  - `documents` uses soft-delete (`deleted_at`) while purging storage bytes, and `audit_logs` uses `ON DELETE RESTRICT` foreign keys so history is never cascaded away.
  - PostgreSQL triggers `trg_audit_logs_no_update` and `trg_audit_logs_no_delete` raise an exception on any `UPDATE` or `DELETE` on `audit_logs`.
  - Every entry is chained via `previous_hash` and `entry_hash` (SHA-256 over canonical sorted JSON + ISO timestamp), serialized with `pg_advisory_xact_lock`, and verified via `GET /api/audit/verify`.
- **Relevant Backend Protection:**
  - `prisma/migrations/20261208000000_init/migration.sql` (`prevent_audit_log_mutation`)
  - `backend/src/services/audit.service.ts` (`appendAuditLog`, `verifyAuditChain`)
  - `backend/src/controllers/audit.controller.ts` (`verifyAuditHandler`)
- **Automated Test:** `backend/src/__tests__/auditVerify.test.ts` (4 unit tests), `backend/src/__tests__/crypto.test.ts`, and `tests/audit-trail.test.ts` (Suite E DB triggers + simulated tamper detection).

## 12. CSRF (Cross-Site Request Forgery)
- **Attack Scenario:** A malicious third-party site triggers a cross-origin `POST` or `DELETE` request (e.g., sharing or deleting a user's document) leveraging the user's browser session cookie.
- **Potential Impact:** Unintended document sharing, revocation, deletion, or session changes.
- **How TrustVault Prevents It:**
  - `csrfProtection` (`backend/src/middleware/csrf.ts`) validates both `Origin` against `FRONTEND_ORIGIN` and a signed double-submit token (`X-CSRF-Token` header verified via HMAC-SHA256 in constant time against the `HttpOnly` `tv_csrf` cookie).
- **Relevant Backend Protection:**
  - `backend/src/middleware/csrf.ts` (`issueCsrfToken`, `csrfProtection`)
  - `frontend/src/api/client.ts` (Axios `X-CSRF-Token` interceptor)
- **Automated Test:** `backend/src/__tests__/app-security.test.ts` and `tests/auth.test.ts`.

## 13. Information Disclosure
- **Attack Scenario:** Error stack traces, internal `storageKey` paths, bcrypt password hashes, or other tenants' document names/audit logs leak in API responses.
- **Potential Impact:** Exposure of internal infrastructure, storage keys, or private metadata.
- **How TrustVault Prevents It:**
  - Global error handler in `backend/src/app.ts` returns generic `"Internal server error"` without stack traces.
  - Explicit Prisma `select` projections omit `passwordHash` and `storageKey` from all DTOs.
  - Failed logins return uniform `"Invalid email or password"`.
  - `GET /api/audit/verify` returns only chain validity and tampered entry sequence/ID without exposing private document names or emails.
- **Relevant Backend Protection:**
  - `backend/src/app.ts`
  - `backend/src/controllers/auth.controller.ts`, `document.controller.ts`, `audit.controller.ts`
- **Automated Test:** `tests/documents.test.ts` (`storageKey` omitted check) and `tests/auth.test.ts` (`passwordHash` omitted check).
