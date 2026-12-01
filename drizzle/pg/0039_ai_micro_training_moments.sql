-- PS-AI-CORE-04: Instant Personalized Micro-Training — 60–90s module generated on
-- click / credential-submit, in the target's language. ADDITIVE + IDEMPOTENT.
--
-- VERIFY (expect 1 row):
--   SELECT 1 FROM information_schema.tables
--    WHERE table_name = 'micro_training_moments';

CREATE TABLE IF NOT EXISTS micro_training_moments (
  id serial PRIMARY KEY,
  "orgId" integer NOT NULL,
  "targetId" integer NOT NULL,
  "campaignResultId" integer,
  "trigger" varchar(24) NOT NULL,
  "language" varchar(2) NOT NULL DEFAULT 'en',
  "cuesMissed" jsonb DEFAULT '[]'::jsonb,
  "title" varchar(255) NOT NULL,
  "bodyMarkdown" text NOT NULL,
  "estimatedSeconds" integer NOT NULL DEFAULT 75,
  "deliveredAt" timestamptz,
  "acknowledgedAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS micro_training_moments_orgId_idx ON micro_training_moments ("orgId");
CREATE INDEX IF NOT EXISTS micro_training_moments_target_idx ON micro_training_moments ("targetId");
