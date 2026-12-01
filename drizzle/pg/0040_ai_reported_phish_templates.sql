-- PS-AI-CORE-05: Report-to-Simulation loop — TTP extraction + threat-intel tags +
-- the lookalike template generated from a user-reported suspicious email.
-- ADDITIVE + IDEMPOTENT.
--
-- VERIFY (expect 1 row):
--   SELECT 1 FROM information_schema.tables
--    WHERE table_name = 'reported_phish_templates';

CREATE TABLE IF NOT EXISTS reported_phish_templates (
  id serial PRIMARY KEY,
  "orgId" integer NOT NULL,
  "phishReportId" integer,
  "language" varchar(2) NOT NULL DEFAULT 'en',
  "extractedTtps" jsonb DEFAULT '{}'::jsonb,
  "threatIntelTags" jsonb DEFAULT '[]'::jsonb,
  "generatedTemplateId" integer,
  "status" varchar(24) NOT NULL DEFAULT 'extracted',
  "confidence" real,
  "createdByUserId" integer,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reported_phish_templates_orgId_idx ON reported_phish_templates ("orgId");
CREATE INDEX IF NOT EXISTS reported_phish_templates_status_idx ON reported_phish_templates ("orgId", "status");
