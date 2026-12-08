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
