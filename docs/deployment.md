# TrustVault Deployment Guide (Neon + Render + Vercel)

Follow these steps to deploy TrustVault with **Neon PostgreSQL**, private server-side file storage, HTTPS, and cross-origin `HttpOnly; Secure; SameSite=None` cookies.

---

## 1. Neon (PostgreSQL Database + Private Storage)
1. Create a free account at <https://neon.tech> and click **Create a project** (e.g., `trustvault`).
2. On your Neon project dashboard, click **Connect**.
3. Turn **OFF** *Connection pooling* so you copy the **Direct** PostgreSQL URI (required for Prisma migrations and database triggers):
   ```text
   postgresql://neondb_owner:YOUR_PASSWORD@ep-xxxx.aws.neon.tech/neondb?sslmode=require
   ```
4. With `STORAGE_PROVIDER=postgres` (the default), uploaded files are stored privately inside the `document_blobs` PostgreSQL table and streamed exclusively through Express—no separate storage account is required.
   *(If you later want to use Supabase Storage instead, set `STORAGE_PROVIDER=supabase` and provide `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`.)*

---

## 2. Render (Backend Express API)
1. Connect your **private** GitHub repository (`Nazeer01-as/Secure_document_sharing_sys`) in Render using the included [render.yaml](file:///d:/secure_documents/render.yaml) Blueprint (or create a Web Service from the repo root).
   - If creating a Web Service manually instead of Blueprint, set:
     - **Root Directory:** *(leave blank / repo root)*
     - **Build Command:** `npm install --include=dev && npm run prisma:generate && npm run build --workspace=backend`
     - **Start Command:** `npm run prisma:migrate:deploy && npm run start --workspace=backend`
     - **Health Check Path:** `/api/health`
     *(Note: `--include=dev` is required when `NODE_ENV=production` so `typescript`, `@types/*`, and `prisma` CLI are installed during the build.)*
2. Set environment variables in Render:
   - `NODE_ENV=production`
   - `PORT=4000`
   - `DATABASE_URL=<your-neon-direct-postgres-uri>`
   - `STORAGE_PROVIDER=postgres`
   - `FRONTEND_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `SESSION_SECRET=<random-64-char-hex>`
   - `CSRF_SECRET=<random-64-char-hex>`
3. Deploy (the start command automatically runs `npm run prisma:migrate:deploy`) and verify `GET https://<your-render-service>.onrender.com/api/health` returns `200 OK`.

---

## 3. Vercel (Frontend React SPA)
1. Import the same GitHub repository in Vercel.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`
4. Deploy. `frontend/vercel.json` handles SPA route rewrites (`/dashboard`, `/documents/:id`, etc.).
5. Confirm `FRONTEND_ORIGIN` in Render matches your exact Vercel URL (without a trailing slash).

---

## 4. Creating an Admin Account (Optional)
Register normally in the UI, then run this query in **Neon SQL Editor**:
```sql
UPDATE "users" SET "role" = 'ADMIN' WHERE "email" = 'admin@example.com';
```
