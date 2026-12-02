-- PS-TIER3-2FA-01: per-user TOTP two-factor for admin login (optional per org).
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/auth/ensureSecurity.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS user_twofa (
    id serial PRIMARY KEY,
    "userId" integer NOT NULL,
    "secretEnc" text NOT NULL,
    "enabled" boolean NOT NULL DEFAULT false,
    "recoveryCodesHashed" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "usedRecoveryCodes" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "enrolledAt" timestamptz,
    "lastUsedAt" timestamptz,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE UNIQUE INDEX IF NOT EXISTS user_twofa_userId_uniq ON user_twofa ("userId");

-- VERIFY (expect 1 row 'user_twofa'):
--   SELECT table_name FROM information_schema.tables WHERE table_name = 'user_twofa';
