# TrustVault – Secure Document Sharing System

**TrustVault** is a production-oriented, security-first confidential document sharing platform. Every authorization decision, permission boundary (`VIEW` vs. `DOWNLOAD`), access revocation, file stream, and audit log entry is enforced strictly on the backend against live PostgreSQL state.

---

## Problem Statement

Conventional file-sharing tools frequently rely on guessable share links, long-lived signed URLs that cannot be revoked quickly, or client-side UI checks that can be bypassed by calling APIs directly. TrustVault solves this by enforcing zero-trust backend authorization on every request, keeping storage completely private behind server-side streaming endpoints, and recording every security event in an append-only, SHA-256 hash-chained audit trail.

---

## Key Features

- **Server-Side Authentication & Sessions**: `bcrypt` password hashing, opaque 32-byte session tokens stored as SHA-256 hashes in PostgreSQL, `HttpOnly` cookies, session expiration, rate limiting, and signed double-submit CSRF protection.
- **Private-by-Default Document Uploads**: Supports `PDF`, `DOC`, `DOCX`, `TXT`, `PNG`, and `JPG` (up to 10 MB) with extension, MIME type, and binary magic-byte signature validation, stored under server-generated UUID keys in a private Supabase Storage bucket.
- **Granular Sharing (`VIEW` vs. `DOWNLOAD`)**: Owners share documents with registered users by email. Separate `/view` and `/download` endpoints block `VIEW`-only recipients from downloading via the API (`403 Forbidden`).
- **Immediate Access Revocation**: Revoking access updates PostgreSQL immediately (`is_active = false`), causing all subsequent metadata, `/view`, and `/download` requests to fail instantly (`Cache-Control: no-store`).
- **Tamper-Evident Append-Only Audit Trail**: Records `REGISTER`, `LOGIN`, `LOGOUT`, `UPLOAD`, `SHARE`, `REVOKE`, `VIEW`, `DOWNLOAD`, and `DELETE` inside advisory-locked PostgreSQL transactions, protected by `BEFORE UPDATE`/`BEFORE DELETE` database triggers and verifiable via SHA-256 hash chaining.
- **Enterprise Security Command Center UI (Blue & Silver)**: 15 responsive pages and modals including Landing, Split-Screen Login & Register (with password strength indicator), Command Center Dashboard, My Documents (table/grid, search/filter/sort), Shared With Me, Drag-and-Drop Upload, Secure Blob Viewer, Share Securely Modal, Access Management, Audit Trail (table/timeline + SHA-256 integrity panel), Security Events, User Profile, Settings, and Admin Console (User Management + Global Audit).

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router v7, Axios, Lucide React, Vite
- **Backend**: Node.js, Express, TypeScript, Zod, Multer v2, Helmet, `express-rate-limit`, `bcrypt`
- **Database**: PostgreSQL (**Neon** / any PostgreSQL) + Prisma ORM (`v6`)
- **Storage**: Private server-side storage (`STORAGE_PROVIDER=postgres` in private `document_blobs` table, or `STORAGE_PROVIDER=supabase` for a private Supabase Storage bucket)
- **Testing**: Vitest + Supertest
- **Deployment Targets**: Vercel (Frontend), Render (Backend), Neon (PostgreSQL + Private Blob Storage)

---

## System Architecture

```text
[ React SPA (Vercel) ]
         │  HTTPS + HttpOnly Session Cookie (tv_session) + X-CSRF-Token
         ▼
[ Express REST API (Render) ]
   ├── Helmet + CORS Allowlist + Rate Limiting
   ├── Signed Double-Submit CSRF Middleware
   ├── Session Auth Middleware (SHA-256 cookie -> PostgreSQL sessions)
   ├── Owner / Active Permission Authorization Layer
   ├── Magic-Byte Upload Validator (PDF, DOC, DOCX, TXT, PNG, JPG)
   ├── Transactional Audit Logger (pg_advisory_xact_lock + SHA-256 Hash Chain)
   │
   ├──▶ [ PostgreSQL (Neon) ]
   │       ├── users, sessions, documents, document_permissions
   │       ├── audit_logs (BEFORE UPDATE / DELETE triggers)
   │       └── document_blobs (private BYTEA storage when STORAGE_PROVIDER=postgres)
```

