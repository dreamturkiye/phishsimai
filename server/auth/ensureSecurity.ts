// PS-TIER3 PR-A — runtime self-heal for the account-security tables (org_security_settings,
// user_twofa, api_tokens) + the users.passwordChangedAt column. Same contract as tier2/ensure.ts:
// the operator applies drizzle/pg/0047..0049 via Vercel Storage, but the RUNNING app can reach prod,
// so this runs the SAME additive, idempotent DDL once per cold start. IF NOT EXISTS makes a second
// run a no-op; on any failure we swallow and every caller's own try/catch returns a safe default, so
// the app never breaks because a Tier-3 table is missing pre-apply.
import { sql } from "drizzle-orm";
import { getDb } from "../db";

let _ensured = false;

const STATEMENTS = [
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS "passwordChangedAt" timestamptz`,
  `CREATE TABLE IF NOT EXISTS org_security_settings (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "twoFactorMode" varchar(16) NOT NULL DEFAULT 'optional',
     "pwMinLength" integer NOT NULL DEFAULT 8,
     "pwRequireUppercase" boolean NOT NULL DEFAULT false,
     "pwRequireLowercase" boolean NOT NULL DEFAULT false,
     "pwRequireNumber" boolean NOT NULL DEFAULT false,
     "pwRequireSymbol" boolean NOT NULL DEFAULT false,
     "pwExpiryDays" integer NOT NULL DEFAULT 0,
     "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS org_security_settings_orgId_uniq ON org_security_settings ("orgId")`,
  `CREATE TABLE IF NOT EXISTS user_twofa (
     id serial PRIMARY KEY,
     "userId" integer NOT NULL,
     "secretEnc" text NOT NULL,
     "enabled" boolean NOT NULL DEFAULT false,
     "recoveryCodesHashed" jsonb NOT NULL DEFAULT '[]'::jsonb,
     "usedRecoveryCodes" jsonb NOT NULL DEFAULT '[]'::jsonb,
     "enrolledAt" timestamptz,
     "lastUsedAt" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_twofa_userId_uniq ON user_twofa ("userId")`,
  `CREATE TABLE IF NOT EXISTS api_tokens (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "name" varchar(120) NOT NULL,
     "tokenHash" varchar(128) NOT NULL,
     "prefix" varchar(16) NOT NULL,
     "scopes" jsonb NOT NULL DEFAULT '["read"]'::jsonb,
     "createdByUserId" integer NOT NULL,
     "lastUsedAt" timestamptz,
     "revokedAt" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS api_tokens_orgId_idx ON api_tokens ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS api_tokens_tokenHash_uniq ON api_tokens ("tokenHash")`,
];

/** Create the Tier-3 PR-A security objects if missing. Idempotent; runs at most once per process. */
export async function ensureSecurityTables(): Promise<boolean> {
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
    console.warn("[tier3-security] ensureSecurityTables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetSecurityEnsuredForTest(): void {
  _ensured = false;
}
