-- PS-SURVEY-01: security-awareness surveys (Anket) — questions, recipients, responses.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/tier2/ensure.ts → ensureTier2Tables).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS surveys (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "createdByUserId" integer NOT NULL,
    "title" varchar(255) NOT NULL,
    "description" text,
    "questions" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "anonymous" boolean NOT NULL DEFAULT false,
    "status" varchar(16) NOT NULL DEFAULT 'draft',
    "language" language NOT NULL DEFAULT 'tr',
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now(),
    "closedAt" timestamptz
  );
CREATE INDEX IF NOT EXISTS surveys_orgId_idx ON surveys ("orgId");
CREATE INDEX IF NOT EXISTS surveys_status_idx ON surveys ("orgId", "status");

CREATE TABLE IF NOT EXISTS survey_recipients (
    id serial PRIMARY KEY,
    "surveyId" integer NOT NULL,
    "orgId" integer NOT NULL,
    "targetId" integer NOT NULL,
    "token" varchar(128) NOT NULL,
    "sentAt" timestamptz,
    "respondedAt" timestamptz,
    "createdAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS survey_recipients_surveyId_idx ON survey_recipients ("surveyId");
CREATE INDEX IF NOT EXISTS survey_recipients_orgId_idx ON survey_recipients ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS survey_recipients_token_uniq ON survey_recipients ("token");

CREATE TABLE IF NOT EXISTS survey_responses (
    id serial PRIMARY KEY,
    "surveyId" integer NOT NULL,
    "orgId" integer NOT NULL,
    "recipientId" integer,
    "answers" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "submittedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS survey_responses_surveyId_idx ON survey_responses ("surveyId");
CREATE INDEX IF NOT EXISTS survey_responses_orgId_idx ON survey_responses ("orgId");

-- VERIFY (expect 3 tables):
--   SELECT table_name FROM information_schema.tables
--    WHERE table_name IN ('surveys','survey_recipients','survey_responses');
