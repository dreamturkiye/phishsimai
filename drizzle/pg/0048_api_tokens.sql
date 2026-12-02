-- PS-TIER3-APITOKEN-01: per-org API tokens for the customer READ API. Hashed at rest (shown once).
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/auth/ensureSecurity.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS api_tokens (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "name" varchar(120) NOT NULL,
    "tokenHash" varchar(128) NOT NULL,
    "prefix" varchar(16) NOT NULL,
    "scopes" jsonb NOT NULL DEFAULT '["read"]'::jsonb,
    "createdByUserId" integer NOT NULL,
    "lastUsedAt" timestamptz,
    "revokedAt" timestamptz,
    "createdAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS api_tokens_orgId_idx ON api_tokens ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS api_tokens_tokenHash_uniq ON api_tokens ("tokenHash");

-- VERIFY (expect 1 row 'api_tokens'):
--   SELECT table_name FROM information_schema.tables WHERE table_name = 'api_tokens';
