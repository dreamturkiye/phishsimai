// PS-AI-CORE-01 — Human Risk Scoring engine.
//
// A live 0–100 risk score per employee, recalculated after every open / click /
// report / training event. The scoring core (computeRiskScore) is a PURE function
// so it is fully unit-tested without a DB. recalculateRiskProfile reads only EVENT
// signals already on campaign_results — never any submitted credential value
// (those are never stored; see PS-CREDPAGE-01). Top-20%-risk targets are flagged
// for the Adaptive Orchestrator to pick up.
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { campaignResults, trainingCompletions } from "../../../drizzle/schema";
import { userRiskProfiles, type UserRiskProfile } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "../_core/ensure";
import { targetBreachCount } from "../../darkweb/db";
import type { AiLanguage } from "../_core/context";

export type RiskEventType = "open" | "click" | "submit" | "report" | "training";

export interface RiskSignals {
  sent: number;
  opened: number;
  clicked: number;
  submitted: number;
  reported: number;
  trainingCompleted: number;
  /** Days since the most recent click; null = never clicked. */
  daysSinceLastClick: number | null;
  /**
   * PS-DARKWEB-01: how many known breaches this employee's credential appears in, from the
   * Dark Web Exposure check. Optional and defaults to 0, so a signal-free call scores EXACTLY
   * as before (the breach term and factor only appear when there is real exposure).
   */
  breachCount?: number;
}

