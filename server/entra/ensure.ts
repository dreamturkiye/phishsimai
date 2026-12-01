// PS-ENTRA-DIRSYNC-01 — runtime self-heal for the directory-integration tables.
//
// WHY: per CLAUDE.md the operator tooling cannot reach phishsim-prod (a Vercel-managed Neon store)
// and `vercel env pull` resolves the WRONG DB, so we WROTE migration 0042 but cannot apply it by
// hand from here — the operator applies it via Vercel → Storage → phishsim-prod → Query. The RUNNING
// app on Vercel CAN reach the prod DB, so this runs the SAME additive, idempotent DDL once per cold
// start. If the objects already exist, IF NOT EXISTS is a no-op. If the DB is unreachable or a
// statement fails, we swallow the error and every caller's own try/catch returns a safe default, so
// the app never breaks because a directory table is missing (the feature just reports not-ready).
import { sql } from "drizzle-orm";
import { getDb } from "../db";

let _ensured = false;

const STATEMENTS = [
  // Provenance columns on the shared targets table (additive; CSV/manual rows default to 'manual').
  `ALTER TABLE targets ADD COLUMN IF NOT EXISTS "source" varchar(16) NOT NULL DEFAULT 'manual'`,
  `ALTER TABLE targets ADD COLUMN IF NOT EXISTS "externalId" varchar(128)`,
  `CREATE INDEX IF NOT EXISTS targets_externalId_idx ON targets ("orgId", "externalId")`,

  `CREATE TABLE IF NOT EXISTS entra_connections (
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
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS entra_connections_orgId_uniq ON entra_connections ("orgId")`,

  `CREATE TABLE IF NOT EXISTS entra_sync_runs (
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
   )`,
  `CREATE INDEX IF NOT EXISTS entra_sync_runs_orgId_idx ON entra_sync_runs ("orgId")`,
  `CREATE INDEX IF NOT EXISTS entra_sync_runs_startedAt_idx ON entra_sync_runs ("startedAt")`,
];

/**
 * Create the directory-integration objects if missing. Idempotent; runs at most once per process.
 * Never throws — on any failure the caller degrades gracefully.
 */
export async function ensureEntraTables(): Promise<boolean> {
  if (_ensured) return true;
  try {
    const db = await getDb();
    if (!db) return false;
    for (const stmt of STATEMENTS) {
      await db.execute(sql.raw(stmt));
    }
    _ensured = true;
    return true;
  } catch (e) {
    console.warn("[entra] ensureEntraTables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetEntraEnsuredForTest(): void {
  _ensured = false;
}
