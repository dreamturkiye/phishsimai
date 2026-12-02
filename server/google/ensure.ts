// PS-GOOGLE-DIRSYNC-01 — runtime self-heal for the Google directory-integration tables.
//
// WHY: per CLAUDE.md the operator tooling cannot reach phishsim-prod (a Vercel-managed Neon store)
// and `vercel env pull` resolves the WRONG DB, so we WROTE migration 0043 but cannot apply it by
// hand from here — the operator applies it via Vercel → Storage → phishsim-prod → Query. The RUNNING
// app on Vercel CAN reach the prod DB, so this runs the SAME additive, idempotent DDL once per cold
// start. If the objects already exist, IF NOT EXISTS is a no-op. If the DB is unreachable or a
// statement fails, we swallow the error and every caller's own try/catch returns a safe default, so
// the app never breaks because a directory table is missing (the feature just reports not-ready).
//
// NOTE: targets.source / targets."externalId" (+ index) already come from 0042 (Entra). We do NOT
// re-add them here — they are shared provenance columns used by both providers.
import { sql } from "drizzle-orm";
import { getDb } from "../db";

let _ensured = false;

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS google_connections (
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
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS google_connections_orgId_uniq ON google_connections ("orgId")`,

  `CREATE TABLE IF NOT EXISTS google_sync_runs (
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
  `CREATE INDEX IF NOT EXISTS google_sync_runs_orgId_idx ON google_sync_runs ("orgId")`,
  `CREATE INDEX IF NOT EXISTS google_sync_runs_startedAt_idx ON google_sync_runs ("startedAt")`,
];

/**
 * Create the Google directory-integration objects if missing. Idempotent; runs at most once per
 * process. Never throws — on any failure the caller degrades gracefully.
 */
export async function ensureGoogleTables(): Promise<boolean> {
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
    console.warn("[google] ensureGoogleTables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetGoogleEnsuredForTest(): void {
  _ensured = false;
}
