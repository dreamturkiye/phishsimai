// PS-TIER2 — runtime self-heal for the three Tier-2 feature tables (USB-drop, surveys, policy-ack).
//
// WHY: per CLAUDE.md the operator tooling cannot reach phishsim-prod from here, so we WRITE the
// migrations (drizzle/pg/0044..0046) but the operator applies them via Vercel → Storage →
// phishsim-prod → Query. The RUNNING app on Vercel CAN reach the prod DB, so this runs the SAME
// additive, idempotent DDL once per cold start. IF NOT EXISTS makes a second run a no-op; on any
// failure we swallow and every caller's own try/catch returns a safe default, so the app never
// breaks because a Tier-2 table is missing (the feature just reports empty / not-ready).
import { sql } from "drizzle-orm";
import { getDb } from "../db";

let _ensured = false;

const STATEMENTS = [
  // USB-drop
  `ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS "campaignType" varchar(16) NOT NULL DEFAULT 'email'`,
  `CREATE TABLE IF NOT EXISTS usb_campaign_artifacts (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "campaignId" integer NOT NULL,
     "targetId" integer NOT NULL,
     "campaignResultId" integer,
     "trackingToken" varchar(128) NOT NULL,
     "fileName" varchar(255) NOT NULL,
     "openedAt" timestamptz,
     "openIp" varchar(45),
     "openUa" text,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS usb_campaign_artifacts_orgId_idx ON usb_campaign_artifacts ("orgId")`,
  `CREATE INDEX IF NOT EXISTS usb_campaign_artifacts_campaignId_idx ON usb_campaign_artifacts ("campaignId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS usb_campaign_artifacts_token_uniq ON usb_campaign_artifacts ("trackingToken")`,

  // Surveys
  `CREATE TABLE IF NOT EXISTS surveys (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "createdByUserId" integer NOT NULL,
     "title" varchar(255) NOT NULL,
     "description" text,
     "questions" jsonb NOT NULL DEFAULT '[]'::jsonb,
     "anonymous" boolean NOT NULL DEFAULT false,
     "status" varchar(16) NOT NULL DEFAULT 'draft',
     "language" language NOT NULL DEFAULT 'tr',
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now(),
     "closedAt" timestamptz
   )`,
  `CREATE INDEX IF NOT EXISTS surveys_orgId_idx ON surveys ("orgId")`,
  `CREATE INDEX IF NOT EXISTS surveys_status_idx ON surveys ("orgId", "status")`,
  `CREATE TABLE IF NOT EXISTS survey_recipients (
     id serial PRIMARY KEY,
     "surveyId" integer NOT NULL,
     "orgId" integer NOT NULL,
     "targetId" integer NOT NULL,
     "token" varchar(128) NOT NULL,
     "sentAt" timestamptz,
     "respondedAt" timestamptz,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS survey_recipients_surveyId_idx ON survey_recipients ("surveyId")`,
  `CREATE INDEX IF NOT EXISTS survey_recipients_orgId_idx ON survey_recipients ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS survey_recipients_token_uniq ON survey_recipients ("token")`,
  `CREATE TABLE IF NOT EXISTS survey_responses (
     id serial PRIMARY KEY,
     "surveyId" integer NOT NULL,
     "orgId" integer NOT NULL,
     "recipientId" integer,
     "answers" jsonb NOT NULL DEFAULT '{}'::jsonb,
     "submittedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS survey_responses_surveyId_idx ON survey_responses ("surveyId")`,
  `CREATE INDEX IF NOT EXISTS survey_responses_orgId_idx ON survey_responses ("orgId")`,

  // Policy acknowledgments
  `CREATE TABLE IF NOT EXISTS policy_acknowledgments (
     id serial PRIMARY KEY,
     "orgId" integer NOT NULL,
     "createdByUserId" integer NOT NULL,
     "title" varchar(255) NOT NULL,
     "bodyHtml" text NOT NULL,
     "documentUrl" text,
     "trainingModuleId" integer,
     "trainingWhen" varchar(8),
     "repeatInterval" varchar(8) NOT NULL DEFAULT 'once',
     "scheduleCronTaskUid" varchar(65),
     "currentCycle" integer NOT NULL DEFAULT 0,
     "lastSentAt" timestamptz,
     "nextRunAt" timestamptz,
     "status" varchar(16) NOT NULL DEFAULT 'draft',
     "language" language NOT NULL DEFAULT 'tr',
     "createdAt" timestamptz NOT NULL DEFAULT now(),
     "updatedAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS policy_acknowledgments_orgId_idx ON policy_acknowledgments ("orgId")`,
  `CREATE INDEX IF NOT EXISTS policy_acknowledgments_status_idx ON policy_acknowledgments ("orgId", "status")`,
  `CREATE TABLE IF NOT EXISTS policy_ack_records (
     id serial PRIMARY KEY,
     "policyId" integer NOT NULL,
     "orgId" integer NOT NULL,
     "targetId" integer NOT NULL,
     "token" varchar(128) NOT NULL,
     "cycle" integer NOT NULL DEFAULT 1,
     "sentAt" timestamptz,
     "acknowledgedAt" timestamptz,
     "ip" varchar(45),
     "ua" text,
     "createdAt" timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS policy_ack_records_policyId_idx ON policy_ack_records ("policyId")`,
  `CREATE INDEX IF NOT EXISTS policy_ack_records_orgId_idx ON policy_ack_records ("orgId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS policy_ack_records_token_uniq ON policy_ack_records ("token")`,
];

/** Create the Tier-2 objects if missing. Idempotent; runs at most once per process. Never throws. */
export async function ensureTier2Tables(): Promise<boolean> {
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
    console.warn("[tier2] ensureTier2Tables (will degrade gracefully):", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Test-only hook to reset the one-shot guard. */
export function __resetTier2EnsuredForTest(): void {
  _ensured = false;
}
