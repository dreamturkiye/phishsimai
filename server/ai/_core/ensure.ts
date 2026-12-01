// PS-AI-CORE — runtime self-heal for the AI-core tables.
//
// WHY: our operator tooling cannot reach phishsim-prod (Neon ep-spring-leaf) and
// `vercel env pull` resolves the WRONG DB (per CLAUDE.md), so we WROTE migrations
// 0036–0040 but cannot apply them by hand. The RUNNING app on Vercel *can* reach
// the prod DB, so this runs the SAME additive, idempotent Postgres DDL once per
// cold start. If the tables already exist (migrations applied), IF NOT EXISTS is a
// no-op. If the DB is unreachable or the statement fails, we swallow the error and
// the calling feature degrades gracefully (its try/catch returns a safe default) —
// the app never breaks because an AI table is missing.
//
// NOTE: unlike server/mia/miaChat.ts's ensureMiaTables (which ships MySQL DDL that
// silently no-ops on Postgres), this DDL is correct Postgres and actually self-heals.
import { sql } from "drizzle-orm";
import { getDb } from "../../db";

let _ensured = false;

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS user_risk_profiles (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "targetId" integer NOT NULL,
     "riskScore" real NOT NULL DEFAULT 50,
     "predictedClickProbability" real NOT NULL DEFAULT 0.5,
     "susceptibilityFactors" jsonb DEFAULT '{}'::jsonb,
     "rationale" jsonb DEFAULT '[]'::jsonb,
     "lastEventType" varchar(32),
     "autoEnqueued" boolean NOT NULL DEFAULT false,
     "language" varchar(2) NOT NULL DEFAULT 'en',
     "lastRecalculatedAt" timestamptz NOT NULL DEFAULT now(),
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS user_risk_profiles_orgId_idx ON user_risk_profiles ("orgId")`,
  `CREATE INDEX IF NOT EXISTS user_risk_profiles_score_idx ON user_risk_profiles ("orgId", "riskScore")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS user_risk_profiles_org_target_uniq ON user_risk_profiles ("orgId", "targetId")`,

  `CREATE TABLE IF NOT EXISTS adaptive_campaigns (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "targetId" integer NOT NULL,
     "recommendedAttackType" varchar(32) NOT NULL,
     "recommendedDifficulty" varchar(16) NOT NULL,
     "recommendedChannel" varchar(16) NOT NULL,
     "reason" text,
     "status" varchar(16) NOT NULL DEFAULT 'planned',
     "language" varchar(2) NOT NULL DEFAULT 'en',
     "riskScoreAtPlan" real,
     "scheduledFor" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS adaptive_campaigns_orgId_idx ON adaptive_campaigns ("orgId")`,
  `CREATE INDEX IF NOT EXISTS adaptive_campaigns_status_idx ON adaptive_campaigns ("orgId", "status")`,
  `CREATE INDEX IF NOT EXISTS adaptive_campaigns_target_idx ON adaptive_campaigns ("targetId")`,

  `CREATE TABLE IF NOT EXISTS vishing_simulations (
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
   )`,
  `CREATE INDEX IF NOT EXISTS vishing_simulations_orgId_idx ON vishing_simulations ("orgId")`,
  `CREATE INDEX IF NOT EXISTS vishing_simulations_status_idx ON vishing_simulations ("orgId", "status")`,

  `CREATE TABLE IF NOT EXISTS micro_training_moments (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "targetId" integer NOT NULL,
     "campaignResultId" integer,
     "trigger" varchar(24) NOT NULL,
     "language" varchar(2) NOT NULL DEFAULT 'en',
     "cuesMissed" jsonb DEFAULT '[]'::jsonb,
     "title" varchar(255) NOT NULL,
     "bodyMarkdown" text NOT NULL,
     "estimatedSeconds" integer NOT NULL DEFAULT 75,
     "deliveredAt" timestamptz,
     "acknowledgedAt" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS micro_training_moments_orgId_idx ON micro_training_moments ("orgId")`,
  `CREATE INDEX IF NOT EXISTS micro_training_moments_target_idx ON micro_training_moments ("targetId")`,

  `CREATE TABLE IF NOT EXISTS reported_phish_templates (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "phishReportId" integer,
     "language" varchar(2) NOT NULL DEFAULT 'en',
     "extractedTtps" jsonb DEFAULT '{}'::jsonb,
     "threatIntelTags" jsonb DEFAULT '[]'::jsonb,
     "generatedTemplateId" integer,
     "status" varchar(24) NOT NULL DEFAULT 'extracted',
     "confidence" real,
     "createdByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS reported_phish_templates_orgId_idx ON reported_phish_templates ("orgId")`,
  `CREATE INDEX IF NOT EXISTS reported_phish_templates_status_idx ON reported_phish_templates ("orgId", "status")`,

  // ── PS-AI-AUTOPILOT additions (idempotent; also authored as migration 0041) ──
  `ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "campaignId" integer`,
  `ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "templateId" integer`,
  `ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "launchedAt" timestamptz`,
  `ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "skipReason" text`,
  `ALTER TABLE adaptive_campaigns ADD COLUMN IF NOT EXISTS "vishingId" integer`,

  `CREATE TABLE IF NOT EXISTS ai_autopilot_settings (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "enabled" boolean NOT NULL DEFAULT false,
     "posture" varchar(16) NOT NULL DEFAULT 'standard',
     "language" varchar(2) NOT NULL DEFAULT 'en',
     "dailyCap" integer NOT NULL DEFAULT 20,
     "weeklyCap" integer NOT NULL DEFAULT 60,
     "cooldownDays" integer NOT NULL DEFAULT 14,
     "autoLaunchBuilder" boolean NOT NULL DEFAULT true,
     "microTrainingOnClick" boolean NOT NULL DEFAULT true,
     "microTrainingOnSubmit" boolean NOT NULL DEFAULT true,
     "reportToSimAuto" boolean NOT NULL DEFAULT true,
     "vishingRequiresApproval" boolean NOT NULL DEFAULT true,
     "enabledAt" timestamptz,
     "pausedAt" timestamptz,
     "updatedByUserId" integer,
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ai_autopilot_settings_org_uniq ON ai_autopilot_settings ("orgId")`,

  `CREATE TABLE IF NOT EXISTS ai_audit_log (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "actor" varchar(16) NOT NULL,
     "capability" varchar(24) NOT NULL,
     "action" varchar(48) NOT NULL,
     "subjectType" varchar(24),
     "subjectId" integer,
     "reason" jsonb NOT NULL,
     "payload" jsonb DEFAULT '{}'::jsonb,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS ai_audit_log_org_created_idx ON ai_audit_log ("orgId", "createdAt")`,

  `CREATE TABLE IF NOT EXISTS ai_usage_daily (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "day" varchar(10) NOT NULL,
     "calls" integer NOT NULL DEFAULT 0,
     "tokensEstimate" integer NOT NULL DEFAULT 0
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_daily_org_day_uniq ON ai_usage_daily ("orgId", "day")`,
];

/**
 * Create the AI-core tables if they are missing. Idempotent; runs its DDL at most once per
 * process. Never throws — on any failure (DB unreachable, permission) the caller's own
 * try/catch returns a safe default and the feature is simply unavailable until the DB is ready.
 */
export async function ensureAiCoreTables(): Promise<boolean> {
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
    console.warn("[ai-core] ensureAiCoreTables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetEnsuredForTest(): void {
  _ensured = false;
}
