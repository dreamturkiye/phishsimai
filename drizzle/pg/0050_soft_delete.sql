-- PS-TIER3-RECYCLE-01: soft-delete columns for the recycle bin (Çöp Kutusu).
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/db/ensureRuntime.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS "deletedByUserId" integer;
ALTER TABLE targets   ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz;
ALTER TABLE targets   ADD COLUMN IF NOT EXISTS "deletedByUserId" integer;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS "deletedByUserId" integer;

-- VERIFY (expect 3 rows):
--   SELECT table_name FROM information_schema.columns
--    WHERE column_name='deletedAt' AND table_name IN ('campaigns','targets','templates');
