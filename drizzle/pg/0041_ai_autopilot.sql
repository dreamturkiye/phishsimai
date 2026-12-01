-- PS-AI-AUTOPILOT: Autopilot settings, AI audit log, per-org LLM budget, adaptive-campaign
-- execution columns. ADDITIVE + IDEMPOTENT (also self-healed at runtime by ensureAiCoreTables).
--
-- VERIFY (expect 3 rows):
--   SELECT table_name FROM information_schema.tables
--    WHERE table_name IN ('ai_autopilot_settings','ai_audit_log','ai_usage_daily');

ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "campaignId" integer;

ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "templateId" integer;

ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "launchedAt" timestamptz;

ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "skipReason" text;

ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "vishingId" integer;

CREATE TABLE IF NOT EXISTS ai_autopilot_settings (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "enabled" boolean NOT NULL DEFAULT false,
     "posture" varchar(16) NOT NULL DEFAULT 'standard',
     "language" varchar(2) NOT NULL DEFAULT 'en',
     "dailyCap" integer NOT NULL DEFAULT 20,
     "weeklyCap" integer NOT NULL DEFAULT 60,
     "cooldownDays" integer NOT NULL DEFAULT 14,
     "autoLaunchBuilder" boolean NOT NULL DEFAULT true,
     "microTrainingOnClick" boolean NOT NULL DEFAULT true,
     "microTrainingOnSubmit" boolean NOT NULL DEFAULT true,
     "reportToSimAuto" boolean NOT NULL DEFAULT true,
     "vishingRequiresApproval" boolean NOT NULL DEFAULT true,
     "enabledAt" timestamptz,
     "pausedAt" timestamptz,
     "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   );

CREATE UNIQUE INDEX IF NOT EXISTS ai_autopilot_settings_org_uniq ON ai_autopilot_settings ("orgId");

CREATE TABLE IF NOT EXISTS ai_audit_log (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "actor" varchar(16) NOT NULL,
     "capability" varchar(24) NOT NULL,
     "action" varchar(48) NOT NULL,
     "subjectType" varchar(24),
     "subjectId" integer,
     "reason" jsonb NOT NULL,
     "payload" jsonb DEFAULT '{}'::jsonb,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   );

CREATE INDEX IF NOT EXISTS ai_audit_log_org_created_idx ON ai_audit_log ("orgId", "createdAt");

CREATE TABLE IF NOT EXISTS ai_usage_daily (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "day" varchar(10) NOT NULL,
     "calls" integer NOT NULL DEFAULT 0,
     "tokensEstimate" integer NOT NULL DEFAULT 0
   );

CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_daily_org_day_uniq ON ai_usage_daily ("orgId", "day");
