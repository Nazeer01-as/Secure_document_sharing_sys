# PROMPTS.md – AI Usage Documentation

This document records the actual AI prompts, architectural decisions, corrections, and security refinements made while building **TrustVault**.

---

## Stage 1 & 2: Architecture, Database Schema & Project Setup

### Prompt Used
Provided the full TrustVault project specification (functional requirements, security hard gates G1–G5, recommended stack, API design, frontend pages, and deployment targets) and requested an implementation plan and staged build starting with Phase 1 (Planning) and Phase 2 (Project Setup).

### What Was Generated
- Monorepo layout (`frontend/`, `backend/`, `prisma/`, `tests/`, `docs/`).
- Normalized PostgreSQL schema in `prisma/schema.prisma` with `users`, `sessions`, `documents`, `document_permissions`, and `audit_logs`.
- SQL migration (`prisma/migrations/20261208000000_init/migration.sql`) including `BEFORE UPDATE` and `BEFORE DELETE` triggers on `audit_logs`.
- Express + TypeScript backend skeleton with Zod-validated environment loading, Helmet, CORS, and `/api/health`.
- React + Vite + TypeScript + Tailwind CSS frontend skeleton.

### Review & Security Refinements Made
1. **Audit Trail Deletion & Foreign Key Integrity**:
   - *Initial consideration*: Using `ON DELETE CASCADE` or `ON DELETE SET NULL` when a user deletes a document (`DELETE /api/documents/:id`).
   - *Why that would fail*: `ON DELETE CASCADE` destroys audit history, violating G5 ("Never delete audit records when deleting documents or users"). `ON DELETE SET NULL` issues an `UPDATE` on `audit_logs.document_id`, which fails under our `BEFORE UPDATE` trigger and alters historical hash inputs.
   - *Fix applied*: `documents` uses `deleted_at` (soft-deleted metadata) while purging the actual file object from private Supabase Storage and deactivating all `document_permissions`. `audit_logs` uses `ON DELETE RESTRICT` so historical records and hash inputs remain completely intact.
2. **Duplicate Active Share Prevention vs. Re-Sharing History**:
   - *Initial consideration*: Adding a plain `UNIQUE(document_id, recipient_id)` constraint on `document_permissions`.
   - *Why that would fail*: If an owner shares with Alice, revokes Alice (`is_active = false`), and later re-shares with Alice, a plain unique constraint would block inserting a new permission row while preserving the historical revoked row.
   - *Fix applied*: Added a PostgreSQL partial unique index `uq_active_document_recipient ON document_permissions(document_id, recipient_id) WHERE is_active = true`, preventing duplicate active shares while preserving full revocation history.
3. **Cross-Origin Cookie & CSRF Strategy (Vercel + Render)**:
   - *Decision*: Because the frontend (`*.vercel.app`) and backend (`*.onrender.com`) live on different top-level sites, `SameSite=Lax` cookies are omitted on cross-origin XHR/fetch requests. Production cookies will use `HttpOnly; Secure; SameSite=None` paired with explicit origin allowlisting and `X-CSRF-Token` validation.

---

## Stage 3: Authentication, Server-Side Sessions, CSRF & Audit Hashing

### What Was Built
- `backend/src/utils/crypto.ts`: Opaque token generator, SHA-256 hashing, HMAC-SHA256 signing, constant-time comparison, and `stableStringify` canonical JSON serializer.
- `backend/src/services/audit.service.ts`: `appendAuditLog()` with `pg_advisory_xact_lock` serialization + `verifyAuditChain()`.
- `backend/src/middleware/csrf.ts`: Signed double-submit CSRF cookie (`tv_csrf`) + `X-CSRF-Token` validation + `Origin` header check.
- `backend/src/middleware/auth.ts`: `requireAuth` (verifies `SHA-256(tv_session)` against PostgreSQL `sessions` and enforces expiration) and `requireAdmin`.
- `backend/src/middleware/rateLimit.ts`: Rate limiters for auth endpoints and general API endpoints.
- `backend/src/controllers/auth.controller.ts` & `backend/src/routes/auth.routes.ts`: `/api/auth/csrf-token`, `/register`, `/login`, `/logout`, `/me`.
- Tests: `backend/src/__tests__/crypto.test.ts`, `backend/src/__tests__/app-security.test.ts`, and `tests/auth.test.ts`.

### Security Refinements Made
1. **Mass Assignment Prevention on Registration**: `registerSchema` parses only `name`, `email`, and `password`, and `registerHandler` hardcodes `role: 'USER'` so clients cannot self-escalate to `ADMIN` during signup.
2. **User Enumeration Timing Mitigation**: `loginHandler` runs `bcrypt.compare` against a dummy bcrypt hash when the email is not found, equalizing response latency and returning a generic `"Invalid email or password"` error.
3. **JSONB Hash Determinism**: PostgreSQL `JSONB` reorders keys internally; `stableStringify` recursively sorts keys before computing `entry_hash` and during chain verification so DB round-trips always match.
4. **Vitest Path Globs on Windows**: Initial `path.resolve(__dirname, ...)` globs failed to match in Vitest 3 on Windows because of backslashes; switched to relative POSIX globs (`src/**/*.test.ts`, `../tests/**/*.test.ts`).

