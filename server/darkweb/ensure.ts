// PS-DARKWEB-01 — runtime self-heal for the darkweb_exposure_snapshots table.
//
// SAME pattern as server/ai/_core/ensure.ts: our operator tooling cannot apply migrations
// to phishsim-prod by hand (CLAUDE.md), but the RUNNING app on Vercel can reach the DB, so
// this runs the SAME additive, idempotent DDL once per cold start on the hot path. The
// authored migration is drizzle/pg/0055_darkweb_exposure.sql (identical DDL). IF NOT EXISTS
// makes it a no-op once applied; on any failure the caller's try/catch degrades gracefully
// (the panel shows NOT_CHECKED) and the app never breaks because the table is missing.
import { sql } from "drizzle-orm";
import { getDb } from "../db";

let _ensured = false;

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS darkweb_exposure_snapshots (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "scope" varchar(64) NOT NULL DEFAULT 'org',
     "count" integer NOT NULL DEFAULT 0,
     "breaches" jsonb NOT NULL DEFAULT '[]'::jsonb,
     "source" varchar(16) NOT NULL DEFAULT 'none',
     "status" varchar(16) NOT NULL DEFAULT 'not_checked',
     "note" text,
     "checkedAt" timestamptz NOT NULL DEFAULT now(),
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS darkweb_exposure_orgId_idx ON darkweb_exposure_snapshots ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS darkweb_exposure_org_scope_uniq ON darkweb_exposure_snapshots ("orgId", "scope")`,
];

/** Create the snapshot table if missing. Idempotent; at most once per process; never throws. */
export async function ensureDarkwebTables(): Promise<boolean> {
  if (_ensured) return true;
  try {
    const db = await getDb();
    if (!db) return false;
    for (const stmt of STATEMENTS) await db.execute(sql.raw(stmt));
    _ensured = true;
    return true;
  } catch (e) {
    console.warn("[darkweb] ensureDarkwebTables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetDarkwebEnsuredForTest(): void {
  _ensured = false;
}
