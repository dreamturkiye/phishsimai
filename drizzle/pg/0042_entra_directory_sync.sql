-- PS-ENTRA-DIRSYNC-01: Microsoft Entra ID / Microsoft 365 directory integration.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/entra/ensure.ts → ensureEntraTables).
--
-- Apply on prod via Vercel → phishsimai → Storage → phishsim-prod → Query (Read-only OFF), as ONE
-- block. Then VERIFY against information_schema (see the SELECT at the bottom).

-- Provenance on the shared targets table so a resync can claim/reactivate/deactivate only the rows
-- it owns (source='entra'), never the manual/CSV ones (source='manual').
ALTER TABLE targets ADD COLUMN IF NOT EXISTS "source" varchar(16) NOT NULL DEFAULT 'manual';

ALTER TABLE targets ADD COLUMN IF NOT EXISTS "externalId" varchar(128);

CREATE INDEX IF NOT EXISTS targets_externalId_idx ON targets ("orgId", "externalId");

-- One connection per org. refreshTokenEnc is AES-256-GCM ciphertext (server/entra/crypto.ts),
-- never plaintext, never returned to the client.
CREATE TABLE IF NOT EXISTS entra_connections (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "tenantId" varchar(64) NOT NULL,
    "tenantDisplayName" varchar(255),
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

CREATE UNIQUE INDEX IF NOT EXISTS entra_connections_orgId_uniq ON entra_connections ("orgId");

-- Per-sync audit so "last sync" counts are real.
CREATE TABLE IF NOT EXISTS entra_sync_runs (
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

CREATE INDEX IF NOT EXISTS entra_sync_runs_orgId_idx ON entra_sync_runs ("orgId");

CREATE INDEX IF NOT EXISTS entra_sync_runs_startedAt_idx ON entra_sync_runs ("startedAt");

-- VERIFY (expect 2 tables + the 2 target columns):
--   SELECT table_name FROM information_schema.tables
--    WHERE table_name IN ('entra_connections','entra_sync_runs');
--   SELECT column_name FROM information_schema.columns
--    WHERE table_name='targets' AND column_name IN ('source','externalId');
