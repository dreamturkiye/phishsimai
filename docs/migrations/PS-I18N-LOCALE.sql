-- PS-I18N-APP — per-account UI locale column.
-- APPLIED 2026-12-01 (verified: users.locale, udt language, default 'en', NOT NULL).
--
-- Applied through Vercel → phishsimai → Storage → phishsim-prod → Query (phishsim-prod is a
-- Vercel-managed Neon store, NOT a project in Kaan's own Neon organization — which is why the Neon
-- MCP connector could not see it and this file sat as "blocked" for a day). Verified afterwards
-- against information_schema with the query below. The Drizzle schema (`drizzle/schema.ts`
-- users.locale), the `users.setLocale` tRPC setter and the AppLayout toggle persistence were wired
-- in the same PR. Kept in the repo as the record of what was run; do NOT re-run blindly — it is
-- idempotent (IF NOT EXISTS), but it is already in place.
--
-- Additive + safe: reuses the existing `language` enum ('en','es','tr'); default 'en' backfills
-- every existing row to 'en', so nothing changes for current English customers.

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "locale" "language" NOT NULL DEFAULT 'en';

-- Verify (per CLAUDE.md: check the object, not the journal):
--   SELECT column_name, data_type, column_default, is_nullable
--   FROM information_schema.columns
--   WHERE table_name = 'users' AND column_name = 'locale';
-- Expected: one row, udt=language, default 'en'::language, NOT NULL.
