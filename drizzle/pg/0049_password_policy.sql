-- PS-TIER3-PWPOLICY-01: per-org security settings (2FA mode + configurable password policy)
-- and users.passwordChangedAt (for password expiry).
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/auth/ensureSecurity.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

ALTER TABLE users ADD COLUMN IF NOT EXISTS "passwordChangedAt" timestamptz;

CREATE TABLE IF NOT EXISTS org_security_settings (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "twoFactorMode" varchar(16) NOT NULL DEFAULT 'optional',
    "pwMinLength" integer NOT NULL DEFAULT 8,
    "pwRequireUppercase" boolean NOT NULL DEFAULT false,
    "pwRequireLowercase" boolean NOT NULL DEFAULT false,
    "pwRequireNumber" boolean NOT NULL DEFAULT false,
    "pwRequireSymbol" boolean NOT NULL DEFAULT false,
    "pwExpiryDays" integer NOT NULL DEFAULT 0,
    "updatedByUserId" integer,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE UNIQUE INDEX IF NOT EXISTS org_security_settings_orgId_uniq ON org_security_settings ("orgId");

-- VERIFY (expect column + table):
--   SELECT column_name FROM information_schema.columns WHERE table_name='users' AND column_name='passwordChangedAt';
--   SELECT table_name FROM information_schema.tables WHERE table_name = 'org_security_settings';
