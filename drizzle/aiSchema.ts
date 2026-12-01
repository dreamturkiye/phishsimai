// PS-AI-CORE — Drizzle table definitions for the six new CORE AI capabilities.
//
// ADDITIVE ONLY. These tables are created in prod by the matching migrations
// drizzle/pg/0036..0040 AND self-healed at runtime by ensureAiCoreTables()
// (server/ai/_core/ensure.ts) using idempotent `CREATE TABLE IF NOT EXISTS`.
// Column naming follows the PRODUCT tables (camelCase quoted identifiers:
// orgId, targetId, createdAt), so joins against campaign_results / targets /
// templates stay consistent.
//
// SAFETY SCOPING baked into the data model:
//   • Generated phishing content uses INVENTED lookalike brands only (never a real
//     brand/logo). Enforced in server/ai/_core/guardrails.ts, not in the schema.
//   • Vishing is a synthetic, generic TTS voice for authorized internal training
//     only — never a clone of a real named individual. vishing_simulations has no
//     column that could carry a real person's voiceprint/likeness by design.
//   • Credential submissions are NEVER stored. Risk signals read only the EVENT
//     timestamps already on campaign_results (credentialSubmittedAt), never values.
import {
  boolean,
  integer,
  serial,
  pgTable,
  text,
  timestamp,
  varchar,
  jsonb,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── 1. User Risk Profiles ─────────────────────────────────────────────────────
// A live 0–100 human-risk score per employee (target), recalculated after every
// open / click / report / training event. susceptibilityFactors is an explainable
// breakdown; predictedClickProbability is a 0–1 estimate. autoEnqueued marks a
// target the orchestrator has picked up as top-risk.
export const userRiskProfiles = pgTable("user_risk_profiles", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  riskScore: real("riskScore").default(50).notNull(),              // 0 = safe, 100 = high risk
  predictedClickProbability: real("predictedClickProbability").default(0.5).notNull(), // 0..1
  // Explainable factors, e.g. { clickRate: 0.4, reportRate: 0.1, trainingGap: 0.2, recency: 0.3 }
  susceptibilityFactors: jsonb("susceptibilityFactors").$type<Record<string, number>>().default({}),
  // Short human-readable rationale lines (localized to the org language).
  rationale: jsonb("rationale").$type<string[]>().default([]),
  lastEventType: varchar("lastEventType", { length: 32 }),         // open|click|submit|report|training
  autoEnqueued: boolean("autoEnqueued").default(false).notNull(),  // picked up by the orchestrator
  language: varchar("language", { length: 2 }).default("en").notNull(),
  lastRecalculatedAt: timestamp("lastRecalculatedAt", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("user_risk_profiles_orgId_idx").on(t.orgId),
  index("user_risk_profiles_score_idx").on(t.orgId, t.riskScore),
  uniqueIndex("user_risk_profiles_org_target_uniq").on(t.orgId, t.targetId),
]);
export type UserRiskProfile = typeof userRiskProfiles.$inferSelect;

// ─── 2. Adaptive Campaigns ──────────────────────────────────────────────────────
// The orchestrator's recommendation queue: for a high-risk target, the next
// simulation type / difficulty / channel, with the reason it was chosen.
export const adaptiveCampaigns = pgTable("adaptive_campaigns", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  recommendedAttackType: varchar("recommendedAttackType", { length: 32 }).notNull(), // credential_harvest|link_click|attachment|smishing|vishing|pretexting
  recommendedDifficulty: varchar("recommendedDifficulty", { length: 16 }).notNull(), // easy|medium|hard
  recommendedChannel: varchar("recommendedChannel", { length: 16 }).notNull(),       // email|sms|vishing
  reason: text("reason"),
  status: varchar("status", { length: 16 }).default("planned").notNull(),            // planned|enqueued|sent|skipped
  language: varchar("language", { length: 2 }).default("en").notNull(),
  riskScoreAtPlan: real("riskScoreAtPlan"),
  scheduledFor: timestamp("scheduledFor", { withTimezone: true }),
  // PS-AI-AUTOPILOT: execution columns. status gains launching|launched|awaiting_approval|skipped.
  // campaignId/templateId link the real campaign the Autopilot created; launchedAt stamps the send;
  // skipReason is the plain-language reason a plan was NOT executed (cap, cooldown, no template…).
  campaignId: integer("campaignId"),
  templateId: integer("templateId"),
  launchedAt: timestamp("launchedAt", { withTimezone: true }),
  skipReason: text("skipReason"),
  vishingId: integer("vishingId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("adaptive_campaigns_orgId_idx").on(t.orgId),
  index("adaptive_campaigns_status_idx").on(t.orgId, t.status),
  index("adaptive_campaigns_target_idx").on(t.targetId),
]);
export type AdaptiveCampaign = typeof adaptiveCampaigns.$inferSelect;

// ─── 3. Vishing Simulations ──────────────────────────────────────────────────────
// Script + synthetic-voice audio for authorized internal voice-phishing training.
// The voice is a GENERIC synthetic TTS voice (ElevenLabs), never a clone of a real
// named individual. audioStorageKey/audioUrl point at stored synthetic audio only.
export const vishingSimulations = pgTable("vishing_simulations", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  campaignId: integer("campaignId"),   // optional link to a campaign
  targetId: integer("targetId"),       // optional specific target
  language: varchar("language", { length: 2 }).default("en").notNull(),
  scenario: text("scenario").notNull(),           // the one-line scenario prompt
  scriptText: text("scriptText").notNull(),        // generated spoken script
  callerPretext: varchar("callerPretext", { length: 255 }),  // e.g. "IT help desk (lookalike)"
  voiceId: varchar("voiceId", { length: 64 }),     // ElevenLabs generic voice id used
  synthProvider: varchar("synthProvider", { length: 32 }).default("elevenlabs").notNull(),
  audioStorageKey: varchar("audioStorageKey", { length: 512 }),
  audioUrl: text("audioUrl"),
  durationSeconds: integer("durationSeconds"),
  status: varchar("status", { length: 16 }).default("draft").notNull(), // draft|script_ready|audio_ready|failed
  createdByUserId: integer("createdByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("vishing_simulations_orgId_idx").on(t.orgId),
  index("vishing_simulations_status_idx").on(t.orgId, t.status),
]);
export type VishingSimulation = typeof vishingSimulations.$inferSelect;

// ─── 4. Micro-Training Moments ───────────────────────────────────────────────────
// A 60–90s personalized module generated the instant a target clicks or submits in
// a simulation, explaining the EXACT cues they missed, in their language.
export const microTrainingMoments = pgTable("micro_training_moments", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  campaignResultId: integer("campaignResultId"),  // the simulation event that triggered it
  trigger: varchar("trigger", { length: 24 }).notNull(), // click|credential_submit
  language: varchar("language", { length: 2 }).default("en").notNull(),
  cuesMissed: jsonb("cuesMissed").$type<string[]>().default([]),
  title: varchar("title", { length: 255 }).notNull(),
  bodyMarkdown: text("bodyMarkdown").notNull(),
  estimatedSeconds: integer("estimatedSeconds").default(75).notNull(),
  deliveredAt: timestamp("deliveredAt", { withTimezone: true }),
  acknowledgedAt: timestamp("acknowledgedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("micro_training_moments_orgId_idx").on(t.orgId),
  index("micro_training_moments_target_idx").on(t.targetId),
]);
export type MicroTrainingMoment = typeof microTrainingMoments.$inferSelect;

// ─── 5. Reported-Phish Templates (report-to-simulation loop) ─────────────────────
// From a user-reported suspicious email, the extracted TTPs + threat-intel tags and
// the lookalike simulation template generated from them.
export const reportedPhishTemplates = pgTable("reported_phish_templates", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  phishReportId: integer("phishReportId"),        // FK → phish_reports.id (nullable: ad-hoc text)
  language: varchar("language", { length: 2 }).default("en").notNull(),
  extractedTtps: jsonb("extractedTtps").$type<Record<string, unknown>>().default({}),
  threatIntelTags: jsonb("threatIntelTags").$type<string[]>().default([]),
  generatedTemplateId: integer("generatedTemplateId"), // FK → templates.id once generated
  status: varchar("status", { length: 24 }).default("extracted").notNull(), // extracted|template_generated|published|failed
  confidence: real("confidence"),                 // 0..1 model confidence in the extraction
  createdByUserId: integer("createdByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("reported_phish_templates_orgId_idx").on(t.orgId),
  index("reported_phish_templates_status_idx").on(t.orgId, t.status),
]);
export type ReportedPhishTemplate = typeof reportedPhishTemplates.$inferSelect;

// ─── 6. AI Autopilot settings (PS-AI-AUTOPILOT) ─────────────────────────────────
// ONE row per org. `enabled` is the kill switch: when false, nothing autonomous executes
// (plans may still be written as recommendations). Posture drives the safety-rail defaults
// (caps + cooldown); vishingRequiresApproval keeps the human gate on robo-calls (default ON).
export const aiAutopilotSettings = pgTable("ai_autopilot_settings", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  posture: varchar("posture", { length: 16 }).default("standard").notNull(), // gentle|standard|aggressive
  language: varchar("language", { length: 2 }).default("en").notNull(),       // org working language for autonomous content (set from the UI locale)
  dailyCap: integer("dailyCap").default(20).notNull(),         // max autonomous sends per org per UTC day
  weeklyCap: integer("weeklyCap").default(60).notNull(),       // max autonomous sends per org per rolling 7 days
  cooldownDays: integer("cooldownDays").default(14).notNull(), // min days between simulations for ONE employee
  autoLaunchBuilder: boolean("autoLaunchBuilder").default(true).notNull(),
  microTrainingOnClick: boolean("microTrainingOnClick").default(true).notNull(),
  microTrainingOnSubmit: boolean("microTrainingOnSubmit").default(true).notNull(),
  reportToSimAuto: boolean("reportToSimAuto").default(true).notNull(),
  vishingRequiresApproval: boolean("vishingRequiresApproval").default(true).notNull(),
  enabledAt: timestamp("enabledAt", { withTimezone: true }),
  pausedAt: timestamp("pausedAt", { withTimezone: true }),
  updatedByUserId: integer("updatedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  uniqueIndex("ai_autopilot_settings_org_uniq").on(t.orgId),
]);
export type AiAutopilotSettings = typeof aiAutopilotSettings.$inferSelect;

// ─── 7. AI audit log (PS-AI-AUTOPILOT) ─────────────────────────────────────────
// EVERY autonomous decision/action, with the plain-language "why" in BOTH languages
// (reason = {en, tr}) so the admin UI explains itself in whichever locale is active.
// payload never carries credential values or generated phishing bodies — ids and counts only.
export const aiAuditLog = pgTable("ai_audit_log", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  actor: varchar("actor", { length: 16 }).notNull(),        // autopilot|admin|system
  capability: varchar("capability", { length: 24 }).notNull(), // autopilot|risk|builder|orchestrator|micro_training|report_to_sim|vishing
  action: varchar("action", { length: 48 }).notNull(),
  subjectType: varchar("subjectType", { length: 24 }),
  subjectId: integer("subjectId"),
  reason: jsonb("reason").$type<{ en: string; tr: string }>().notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("ai_audit_log_org_created_idx").on(t.orgId, t.createdAt),
]);
export type AiAuditEntry = typeof aiAuditLog.$inferSelect;

// ─── 8. AI usage budget (PS-AI-AUTOPILOT) ──────────────────────────────────────
// Per-org, per-UTC-day LLM call counter. A hard per-org daily cap bounds cost and is the
// backstop against any runaway loop (an event storm cannot turn into an LLM bill).
export const aiUsageDaily = pgTable("ai_usage_daily", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  day: varchar("day", { length: 10 }).notNull(), // YYYY-MM-DD (UTC)
  calls: integer("calls").default(0).notNull(),
  tokensEstimate: integer("tokensEstimate").default(0).notNull(),
}, (t) => [
  uniqueIndex("ai_usage_daily_org_day_uniq").on(t.orgId, t.day),
]);
export type AiUsageDaily = typeof aiUsageDaily.$inferSelect;
