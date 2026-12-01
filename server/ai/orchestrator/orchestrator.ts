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
        inArray(adaptiveCampaigns.status, ["planned", "enqueued"]),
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

export interface OrchestratorRunSummary {
  ok: boolean;
  orgsProcessed: number;
  plansCreated: number;
  perOrg: Array<{ orgId: number; topRisk: number; plansCreated: number }>;
}

/** Daily cron entry. For each org with data, enqueue top-20% risk and plan the next sim for each. */
export async function runOrchestratorTick(): Promise<OrchestratorRunSummary> {
  const summary: OrchestratorRunSummary = { ok: false, orgsProcessed: 0, plansCreated: 0, perOrg: [] };
  try {
    await ensureAiCoreTables();
    const orgIds = await orgsWithActivity();
    for (const orgId of orgIds) {
      // Self-starting: rebuild every active target's profile from raw events before ranking.
      await recomputeOrgProfiles(orgId);
      const top = await enqueueTopRisk(orgId, 0.2);
      let created = 0;
      for (const p of top) {
        const written = await writePlan(p as UserRiskProfile);
        if (written) created++;
      }
      summary.orgsProcessed++;
      summary.plansCreated += created;
      summary.perOrg.push({ orgId, topRisk: top.length, plansCreated: created });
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
