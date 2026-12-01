-- PS-AI-CORE-02: Adaptive Autonomous Orchestrator — recommendation queue.
-- ADDITIVE + IDEMPOTENT.
--
-- VERIFY (expect 1 row):
--   SELECT 1 FROM information_schema.tables
--    WHERE table_name = 'adaptive_campaigns';

CREATE TABLE IF NOT EXISTS adaptive_campaigns (
  id serial PRIMARY KEY,
  "orgId" integer NOT NULL,
  "targetId" integer NOT NULL,
  "recommendedAttackType" varchar(32) NOT NULL,
  "recommendedDifficulty" varchar(16) NOT NULL,
  "recommendedChannel" varchar(16) NOT NULL,
  "reason" text,
  "status" varchar(16) NOT NULL DEFAULT 'planned',
  "language" varchar(2) NOT NULL DEFAULT 'en',
  "riskScoreAtPlan" real,
  "scheduledFor" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS adaptive_campaigns_orgId_idx ON adaptive_campaigns ("orgId");
CREATE INDEX IF NOT EXISTS adaptive_campaigns_status_idx ON adaptive_campaigns ("orgId", "status");
CREATE INDEX IF NOT EXISTS adaptive_campaigns_target_idx ON adaptive_campaigns ("targetId");