---

## Stage 4: Document Upload, Private Storage, Sharing & Immediate Revocation

### What Was Built
- `backend/src/utils/fileValidation.ts`: File size, extension, declared MIME type, and binary magic-byte validation (`PDF`, `DOC`, `DOCX`, `TXT`, `PNG`, `JPG`), plus filename sanitization against path traversal and header injection.
- `backend/src/services/storage.service.ts`: `SupabaseStorageService` accessing private Supabase Storage strictly server-side (no public URLs or signed URLs exposed) and `InMemoryStorageService` for isolated automated testing.
- `backend/src/validators/document.validators.ts`: UUID parameter validation, pagination bounds, and share request validation.
- `backend/src/controllers/document.controller.ts` & `backend/src/routes/document.routes.ts`: Upload, owned/shared listings, metadata, separate `/view` (`inline`) and `/download` (`attachment`) streams with `Cache-Control: no-store`, owner-only `DELETE`, `POST /share`, `GET /permissions`, and `DELETE /share/:recipientId`.
- Tests: `backend/src/__tests__/fileValidation.test.ts`, `tests/documents.test.ts`, `tests/sharing-and-revocation.test.ts`.

### Security Refinements Made
1. **Magic-Byte Verification**: Attackers renaming `.html` or `.exe` to `.pdf` with a spoofed `Content-Type` are blocked by binary signature checks before any file reaches storage.
2. **No-Store Caching & Cross-Origin Frame Safety**: `/view` and `/download` set `Cache-Control: no-store, no-cache, must-revalidate, private` and `X-Content-Type-Options: nosniff` so revoked documents are never served from browser caches.
3. **Compensating Rollback on Upload Failure**: If PostgreSQL fails after storage upload, the uploaded object is deleted from Supabase Storage so orphaned confidential blobs are not left behind.
4. **Concurrency-Safe Duplicate Share Prevention**: Duplicate shares are rejected both by an upfront query and by catching PostgreSQL `P2002` against `uq_active_document_recipient`.

---

## Stage 5: Audit Trail Endpoints, Admin Inspection & Tamper-Detection Tests

