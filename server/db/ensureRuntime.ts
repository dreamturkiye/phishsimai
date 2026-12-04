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

  // PR-B — recycle bin (soft-delete), do-not-email, SIEM, certificates
  `ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz`,
  `ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS "deletedByUserId" integer`,
  `ALTER TABLE targets ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz`,
  `ALTER TABLE targets ADD COLUMN IF NOT EXISTS "deletedByUserId" integer`,
  `ALTER TABLE templates ADD COLUMN IF NOT EXISTS "deletedAt" timestamptz`,
  `ALTER TABLE templates ADD COLUMN IF NOT EXISTS "deletedByUserId" integer`,
  `CREATE TABLE IF NOT EXISTS org_do_not_email (
     id serial PRIMARY KEY, "orgId" integer NOT NULL, "email" varchar(320) NOT NULL,
     "kind" varchar(16) NOT NULL DEFAULT 'person', "reason" varchar(255),
     "createdByUserId" integer, "createdAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS org_do_not_email_orgId_idx ON org_do_not_email ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS org_do_not_email_org_email_uniq ON org_do_not_email ("orgId", "email")`,
  `CREATE TABLE IF NOT EXISTS siem_configs (
     id serial PRIMARY KEY, "orgId" integer NOT NULL, "enabled" boolean NOT NULL DEFAULT false,
     "endpointUrl" text, "format" varchar(8) NOT NULL DEFAULT 'json',
     "authHeaderName" varchar(64), "authHeaderEnc" text,
     "events" jsonb NOT NULL DEFAULT '["sent","click","credential","report","training_complete"]'::jsonb,
     "lastStatus" integer, "lastError" text, "lastDeliveryAt" timestamptz, "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS siem_configs_orgId_uniq ON siem_configs ("orgId")`,
  // PS-SIEM-PRESETS-01 — named-vendor quick-connect preset id. A drizzle select on siem_configs
  // names every column, so this must exist the instant a new deploy runs (before the operator
  // applies drizzle/pg/0056 by hand). Additive + nullable.
  `ALTER TABLE siem_configs ADD COLUMN IF NOT EXISTS "vendor" varchar(48)`,
  `CREATE TABLE IF NOT EXISTS training_certificates (
     id serial PRIMARY KEY, "orgId" integer NOT NULL, "certId" varchar(40) NOT NULL,
     "targetId" integer, "userId" integer, "recipientName" varchar(255) NOT NULL,
     "moduleId" integer, "moduleTitle" varchar(255) NOT NULL, "score" integer NOT NULL,
     "grade" varchar(2) NOT NULL, "language" language NOT NULL DEFAULT 'tr',
     "issuedByUserId" integer, "issuedAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS training_certificates_orgId_idx ON training_certificates ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS training_certificates_certId_uniq ON training_certificates ("certId")`,

  // PS-SMS-01 — SMS send path. targets.phone MUST be here (a drizzle select on targets names every
  // column, so the column has to exist the instant a new deploy runs, before the operator applies
  // drizzle/pg/0054 by hand). The two SMS tables are additive/degrading but kept here too so the
  // whole feature is schema-safe on first connection.
  `ALTER TABLE targets ADD COLUMN IF NOT EXISTS "phone" varchar(32)`,
  // PS-MSP-WL-01 — per-client white-label branding (drizzle/pg/0057). A drizzle select on
  // msp_customer_orgs names every column, so these must exist the instant a new deploy runs,
  // before the operator applies 0057 by hand. Additive + nullable; absent = MSP-brand fallback.
  `ALTER TABLE msp_customer_orgs ADD COLUMN IF NOT EXISTS "brandName" varchar(128)`,
  `ALTER TABLE msp_customer_orgs ADD COLUMN IF NOT EXISTS "brandLogoUrl" text`,
  `ALTER TABLE msp_customer_orgs ADD COLUMN IF NOT EXISTS "brandPrimaryColor" varchar(16)`,
  `CREATE TABLE IF NOT EXISTS sms_configs (
     id serial PRIMARY KEY, "orgId" integer NOT NULL,
     "provider" varchar(16) NOT NULL DEFAULT 'netgsm', "credentialsEnc" text,
     "senderId" varchar(32), "enabled" boolean NOT NULL DEFAULT false,
     "lastStatus" varchar(32), "lastError" text, "lastSendAt" timestamptz,
     "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sms_configs_orgId_uniq ON sms_configs ("orgId")`,
  `CREATE TABLE IF NOT EXISTS org_do_not_sms (
     id serial PRIMARY KEY, "orgId" integer NOT NULL, "phone" varchar(32) NOT NULL,
     "reason" varchar(255), "source" varchar(16) NOT NULL DEFAULT 'manual',
     "createdByUserId" integer, "createdAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS org_do_not_sms_orgId_idx ON org_do_not_sms ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS org_do_not_sms_org_phone_uniq ON org_do_not_sms ("orgId", "phone")`,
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
