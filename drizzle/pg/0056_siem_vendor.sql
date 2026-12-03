-- PS-SIEM-PRESETS-01: named-vendor SIEM quick-connect presets.
-- Adds a nullable `vendor` column to siem_configs holding the selected preset id
-- (shared/siemPresets.ts; null = custom/generic). The preset only prefills format +
-- auth-header name + endpoint placeholder; the webhook/CEF transport is unchanged.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/db/ensureRuntime.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

ALTER TABLE siem_configs ADD COLUMN IF NOT EXISTS "vendor" varchar(48);

-- VERIFY (expect 1):
--   SELECT column_name FROM information_schema.columns
--   WHERE table_name = 'siem_configs' AND column_name = 'vendor';
