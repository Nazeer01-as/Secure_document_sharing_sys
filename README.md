# TrustVault – Secure Document Sharing System

TrustVault is a security-first confidential document sharing platform built with strict backend authorization, private server-side file streaming, immediate access revocation, and a tamper-evident append-only audit trail.

> **Status:** Under active staged development (Phase 2: Project Setup complete).

## Architecture Overview

- **Frontend:** React, TypeScript, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js, Express, TypeScript, Zod, Prisma ORM
- **Database:** PostgreSQL (Supabase) with database-level `audit_logs` immutability triggers
- **Storage:** Private Supabase Storage bucket (streamed exclusively through authorized backend endpoints)

## Project Structure

```text
trustvault/
├── frontend/          # React + Vite + TypeScript SPA
├── backend/           # Express + TypeScript REST API
├── prisma/            # Prisma schema & PostgreSQL migrations
├── tests/             # Automated security & integration tests
├── docs/              # Architecture & security test reports
├── README.md
├── THREATS.md
├── PROMPTS.md
├── .gitignore
└── .env.example
```

## Local Setup

1. Copy `.env.example` to `.env` and fill in your PostgreSQL `DATABASE_URL`, secrets (`SESSION_SECRET`, `CSRF_SECRET`), and Supabase Storage credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma client and run database migrations:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate:deploy
   ```
4. Start backend and frontend development servers:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