---

## Database Schema

Defined in [prisma/schema.prisma](file:///d:/secure_documents/prisma/schema.prisma) and [migration.sql](file:///d:/secure_documents/prisma/migrations/20261208000000_init/migration.sql):

- **`users`**: `id` (UUID PK), `name`, `email` (unique), `password_hash`, `role` (`USER` | `ADMIN`), `created_at`
- **`sessions`**: `id` (UUID PK), `token_hash` (unique `CHAR(64)`), `user_id` (FK -> `users`), `expires_at`, `created_at`, `user_agent`, `ip_address`
- **`documents`**: `id` (UUID PK), `owner_id` (FK -> `users`), `original_filename`, `storage_key` (unique, never returned in API JSON), `mime_type`, `file_size`, `created_at`, `deleted_at` (soft delete metadata after purging storage bytes)
- **`document_permissions`**: `id` (UUID PK), `document_id` (FK -> `documents`), `owner_id` (FK -> `users`), `recipient_id` (FK -> `users`), `permission_level` (`VIEW` | `DOWNLOAD`), `is_active`, `created_at`, `revoked_at`, plus partial unique index `uq_active_document_recipient` on `(document_id, recipient_id) WHERE is_active = true`
- **`audit_logs`**: `id` (UUID PK), `sequence_num` (`BIGSERIAL`, unique), `actor_id` (FK -> `users` `ON DELETE RESTRICT`), `action` (`AuditAction`), `document_id` (nullable FK -> `documents` `ON DELETE RESTRICT`), `metadata` (`JSONB`), `timestamp`, `previous_hash` (`CHAR(64)`), `entry_hash` (`CHAR(64)`), protected by `trg_audit_logs_no_update` and `trg_audit_logs_no_delete`.

---

## API Documentation

### Health
- `GET /api/health` — Returns service health status (`200 OK`).

### Authentication (`/api/auth`)
- `GET /api/auth/csrf-token` — Issues/reuses `tv_csrf` HttpOnly cookie and returns `{ csrfToken }`.
- `POST /api/auth/register` — Registers a `USER`, creates session, logs `REGISTER`.
- `POST /api/auth/login` — Verifies credentials, creates session, logs `LOGIN`.
- `POST /api/auth/logout` — Deletes session from PostgreSQL, logs `LOGOUT`.
- `GET /api/auth/me` — Returns authenticated user and fresh CSRF token.
- `PATCH /api/auth/profile` — Updates authenticated user's display name.
- `POST /api/auth/change-password` — Verifies current password with `bcrypt`, updates password hash, and invalidates other active sessions.

### Documents & Sharing (`/api/documents`)
- `POST /api/documents/upload` — Multipart `file` upload (`PDF`, `DOC`, `DOCX`, `TXT`, `PNG`, `JPG`, max 10 MB), logs `UPLOAD`.
- `GET /api/documents/owned` — Paginated list of documents owned by current user.
- `GET /api/documents/shared` — Paginated list of active documents shared with current user.
- `GET /api/documents/:id` — Returns metadata and `accessLevel` (`OWNER` | `VIEW` | `DOWNLOAD`).
- `GET /api/documents/:id/view` — Streams file inline (`Cache-Control: no-store`), logs `VIEW`.
- `GET /api/documents/:id/download` — Streams file as attachment (`OWNER` or `DOWNLOAD` only; `403` for `VIEW`), logs `DOWNLOAD`.
- `DELETE /api/documents/:id` — Owner-only; deletes file from storage, soft-deletes metadata, deactivates shares, logs `DELETE`.
- `POST /api/documents/:id/share` — Owner-only; `{ recipientEmail, permissionLevel }`, logs `SHARE`.
- `GET /api/documents/:id/permissions` — Owner-only; lists active and revoked sharing records.
- `DELETE /api/documents/:id/share/:recipientId` — Owner-only; immediate revocation, logs `REVOKE`.

### Audit (`/api/audit` & `/api/documents/:id/audit`)
- `GET /api/documents/:id/audit` — Owner or `ADMIN` only; supports `action`, `search`, `order`, `page`, `limit`.
- `GET /api/audit/my-activity` — Returns actions by the user or on documents owned by the user.
- `GET /api/audit/verify` — Verifies the full SHA-256 hash chain from genesis to latest record.
- `GET /api/audit/admin` — `ADMIN`-only; global audit trail and system metrics.
- `GET /api/audit/admin/users` — `ADMIN`-only; paginated user management overview.

---

## Local Installation & Setup

### Prerequisites
- Node.js `>= 20` and npm `>= 10`
- A PostgreSQL database (e.g., Supabase PostgreSQL or local PostgreSQL)
- A private Supabase Storage bucket (for file upload/view/download)

### Steps
1. **Clone and install dependencies**:
   ```bash
   git clone https://github.com/Nazeer01-as/Secure_document_sharing_sys.git
   cd Secure_document_sharing_sys
   npm install
   ```
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Generate strong secrets:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Fill in `.env` (and `frontend/.env` with `VITE_API_BASE_URL=http://localhost:4000` if needed).
3. **Generate Prisma client and apply migrations**:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate:deploy
   ```
4. **Run development servers**:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

---

## Environment Variables

See [.env.example](file:///d:/secure_documents/.env.example):
- `NODE_ENV` (`development` | `test` | `production`)
- `PORT` (default `4000`)
- `FRONTEND_ORIGIN` (comma-separated allowed origins, e.g., `http://localhost:5173` or `https://your-app.vercel.app`)
- `DATABASE_URL` (PostgreSQL connection string)
- `SESSION_SECRET` (min 32 chars)
- `CSRF_SECRET` (min 32 chars)
- `SESSION_TTL_HOURS` (default `24`)
- `STORAGE_PROVIDER` (`postgres` default for Neon/PostgreSQL private `document_blobs`, or `supabase`)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` *(only needed if `STORAGE_PROVIDER=supabase`)*
- `VITE_API_BASE_URL` (frontend API base URL)

---

## Testing Commands

```bash
# Run all Vitest suites (unit, middleware, and PostgreSQL integration suites when DATABASE_URL is configured)
npm test

# Typecheck & build backend and frontend
npm run typecheck --workspace=backend
npm run typecheck --workspace=frontend
npm run build
```

See [docs/security-test-report.md](file:///d:/secure_documents/docs/security-test-report.md) for executed test coverage and instructions for running the live PostgreSQL suites.

---

## Live Deployment

- **Frontend (Vercel):** <https://secure-document-sharing-sys.vercel.app>
- **Backend API (Render):** <https://trustvault-api-4147.onrender.com>
- **API Health Check:** <https://trustvault-api-4147.onrender.com/api/health>
- **GitHub Repository:** <https://github.com/Nazeer01-as/Secure_document_sharing_sys>

Detailed step-by-step deployment instructions are provided in [docs/deployment.md](file:///d:/secure_documents/docs/deployment.md) and [render.yaml](file:///d:/secure_documents/render.yaml).

---

## Security Guarantees (G1–G5)

- **G1 – No Unauthorized Access**: Server validates session and document ownership/active share on every endpoint.
- **G2 – Immediate Revocation**: Revoking access updates PostgreSQL immediately and streams responses with `Cache-Control: no-store`.
- **G3 – Permission Enforcement**: Separate `/view` and `/download` endpoints block `VIEW`-only recipients from downloading.
- **G4 – Owner-Only Operations**: Only document owners can share, list permissions, revoke, or delete documents.
- **G5 – Tamper-Evident Audit Trail**: Advisory-locked SHA-256 hash chaining + PostgreSQL `BEFORE UPDATE` / `BEFORE DELETE` triggers + `/api/audit/verify`.

---

## Known Limitations

- `express-rate-limit` uses an in-memory store by default (suitable for a single Render instance; horizontal scaling requires a shared Redis store).
- Uploads are buffered in memory up to 10 MB prior to magic-byte verification and Supabase Storage upload.
- Promoting a user to `ADMIN` for the Admin Console is performed directly via SQL/Supabase Studio (`UPDATE users SET role = 'ADMIN' WHERE email = ...`) to prevent self-service privilege escalation.
