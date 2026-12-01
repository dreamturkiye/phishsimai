// PS-AI-CORE-03 — Adaptive Autonomous Orchestrator.
//
// Daily (cron) and event-driven (on a risk change), the orchestrator picks the next
// simulation type / difficulty / channel for each high-risk employee and writes it
// to the adaptive_campaigns queue, with the reason it was chosen. Works for EN and
// TR orgs (the recommendation reason is written in the org/target language). It only
// RECOMMENDS — actual sending still goes through the existing consent-gated campaign
// path (trg_assert_target_domain_enrolled + recipient verification). Degrades
// gracefully: a DB/table outage returns an empty plan, never a thrown request.
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "../../db";
import { campaignResults } from "../../../drizzle/schema";
import { adaptiveCampaigns, type UserRiskProfile, type AdaptiveCampaign } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "../_core/ensure";
import { enqueueTopRisk, getRiskProfiles, recalculateRiskProfile, recomputeOrgProfiles, selectTopRisk, type RiskEventType } from "../risk/riskEngine";
import type { AiLanguage } from "../_core/context";
import { executePlans, type ExecuteSummary } from "../autopilot/executor";
import { aiAutopilotSettings } from "../../../drizzle/aiSchema";
import { aiAudit } from "../_core/auditLog";

export interface SimulationPlan {
  recommendedAttackType: string;
  recommendedDifficulty: "easy" | "medium" | "hard";
  recommendedChannel: "email" | "sms" | "vishing";
  reason: string;
}

/**
 * PURE planner: decide the next simulation for a profile from its score + factors.
 * Transparent, deterministic, explainable. Channel escalates with risk; attack type
 * targets the measured weak spot.
 */
export function planNextSimulation(
  profile: Pick<UserRiskProfile, "riskScore" | "susceptibilityFactors" | "language">,
): SimulationPlan {
  const tr = profile.language === "tr";
  const score = profile.riskScore;
  const f = (profile.susceptibilityFactors ?? {}) as Record<string, number>;

  const difficulty: SimulationPlan["recommendedDifficulty"] =
    score >= 70 ? "hard" : score >= 40 ? "medium" : "easy";

  // Channel escalation: highest-risk → add voice/SMS variety on top of email.
  const channel: SimulationPlan["recommendedChannel"] =
    score >= 80 ? "vishing" : score >= 60 ? "sms" : "email";

  // Attack type targets the weak spot: credential-submit history → credential_harvest;
  // otherwise a click lure. Channel overrides to its native type.
  let attackType = (f.submitRate ?? 0) > 0 ? "credential_harvest" : "link_click";
  if (channel === "sms") attackType = "smishing";
  if (channel === "vishing") attackType = "vishing";

  const reason = tr
    ? `Risk skoru ${Math.round(score)}/100. ${difficulty === "hard" ? "Zor" : difficulty === "medium" ? "Orta" : "Kolay"} seviye, ` +
      `${channel === "vishing" ? "sesli (vishing)" : channel === "sms" ? "SMS" : "e-posta"} kanalı önerildi` +
      `${(f.submitRate ?? 0) > 0 ? "; geçmişte kimlik bilgisi gönderimi tespit edildi." : "."}`
    : `Risk score ${Math.round(score)}/100. Recommending a ${difficulty} ${channel} simulation` +
      `${(f.submitRate ?? 0) > 0 ? "; prior credential submission on record." : "."}`;

  return { recommendedAttackType: attackType, recommendedDifficulty: difficulty, recommendedChannel: channel, reason };
}