export interface RiskResult {
  riskScore: number;                 // 0..100
  predictedClickProbability: number; // 0..1
  factors: Record<string, number>;   // explainable, each roughly 0..1
  rationale: string[];               // localized human-readable lines
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * PURE scoring core. No history (sent === 0) → neutral 50 / 0.5 (honestly "unknown",
 * never a fabricated clean score). With history, a transparent weighted model:
 * credential-submit is the heaviest risk signal, reporting is protective, a training
 * gap and a recent click push risk up.
 */
export function computeRiskScore(signals: RiskSignals, language: AiLanguage = "en"): RiskResult {
  const sent = Math.max(0, signals.sent);
  const tr = language === "tr";

  // PS-DARKWEB-01: breach-exposure component. 0 when absent (identical to pre-feature behavior);
  // scales 1 breach → 0.34 up to 3+ breaches → 1.0. Real data only — never fabricated.
  const breachCount = Math.max(0, signals.breachCount ?? 0);
  const breachFactor = breachCount > 0 ? clamp(breachCount / 3, 0.34, 1) : 0;
  const breachLine = tr
    ? `Kimlik bilgileri ${breachCount} bilinen veri ihlalinde görünüyor (karanlık ağ).`
    : `Credentials appear in ${breachCount} known breach${breachCount === 1 ? "" : "es"} (dark web).`;

  if (sent === 0) {
    // No simulation history → honest unknown (50). A dark-web exposure still raises it,
    // because that is a real, measured signal independent of simulation history.
    if (breachFactor > 0) {
      return {
        riskScore: clamp(Math.round(50 + 30 * breachFactor), 0, 100),
        predictedClickProbability: 0.5,
        factors: { history: 0, breachExposure: round2(breachFactor) },
        rationale: [breachLine],
      };
    }
    return {
      riskScore: 50,
      predictedClickProbability: 0.5,
      factors: { history: 0 },
      rationale: [tr ? "Henüz simülasyon verisi yok — nötr başlangıç skoru." : "No simulation history yet — neutral starting score."],
    };
  }

  const clickRate = clamp(signals.clicked / sent, 0, 1);
  const submitRate = clamp(signals.submitted / sent, 0, 1);
  const reportRate = clamp(signals.reported / sent, 0, 1);
  // Training gap: expect ~1 completion per 2 sent sims; fewer = a gap.
  const expectedTraining = Math.max(1, Math.ceil(sent / 2));
  const trainingGap = clamp(1 - signals.trainingCompleted / expectedTraining, 0, 1);
  const recencyFactor =
    signals.daysSinceLastClick == null ? 0 : clamp(1 - signals.daysSinceLastClick / 90, 0, 1);

  const factors: Record<string, number> = {
    clickRate: round2(clickRate),
    submitRate: round2(submitRate),
    reportRate: round2(reportRate),
    trainingGap: round2(trainingGap),
    recency: round2(recencyFactor),
  };
  // Only surface the breach factor when there is real exposure, so a non-exposed target's
  // factor set is byte-for-byte what it was before this feature.
  if (breachFactor > 0) factors.breachExposure = round2(breachFactor);

  const raw =
    0.3 * clickRate +
    0.45 * submitRate +
    0.15 * trainingGap +
    0.1 * recencyFactor +
    0.2 * breachFactor -
    0.3 * reportRate;
  // Center around a mild baseline so a user with only "opened" (no click) sits slightly below
  // neutral rather than at 0.
  const riskScore = clamp(Math.round(100 * (0.15 + raw)), 0, 100);

  const predictedClickProbability = clamp(
    round2(0.12 + 0.55 * clickRate + 0.33 * submitRate + 0.18 * recencyFactor - 0.2 * reportRate),
    0.02,
    0.98,
  );

  const rationale: string[] = [];
  if (submitRate > 0) rationale.push(tr
    ? `Kimlik bilgisi gönderme oranı yüksek (%${Math.round(submitRate * 100)}).`
    : `Elevated credential-submit rate (${Math.round(submitRate * 100)}%).`);
  if (clickRate > 0) rationale.push(tr
    ? `Bağlantı tıklama oranı %${Math.round(clickRate * 100)}.`
    : `Link click rate ${Math.round(clickRate * 100)}%.`);
  if (reportRate > 0) rationale.push(tr
    ? `Şüpheli e-postaları raporluyor (%${Math.round(reportRate * 100)}) — koruyucu davranış.`
    : `Reports suspicious emails (${Math.round(reportRate * 100)}%) — protective behavior.`);
  if (trainingGap > 0.5) rationale.push(tr
    ? "Eğitim tamamlama açığı var."
    : "Training completion gap.");
  if (recencyFactor > 0.5) rationale.push(tr
    ? "Yakın zamanda bir simülasyona tıkladı."
    : "Clicked a simulation recently.");
  if (breachFactor > 0) rationale.push(breachLine);
  if (rationale.length === 0) rationale.push(tr ? "Düşük riskli davranış." : "Low-risk behavior.");

  return { riskScore, predictedClickProbability, factors, rationale };
}

/** Gather risk signals for one target from real campaign_results + training rows. */
async function gatherSignals(orgId: number, targetId: number): Promise<RiskSignals | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(campaignResults)
    .where(and(eq(campaignResults.orgId, orgId), eq(campaignResults.targetId, targetId)));
  const sent = rows.filter((r) => r.emailSentAt).length;
  const opened = rows.filter((r) => r.emailOpenedAt).length;
  const clicked = rows.filter((r) => r.linkClickedAt).length;
  const submitted = rows.filter((r) => r.credentialSubmittedAt).length;
  const reported = rows.filter((r) => r.reportedAt).length;
  const clickDates = rows.map((r) => r.linkClickedAt).filter(Boolean) as Date[];
  const lastClick = clickDates.length ? new Date(Math.max(...clickDates.map((d) => +new Date(d)))) : null;
  const daysSinceLastClick = lastClick ? Math.max(0, Math.round((Date.now() - +lastClick) / 86_400_000)) : null;

  const trainingRows = await db
    .select({ id: trainingCompletions.id })
    .from(trainingCompletions)
    .where(and(eq(trainingCompletions.orgId, orgId), eq(trainingCompletions.targetId, targetId)));

  // PS-DARKWEB-01: pull the breach-exposure component (0 when unknown/none; best-effort).
  const breachCount = await targetBreachCount(orgId, targetId).catch(() => 0);

  return { sent, opened, clicked, submitted, reported, trainingCompleted: trainingRows.length, daysSinceLastClick, breachCount };
}

