# TrustVault Architecture Notes

- **Session Store:** Opaque 32-byte random tokens stored as SHA-256 hashes in PostgreSQL (`sessions`).
- **Audit Hash Chain:** `audit_logs` uses `sequence_num` (`BIGSERIAL`) and a transaction-scoped PostgreSQL advisory lock (`pg_advisory_xact_lock`) to guarantee a single linear SHA-256 chain without concurrent forks, backed by `BEFORE UPDATE` and `BEFORE DELETE` triggers.
- **Storage Access:** Private Supabase Storage bucket accessed solely by the backend using `SUPABASE_SERVICE_ROLE_KEY`. Zero signed URLs or public URLs are issued to clients.
