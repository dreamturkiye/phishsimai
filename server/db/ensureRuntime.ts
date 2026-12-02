// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3 — one-time runtime self-heal, invoked from getDb() on first connection.
//
//  WHY HERE AND NOT PER-MODULE
//    CLAUDE.md documents the exact failure this prevents: a drizzle `select()` names every schema
//    column, so adding a column to the schema breaks EVERY select on that table until the DDL is
//    applied. The operator applies migrations out-of-band (Vercel Storage), so between a deploy and
//    that apply, a brand-new column would 500 the app. Running the additive, idempotent DDL ONCE on
//    the first DB connection closes that window for every call site at once — the running app on
//    Vercel can always reach prod even though our tooling here cannot.
//
//    Strictly additive + IF NOT EXISTS, so a second run (or a prod that already applied the
//    migration) is a no-op. Best-effort: a failure is swallowed and the individual guarded queries
//    still degrade safely — we never make getDb throw.
import { sql } from "drizzle-orm";

let _ran = false;

// Canonical additive DDL. Keep in lockstep with drizzle/pg/0047+ and the *.sql files.
const STATEMENTS: string[] = [
  // PR-A — account security
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS "passwordChangedAt" timestamptz`,
  `CREATE TABLE IF NOT EXISTS org_security_settings (
     id serial PRIMARY KEY, "orgId" integer NOT NULL,
     "twoFactorMode" varchar(16) NOT NULL DEFAULT 'optional',
     "pwMinLength" integer NOT NULL DEFAULT 8,
     "pwRequireUppercase" boolean NOT NULL DEFAULT false,
     "pwRequireLowercase" boolean NOT NULL DEFAULT false,
     "pwRequireNumber" boolean NOT NULL DEFAULT false,
     "pwRequireSymbol" boolean NOT NULL DEFAULT false,
     "pwExpiryDays" integer NOT NULL DEFAULT 0,
     "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS org_security_settings_orgId_uniq ON org_security_settings ("orgId")`,
  `CREATE TABLE IF NOT EXISTS user_twofa (
     id serial PRIMARY KEY, "userId" integer NOT NULL,
     "secretEnc" text NOT NULL, "enabled" boolean NOT NULL DEFAULT false,
     "recoveryCodesHashed" jsonb NOT NULL DEFAULT '[]'::jsonb,
     "usedRecoveryCodes" jsonb NOT NULL DEFAULT '[]'::jsonb,
     "enrolledAt" timestamptz, "lastUsedAt" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_twofa_userId_uniq ON user_twofa ("userId")`,
  `CREATE TABLE IF NOT EXISTS api_tokens (
     id serial PRIMARY KEY, "orgId" integer NOT NULL, "name" varchar(120) NOT NULL,
     "tokenHash" varchar(128) NOT NULL, "prefix" varchar(16) NOT NULL,
     "scopes" jsonb NOT NULL DEFAULT '["read"]'::jsonb, "createdByUserId" integer NOT NULL,
     "lastUsedAt" timestamptz, "revokedAt" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS api_tokens_orgId_idx ON api_tokens ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS api_tokens_tokenHash_uniq ON api_tokens ("tokenHash")`,
];

/** Append DDL from other Tier-3 modules (PR-B) without editing this list literal. */
export function registerRuntimeDDL(statements: string[]): void {
  for (const s of statements) if (!STATEMENTS.includes(s)) STATEMENTS.push(s);
}

/** Run the additive self-heal once per process. Never throws. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ensureRuntimeSchema(db: { execute: (q: any) => Promise<unknown> }): Promise<void> {
  if (_ran) return;
  _ran = true; // set first: a transient failure must not make every getDb re-run the whole batch
  try {
    for (const stmt of STATEMENTS) {
      await db.execute(sql.raw(stmt));
    }
  } catch (e) {
    _ran = false; // allow a later retry if the very first attempt failed wholesale
    console.warn("[ensureRuntime] self-heal degraded (guarded queries still safe):", e instanceof Error ? e.message : e);
  }
}

/** Test-only reset. */
export function __resetRuntimeEnsuredForTest(): void { _ran = false; }
