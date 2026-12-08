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
