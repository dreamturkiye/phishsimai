-- PS-MSP-WL-01 — per-client white-label branding on the MSP↔client link.
-- Additive + idempotent (IF NOT EXISTS), mirrored in server/db/ensureRuntime.ts so a new deploy is
-- schema-safe before this is applied by hand to prod via the Vercel Storage Query path.
ALTER TABLE msp_customer_orgs ADD COLUMN IF NOT EXISTS "brandName" varchar(128);
ALTER TABLE msp_customer_orgs ADD COLUMN IF NOT EXISTS "brandLogoUrl" text;
ALTER TABLE msp_customer_orgs ADD COLUMN IF NOT EXISTS "brandPrimaryColor" varchar(16);
