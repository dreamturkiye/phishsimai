-- PS-GOOGLE-DIRSYNC-01: Google Workspace directory integration (the Google counterpart to 0042).
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/google/ensure.ts → ensureGoogleTables).
--
-- Apply on prod via Vercel → phishsimai → Storage → phishsim-prod → Query (Read-only OFF), as ONE
-- block. Then VERIFY against information_schema (see the SELECT at the bottom).
--
-- NOTE: targets.source and targets."externalId" (+ index targets_externalId_idx) already come from
-- 0042 (Entra). They are shared provenance columns used by both providers and are NOT re-added here.

-- One connection per org. refreshTokenEnc is AES-256-GCM ciphertext (server/google/crypto.ts),
-- never plaintext, never returned to the client.
CREATE TABLE IF NOT EXISTS google_connections (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "customerId" varchar(64) NOT NULL DEFAULT 'my_customer',
    "hostedDomain" varchar(255),
    "adminEmail" varchar(255),
    "connectedByUserId" integer,
    "refreshTokenEnc" text,
    "scopes" text,
    "status" varchar(16) NOT NULL DEFAULT 'connected',
    "lastSyncAt" timestamptz,
    "lastSyncTrigger" varchar(16),
    "lastImported" integer NOT NULL DEFAULT 0,
    "lastSkipped" integer NOT NULL DEFAULT 0,
    "lastRemoved" integer NOT NULL DEFAULT 0,
    "lastError" text,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );

CREATE UNIQUE INDEX IF NOT EXISTS google_connections_orgId_uniq ON google_connections ("orgId");

-- Per-sync audit so "last sync" counts are real.
CREATE TABLE IF NOT EXISTS google_sync_runs (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "trigger" varchar(16) NOT NULL,
    "status" varchar(16) NOT NULL,
    "imported" integer NOT NULL DEFAULT 0,
    "reactivated" integer NOT NULL DEFAULT 0,
    "skipped" integer NOT NULL DEFAULT 0,
    "removed" integer NOT NULL DEFAULT 0,
    "scanned" integer NOT NULL DEFAULT 0,
    "skippedDomains" jsonb DEFAULT '[]'::jsonb,
    "error" text,
    "startedAt" timestamptz NOT NULL DEFAULT now(),
    "finishedAt" timestamptz
  );

CREATE INDEX IF NOT EXISTS google_sync_runs_orgId_idx ON google_sync_runs ("orgId");

CREATE INDEX IF NOT EXISTS google_sync_runs_startedAt_idx ON google_sync_runs ("startedAt");

-- VERIFY (expect 2 tables):
--   SELECT table_name FROM information_schema.tables
--    WHERE table_name IN ('google_connections','google_sync_runs');
--   (targets.source / targets."externalId" were already verified under 0042.)