### What Was Built
- `backend/src/validators/audit.validators.ts`: Zod validation for pagination, `AuditAction` filtering, document UUID filter, search string, and sort order (`asc`/`desc`).
- `backend/src/controllers/audit.controller.ts` & `backend/src/routes/audit.routes.ts`:
  - `GET /api/documents/:id/audit`: Restricted to document owner or `ADMIN` (works even if the document's file was deleted).
  - `GET /api/audit/my-activity`: Scoped to records where the user is the actor OR owns the target document.
  - `GET /api/audit/admin`: Restricted via `requireAdmin`; returns system-wide audit logs and summary counts.
  - `GET /api/audit/verify`: Runs `verifyAuditChain()` across the full `audit_logs` hash chain.
- Tests: `backend/src/__tests__/auditVerify.test.ts`, `tests/audit-trail.test.ts`, `tests/api-security.test.ts`.

### Security Refinements Made
1. **Owner Visibility vs. Cross-Tenant Isolation**: On `/api/audit/my-activity`, an owner sees actions performed on their own documents by recipients (e.g., `VIEW`, `DOWNLOAD`), without ever seeing unrelated users' activity.
2. **BigInt Serialization**: `sequence_num` (`BIGSERIAL`) is explicitly converted via `Number(entry.sequenceNum)` in DTO mapping so JSON responses never fail with `TypeError: Do not know how to serialize a BigInt`.
3. **Deleted Document Audit Retention**: `getDocumentAuditHandler` queries `prisma.document.findUnique` without filtering `deletedAt: null`, ensuring owners and admins can still audit historical actions on deleted documents.

---

## Stage 6: React SaaS Frontend Application

### What Was Built
- `frontend/src/api/client.ts`: Axios instance (`withCredentials: true`) with automatic `X-CSRF-Token` fetch/injection on mutating requests and single-retry handling if CSRF token expires.
- `frontend/src/context/AuthContext.tsx` & `ProtectedRoute.tsx`: Server-verified authentication context (`GET /api/auth/me`) and route guards.
- `frontend/src/components/`: Dark navy & white `Layout.tsx`, `ShareDocumentModal.tsx`, `PermissionBadge.tsx`, `ActionBadge.tsx`.
- All 12 required views/modals: Landing, Register, Login, Dashboard, My Documents, Shared With Me, Upload Document, Share Document Modal, Document Viewer (blob streaming with `URL.revokeObjectURL` cleanup), Audit History, User Profile, and Admin Console.
- `frontend/vercel.json`: SPA fallback rewrite for client-side routing on Vercel.

### Security Refinements Made
1. **Blob-Based Secure Document Viewer**: Rather than embedding cross-origin `<iframe src="https://api.../view">` (which would require loosening `X-Frame-Options` / `frame-ancestors`), `DocumentViewerPage` fetches `/api/documents/:id/view` via `axios` with `withCredentials: true` and `responseType: 'blob'`, then revokes the temporary object URL on unmount.
2. **UI vs. Backend Separation**: Even though UI hides the Download button for `VIEW`-only users, backend `/api/documents/:id/download` independently rejects `VIEW` users with `403`.

---

## Stage 7: Threat Model, Documentation, Deployment Blueprint & GitHub Push

### What Was Built
- `THREATS.md`: Detailed analysis of all 13 security threats mapped directly to TrustVault backend protections and Vitest/Supertest test suites.
- `README.md`: Complete developer onboarding, schema overview, API docs, env vars, testing commands, security guarantees (G1–G5), and known limitations.
- `render.yaml` & `docs/deployment.md`: Deployment Blueprint and step-by-step instructions for Supabase + Render + Vercel.
- `docs/security-test-report.md`: Honest report of the 20 executed unit/HTTP security tests and instructions for running the 9 live PostgreSQL integration suites once `DATABASE_URL` is configured.

---

## Neon PostgreSQL Migration & Pluggable Private Storage

### Change Made
- Added `DocumentBlob` model in `prisma/schema.prisma` and additive migration `prisma/migrations/20261209000000_add_document_blobs/migration.sql`.
- Added `PostgresStorageService` in `backend/src/services/storage.service.ts` and `STORAGE_PROVIDER` (`postgres` | `supabase`, default `postgres`) in `backend/src/config/env.ts`.
- Updated `.env.example`, `render.yaml`, `docs/deployment.md`, and `README.md` for **Neon PostgreSQL** so the entire app (database + private server-side file streaming + all 29 tests) works with a single Neon `DATABASE_URL` and zero external storage dependency, while preserving `SupabaseStorageService` via `STORAGE_PROVIDER=supabase`.

---

## Live Neon PostgreSQL Verification & Timeout Tuning

### Issue Discovered During Live Cloud Testing
- Running 15–20 sequential Supertest + Prisma interactive `$transaction` round-trips against remote Neon (`us-east-2`) exceeded Vitest's initial `20s` per-test timeout and Prisma's default `5s` interactive transaction timeout.
- **Fix Applied:**
  - Configured `transactionOptions: { maxWait: 10000, timeout: 15000 }` in `backend/src/lib/prisma.ts`.
  - Increased `testTimeout` to `90000` in `backend/vitest.config.ts`.
- **Result:** All 9 test files (29/29 tests, 0 skipped) passed against live Neon PostgreSQL, including real PostgreSQL trigger exceptions (`P0001`) and live hash-chain tamper detection.

---

## Production Deployment Diagnosis & Live URL Verification

### Issue Found
- Render deployed the backend at `https://trustvault-api-4147.onrender.com` (verified live `200 OK` on `/api/health` and `/api/auth/csrf-token` with `Access-Control-Allow-Origin: https://secure-document-sharing-sys.vercel.app`).
- Inspecting the live Vercel JS bundle (`/assets/index-DFI48pPF.js`) showed `VITE_API_BASE_URL` had been set to `https://trustvault-api.onrender.com` (an unrelated suspended service returning `503`) instead of `https://trustvault-api-4147.onrender.com`.
- Updated `README.md` with the verified live deployment URLs and instructed updating `VITE_API_BASE_URL` in Vercel + redeploying.

---

## UI Overhaul: Enterprise Security Command Center (Blue & Silver)

### What Was Built
- Established Blue & Silver design tokens in `frontend/src/styles/theme.css` and `frontend/src/index.css` (`#101C2C`, `#17283D`, `#2563EB`, `#1D4ED8`, `#DBEAFE`, `#C0C7D1`, `#E2E8F0`, `#F4F6FA`).
- Built modular service layer (`frontend/src/services/*.ts`), `ToastContext`, and reusable component library (`common/`, `forms/`, `layout/`, `dashboard/`, `documents/`, `security/`).
- Implemented all 15 Enterprise Command Center pages/modals with `React.lazy` code splitting: Landing, Login, Register, Security Command Center Dashboard, My Documents, Shared With Me, Upload Document, Document Viewer, Share Securely Modal, Access Management, Audit Trail, Security Events, User Profile, Settings, and Admin Console.
- Added 3 additive backend endpoints (`PATCH /api/auth/profile`, `POST /api/auth/change-password`, `GET /api/audit/admin/users`) so Profile, Settings, and Admin User Management use real PostgreSQL state with zero fake data.
