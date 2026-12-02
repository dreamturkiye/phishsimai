-- PS-POLICY-ACK-01: policy-acknowledgment flow — notice + "Okudum, anladım" record, repeat schedule.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/tier2/ensure.ts → ensureTier2Tables).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS policy_acknowledgments (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "createdByUserId" integer NOT NULL,
    "title" varchar(255) NOT NULL,
    "bodyHtml" text NOT NULL,
    "documentUrl" text,
    "trainingModuleId" integer,
    "trainingWhen" varchar(8),
    "repeatInterval" varchar(8) NOT NULL DEFAULT 'once',
    "scheduleCronTaskUid" varchar(65),
    "currentCycle" integer NOT NULL DEFAULT 0,
    "lastSentAt" timestamptz,
    "nextRunAt" timestamptz,
    "status" varchar(16) NOT NULL DEFAULT 'draft',
    "language" language NOT NULL DEFAULT 'tr',
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS policy_acknowledgments_orgId_idx ON policy_acknowledgments ("orgId");
CREATE INDEX IF NOT EXISTS policy_acknowledgments_status_idx ON policy_acknowledgments ("orgId", "status");

CREATE TABLE IF NOT EXISTS policy_ack_records (
    id serial PRIMARY KEY,
    "policyId" integer NOT NULL,
    "orgId" integer NOT NULL,
    "targetId" integer NOT NULL,
    "token" varchar(128) NOT NULL,
    "cycle" integer NOT NULL DEFAULT 1,
    "sentAt" timestamptz,
    "acknowledgedAt" timestamptz,
    "ip" varchar(45),
    "ua" text,
    "createdAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS policy_ack_records_policyId_idx ON policy_ack_records ("policyId");
CREATE INDEX IF NOT EXISTS policy_ack_records_orgId_idx ON policy_ack_records ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS policy_ack_records_token_uniq ON policy_ack_records ("token");

-- VERIFY (expect 2 tables):
--   SELECT table_name FROM information_schema.tables
--    WHERE table_name IN ('policy_acknowledgments','policy_ack_records');
