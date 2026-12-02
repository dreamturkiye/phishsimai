-- PS-TIER3-SIEM-01: per-org SIEM webhook export config (CEF or JSON). Auth header encrypted at rest.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/db/ensureRuntime.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS siem_configs (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "enabled" boolean NOT NULL DEFAULT false,
    "endpointUrl" text,
    "format" varchar(8) NOT NULL DEFAULT 'json',
    "authHeaderName" varchar(64),
    "authHeaderEnc" text,
    "events" jsonb NOT NULL DEFAULT '["sent","click","credential","report","training_complete"]'::jsonb,
    "lastStatus" integer,
    "lastError" text,
    "lastDeliveryAt" timestamptz,
    "updatedByUserId" integer,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE UNIQUE INDEX IF NOT EXISTS siem_configs_orgId_uniq ON siem_configs ("orgId");

-- VERIFY (expect 1):
--   SELECT table_name FROM information_schema.tables WHERE table_name = 'siem_configs';
