-- PS-TIER3-DNE-01: per-org do-not-email suppression list, honored by the shared compliance floor.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/db/ensureRuntime.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS org_do_not_email (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "email" varchar(320) NOT NULL,
    "kind" varchar(16) NOT NULL DEFAULT 'person',
    "reason" varchar(255),
    "createdByUserId" integer,
    "createdAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS org_do_not_email_orgId_idx ON org_do_not_email ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS org_do_not_email_org_email_uniq ON org_do_not_email ("orgId", "email");

-- VERIFY (expect 1):
--   SELECT table_name FROM information_schema.tables WHERE table_name = 'org_do_not_email';
