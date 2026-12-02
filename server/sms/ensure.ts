// PS-SMS-01 — runtime self-heal for the SMS tables + the targets.phone column.
//
// WHY: per CLAUDE.md the operator tooling here cannot reach phishsim-prod, so we WRITE the migration
// (drizzle/pg/0054) but the operator applies it via Vercel → Storage → phishsim-prod → Query. The
// RUNNING app on Vercel CAN reach prod, so this runs the SAME additive, idempotent DDL once per cold
// start — closing the window between a deploy and the manual apply. IF NOT EXISTS makes a second run
// a no-op; on any failure we swallow and every caller's own try/catch returns a safe default, so the
// app never breaks because an SMS table is missing (the feature just reports empty / not-ready).
import { sql } from "drizzle-orm";
import { getDb } from "../db";

let _ensured = false;

const STATEMENTS = [
  // targets gain a phone number (the SMS recipient). Additive, nullable — existing rows untouched.
  `ALTER TABLE targets ADD COLUMN IF NOT EXISTS "phone" varchar(32)`,

  // Per-org SMS gateway config. credentialsEnc = AES-256-GCM ciphertext of the credential object.
  `CREATE TABLE IF NOT EXISTS sms_configs (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "provider" varchar(16) NOT NULL DEFAULT 'netgsm',
     "credentialsEnc" text,
     "senderId" varchar(32),
     "enabled" boolean NOT NULL DEFAULT false,
     "lastStatus" varchar(32),
     "lastError" text,
     "lastSendAt" timestamptz,
     "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sms_configs_orgId_uniq ON sms_configs ("orgId")`,

  // Per-org do-not-sms (ret) suppression list. Honoured by the shared SMS floor on every path.
  `CREATE TABLE IF NOT EXISTS org_do_not_sms (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "phone" varchar(32) NOT NULL,
     "reason" varchar(255),
     "source" varchar(16) NOT NULL DEFAULT 'manual',
     "createdByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS org_do_not_sms_orgId_idx ON org_do_not_sms ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS org_do_not_sms_org_phone_uniq ON org_do_not_sms ("orgId", "phone")`,
];

/** Create the SMS objects if missing. Idempotent; runs at most once per process. Never throws. */
export async function ensureSmsTables(): Promise<boolean> {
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
    console.warn("[sms] ensureSmsTables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetSmsEnsuredForTest(): void {
  _ensured = false;
}
