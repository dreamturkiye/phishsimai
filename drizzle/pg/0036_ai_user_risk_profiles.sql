-- PS-AI-CORE-01: Human Risk Scoring — per-target live risk profile.
-- ADDITIVE + IDEMPOTENT. No column is dropped or altered; CREATE ... IF NOT EXISTS only.
-- Credential VALUES are never stored anywhere; risk reads only existing event timestamps.
--
-- VERIFY (expect 1 row):
--   SELECT 1 FROM information_schema.tables
--    WHERE table_name = 'user_risk_profiles';
-- VERIFY columns (expect 'riskScore' and 'predictedClickProbability'):
--   SELECT column_name FROM information_schema.columns
--    WHERE table_name = 'user_risk_profiles'
--      AND column_name IN ('riskScore','predictedClickProbability');

CREATE TABLE IF NOT EXISTS user_risk_profiles (
  id serial PRIMARY KEY,
  "orgId" integer NOT NULL,
  "targetId" integer NOT NULL,
  "riskScore" real NOT NULL DEFAULT 50,
  "predictedClickProbability" real NOT NULL DEFAULT 0.5,
  "susceptibilityFactors" jsonb DEFAULT '{}'::jsonb,
  "rationale" jsonb DEFAULT '[]'::jsonb,
  "lastEventType" varchar(32),
  "autoEnqueued" boolean NOT NULL DEFAULT false,
  "language" varchar(2) NOT NULL DEFAULT 'en',
  "lastRecalculatedAt" timestamptz NOT NULL DEFAULT now(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_risk_profiles_orgId_idx ON user_risk_profiles ("orgId");
CREATE INDEX IF NOT EXISTS user_risk_profiles_score_idx ON user_risk_profiles ("orgId", "riskScore");
CREATE UNIQUE INDEX IF NOT EXISTS user_risk_profiles_org_target_uniq ON user_risk_profiles ("orgId", "targetId");
