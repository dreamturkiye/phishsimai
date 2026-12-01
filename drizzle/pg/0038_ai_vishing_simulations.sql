-- PS-AI-CORE-03: Vishing pipeline — script + synthetic generic-voice audio for
-- AUTHORIZED internal training only. The voice is a generic synthetic TTS voice;
-- this table has no column for a real person's voiceprint/likeness by design.
-- ADDITIVE + IDEMPOTENT.
--
-- VERIFY (expect 1 row):
--   SELECT 1 FROM information_schema.tables
--    WHERE table_name = 'vishing_simulations';

CREATE TABLE IF NOT EXISTS vishing_simulations (
  id serial PRIMARY KEY,
  "orgId" integer NOT NULL,
  "campaignId" integer,
  "targetId" integer,
  "language" varchar(2) NOT NULL DEFAULT 'en',
  "scenario" text NOT NULL,
  "scriptText" text NOT NULL,
  "callerPretext" varchar(255),
  "voiceId" varchar(64),
  "synthProvider" varchar(32) NOT NULL DEFAULT 'elevenlabs',
  "audioStorageKey" varchar(512),
  "audioUrl" text,
  "durationSeconds" integer,
  "status" varchar(16) NOT NULL DEFAULT 'draft',
  "createdByUserId" integer,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vishing_simulations_orgId_idx ON vishing_simulations ("orgId");
CREATE INDEX IF NOT EXISTS vishing_simulations_status_idx ON vishing_simulations ("orgId", "status");