/**
 * Recalculate and persist the risk profile for one target. Called after every open/click/
 * report/training event. Degrades gracefully: returns null if the DB/tables are unavailable.
 */
export async function recalculateRiskProfile(
  orgId: number,
  targetId: number,
  eventType: RiskEventType,
  language: AiLanguage = "en",
): Promise<UserRiskProfile | null> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return null;
    const signals = await gatherSignals(orgId, targetId);
    if (!signals) return null;
    const result = computeRiskScore(signals, language);

    await db
      .insert(userRiskProfiles)
      .values({
        orgId,
        targetId,
        riskScore: result.riskScore,
        predictedClickProbability: result.predictedClickProbability,
        susceptibilityFactors: result.factors,
        rationale: result.rationale,
        lastEventType: eventType,
        language,
        lastRecalculatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [userRiskProfiles.orgId, userRiskProfiles.targetId],
        set: {
          riskScore: result.riskScore,
          predictedClickProbability: result.predictedClickProbability,
          susceptibilityFactors: result.factors,
          rationale: result.rationale,
          lastEventType: eventType,
          language,
          lastRecalculatedAt: new Date(),
          updatedAt: new Date(),
        },
      });

    const [row] = await db
      .select()
      .from(userRiskProfiles)
      .where(and(eq(userRiskProfiles.orgId, orgId), eq(userRiskProfiles.targetId, targetId)))
      .limit(1);
    return row ?? null;
  } catch (e) {
    console.warn("[ai-risk] recalculateRiskProfile:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Distinct target ids that have any simulation activity in this org. */
export async function getActiveTargetIds(orgId: number): Promise<number[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .selectDistinct({ targetId: campaignResults.targetId })
      .from(campaignResults)
      .where(eq(campaignResults.orgId, orgId));
    return rows.map((r) => r.targetId);
  } catch {
    return [];
  }
}

/**
 * Recompute (and persist) the risk profile for EVERY target with activity in an org, from the raw
 * campaign_results. This is what makes the engine self-starting: the daily orchestrator can build
 * profiles from events alone, without waiting for the per-event endpoint to be called first.
 * Returns how many profiles were recomputed.
 */
export async function recomputeOrgProfiles(orgId: number, language: AiLanguage = "en"): Promise<number> {
  const ids = await getActiveTargetIds(orgId);
  let n = 0;
  for (const targetId of ids) {
    const row = await recalculateRiskProfile(orgId, targetId, "open", language);
    if (row) n++;
  }
  return n;
}

/** All risk profiles for an org, highest risk first. */
export async function getRiskProfiles(orgId: number): Promise<UserRiskProfile[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    return db.select().from(userRiskProfiles).where(eq(userRiskProfiles.orgId, orgId)).orderBy(desc(userRiskProfiles.riskScore));
  } catch {
    return [];
  }
}

/** Pure selection: the top `pct` fraction (default 20%) by risk, at least one when any exist. */
export function selectTopRisk<T extends { riskScore: number }>(profiles: T[], pct = 0.2): T[] {
  if (!profiles.length) return [];
  const sorted = [...profiles].sort((a, b) => b.riskScore - a.riskScore);
  const n = Math.max(1, Math.ceil(sorted.length * pct));
  return sorted.slice(0, n);
}

/**
 * Flag the top-20%-risk targets as auto-enqueued (the Adaptive Orchestrator consumes this).
 * Returns the flagged profiles. Degrades gracefully.
 */
export async function enqueueTopRisk(orgId: number, pct = 0.2): Promise<UserRiskProfile[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    const all = await getRiskProfiles(orgId);
    const top = selectTopRisk(all, pct);
    for (const p of top) {
      await db
        .update(userRiskProfiles)
        .set({ autoEnqueued: true, updatedAt: new Date() })
        .where(and(eq(userRiskProfiles.orgId, orgId), eq(userRiskProfiles.targetId, p.targetId)));
    }
    return top.map((p) => ({ ...p, autoEnqueued: true }));
  } catch {
    return [];
  }
}