/** True if the target already has an open (planned/enqueued) recommendation — avoid duplicates. */
async function hasOpenPlan(orgId: number, targetId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const rows = await db
    .select({ id: adaptiveCampaigns.id })
    .from(adaptiveCampaigns)
    .where(
      and(
        eq(adaptiveCampaigns.orgId, orgId),
        eq(adaptiveCampaigns.targetId, targetId),
        inArray(adaptiveCampaigns.status, ["planned", "enqueued", "launching", "awaiting_approval"]),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

async function writePlan(profile: UserRiskProfile): Promise<AdaptiveCampaign | null> {
  const db = await getDb();
  if (!db) return null;
  if (await hasOpenPlan(profile.orgId, profile.targetId)) return null;
  const plan = planNextSimulation(profile);
  const [row] = await db
    .insert(adaptiveCampaigns)
    .values({
      orgId: profile.orgId,
      targetId: profile.targetId,
      recommendedAttackType: plan.recommendedAttackType,
      recommendedDifficulty: plan.recommendedDifficulty,
      recommendedChannel: plan.recommendedChannel,
      reason: plan.reason,
      status: "planned",
      language: profile.language as AiLanguage,
      riskScoreAtPlan: profile.riskScore,
    })
    .returning();
  return row ?? null;
}

/** Orgs with any simulation activity — the orgs worth a tick (self-starting from raw events). */
async function orgsWithActivity(): Promise<number[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .selectDistinct({ orgId: campaignResults.orgId })
    .from(campaignResults);
  return rows.map((r) => r.orgId);
}

export interface OrgRunSummary {
  orgId: number;
  profilesRecomputed: number;
  topRisk: number;
  plansCreated: number;
  execution: ExecuteSummary;
}

export interface OrchestratorRunSummary {
  ok: boolean;
  orgsProcessed: number;
  plansCreated: number;
  launched: number;
  perOrg: Array<{ orgId: number; topRisk: number; plansCreated: number; launched: number; awaitingApproval: number; deferred: number }>;
}

/** Orgs with Autopilot ON — they get a run even before they have any simulation history (baseline). */
async function orgsWithAutopilot(): Promise<number[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select({ orgId: aiAutopilotSettings.orgId }).from(aiAutopilotSettings).where(eq(aiAutopilotSettings.enabled, true));
    return rows.map((r) => r.orgId);
  } catch {
    return [];
  }
}

/**
 * ONE org, end to end: rebuild profiles from raw events → rank → plan the next simulation for the
 * top-20% → (Autopilot ON) execute the plans through the gated launch core. Used by the daily cron
 * and by the admin's "Run now" button; the run itself is audited with its outcome.
 */
export async function runOrchestratorForOrg(orgId: number, trigger: "daily" | "manual" | "event" = "manual", language: AiLanguage = "en"): Promise<OrgRunSummary> {
  await ensureAiCoreTables();
  const profilesRecomputed = await recomputeOrgProfiles(orgId, language);
  const top = await enqueueTopRisk(orgId, 0.2);
  let plansCreated = 0;
  for (const p of top) {
    const written = await writePlan(p as UserRiskProfile);
    if (written) plansCreated++;
  }
  const execution = await executePlans(orgId, trigger);
  const s: OrgRunSummary = { orgId, profilesRecomputed, topRisk: top.length, plansCreated, execution };
  const e = execution;
  await aiAudit({
    orgId, actor: trigger === "manual" ? "admin" : "autopilot", capability: "orchestrator", action: "orchestrator_run",
    reason: {
      en: `${trigger === "daily" ? "Daily" : trigger === "manual" ? "Manual" : "Event-driven"} run: ${profilesRecomputed} risk profile(s) refreshed, ${top.length} employee(s) in the top-risk group, ${plansCreated} new plan(s)` +
          (e.autopilot ? `, ${e.launched} simulation(s) launched, ${e.awaitingApproval} vishing awaiting approval, ${e.deferred} deferred by safety rails, ${e.skipped} skipped.` : ". Autopilot is off, so plans were recorded as recommendations only."),
      tr: `${trigger === "daily" ? "Günlük" : trigger === "manual" ? "Manuel" : "Olay tetiklemeli"} çalışma: ${profilesRecomputed} risk profili yenilendi, ${top.length} çalışan en yüksek risk grubunda, ${plansCreated} yeni plan` +
          (e.autopilot ? `, ${e.launched} simülasyon başlatıldı, ${e.awaitingApproval} vishing onay bekliyor, ${e.deferred} güvenlik sınırları nedeniyle ertelendi, ${e.skipped} atlandı.` : ". Otopilot kapalı olduğundan planlar yalnızca öneri olarak kaydedildi."),
    },
    payload: { trigger, profilesRecomputed, topRisk: top.length, plansCreated, launched: e.launched, awaitingApproval: e.awaitingApproval, deferred: e.deferred, skipped: e.skipped, baselineSent: e.baselineSent, errors: e.errors.slice(0, 3) },
  });
  return s;
}

/** Daily cron entry. Every org with activity OR Autopilot on gets a full run. */
export async function runOrchestratorTick(): Promise<OrchestratorRunSummary> {
  const summary: OrchestratorRunSummary = { ok: false, orgsProcessed: 0, plansCreated: 0, launched: 0, perOrg: [] };
  try {
    await ensureAiCoreTables();
    const orgIds = Array.from(new Set([...(await orgsWithActivity()), ...(await orgsWithAutopilot())]));
    for (const orgId of orgIds) {
      try {
        const s = await runOrchestratorForOrg(orgId, "daily");
        summary.orgsProcessed++;
        summary.plansCreated += s.plansCreated;
        summary.launched += s.execution.launched;
        summary.perOrg.push({ orgId, topRisk: s.topRisk, plansCreated: s.plansCreated, launched: s.execution.launched, awaitingApproval: s.execution.awaitingApproval, deferred: s.execution.deferred });
      } catch (e) {
        console.warn(`[ai-orchestrator] org ${orgId} run failed:`, e instanceof Error ? e.message : e);
      }
    }
    summary.ok = true;
    return summary;
  } catch (e) {
    console.warn("[ai-orchestrator] runOrchestratorTick:", e instanceof Error ? e.message : e);
    return summary;
  }
}

/**
 * Event-driven entry: a risk-changing event for one target. Recomputes the profile and, if the
 * target is now in the org's top-20% risk, plans the next simulation immediately.
 */
export async function onRiskChange(
  orgId: number,
  targetId: number,
  eventType: RiskEventType,
  language: AiLanguage = "en",
): Promise<AdaptiveCampaign | null> {
  try {
    const profile = await recalculateRiskProfile(orgId, targetId, eventType, language);
    if (!profile) return null;
    const all = await getRiskProfiles(orgId);
    const top = selectTopRisk(all, 0.2);
    const isTop = top.some((p) => p.targetId === targetId);
    if (!isTop) return null;
    return writePlan(profile);
  } catch (e) {
    console.warn("[ai-orchestrator] onRiskChange:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Recent executed/decided plans (launched, awaiting approval, skipped) — the "what the AI did" list. */
export async function getAdaptiveHistory(orgId: number, limit = 50): Promise<AdaptiveCampaign[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(adaptiveCampaigns)
      .where(and(eq(adaptiveCampaigns.orgId, orgId), inArray(adaptiveCampaigns.status, ["launched", "awaiting_approval", "skipped", "launching"])))
      .orderBy(sql`COALESCE(${adaptiveCampaigns.launchedAt}, ${adaptiveCampaigns.createdAt}) DESC`)
      .limit(limit);
  } catch {
    return [];
  }
}

/** Read the open recommendation queue for an org. */
export async function getAdaptiveQueue(orgId: number): Promise<AdaptiveCampaign[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    return db
      .select()
      .from(adaptiveCampaigns)
      .where(and(eq(adaptiveCampaigns.orgId, orgId), inArray(adaptiveCampaigns.status, ["planned", "enqueued"])))
      .orderBy(sql`${adaptiveCampaigns.riskScoreAtPlan} DESC NULLS LAST`);
  } catch {
    return [];
  }
}
