# TrustVault Deployment Guide (Supabase + Render + Vercel)

Follow these steps to deploy TrustVault with real persistent PostgreSQL, private file storage, HTTPS, and cross-origin `HttpOnly; Secure; SameSite=None` cookies.

---

## 1. Supabase (PostgreSQL + Private Storage)
1. Create a new Supabase project at <https://supabase.com>.
2. Copy the **Database Connection String** (URI) from **Project Settings → Database** into `DATABASE_URL`.
   *(If using Supabase's Session Pooler on port `5432` or direct connection, `prisma migrate deploy` works directly.)*
3. Go to **Storage → New Bucket**:
   - Bucket Name: `trustvault-documents`
   - **Public bucket**: **OFF (Private)** — keep all files completely private.
4. From **Project Settings → API**, copy:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY` *(Backend only! Never expose in frontend/GitHub.)*

---

## 2. Render (Backend Express API)
1. Connect your **private** GitHub repository (`Nazeer01-as/Secure_document_sharing_sys`) in Render using the included [render.yaml](file:///d:/secure_documents/render.yaml) Blueprint (or create a Web Service from the repo root).
2. Set environment variables in Render:
   - `NODE_ENV=production`
   - `PORT=4000`
   - `DATABASE_URL=<your-supabase-postgres-uri>`
   - `FRONTEND_ORIGIN=https://<your-vercel-domain>.vercel.app`
   - `SESSION_SECRET=<random-64-char-hex>`
   - `CSRF_SECRET=<random-64-char-hex>`
   - `SUPABASE_URL=<your-supabase-url>`
   - `SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>`
   - `SUPABASE_STORAGE_BUCKET=trustvault-documents`
3. Deploy and verify `GET https://<your-render-service>.onrender.com/api/health` returns `200 OK`.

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
Register normally in the UI, then promote the account in Supabase SQL Editor:
```sql
UPDATE "users" SET "role" = 'ADMIN' WHERE "email" = 'admin@example.com';
```
