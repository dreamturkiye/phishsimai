// PS-AI-AUTOPILOT — the org-level autonomy switch and its safety rails.
//
// ONE switch ("AI Autopilot" / "Yapay Zekâ Otopilot"). When ON, the six capabilities run
// themselves; when OFF (the kill switch) NOTHING autonomous executes — plans may still be written
// as recommendations, but no send, no training generation, no template conversion happens on
// its own. The switch is re-read at every execution point, so pausing takes effect instantly.
//
// Safety rails (checked on every autonomous send, in this order):
//   1. Autopilot enabled                     — kill switch
//   2. Consent / domain enrollment           — mandatory; enforced again by the launch core
//   3. Per-org daily + weekly send caps      — employees are never flooded
//   4. Per-user cooldown                     — one employee is never simulated twice in N days
//   5. Idempotent plan execution             — a plan can be launched at most once (status CAS)
//   6. Lookalike-only assertion              — on every generated artifact (guardrails.ts)
// Every decision — including every "did NOT act because …" — is written to the AI audit log.
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { getDb, getVerifiedDomains, getTargets } from "../../db";
import { campaignResults, campaigns } from "../../../drizzle/schema";
import { aiAutopilotSettings, adaptiveCampaigns, type AiAutopilotSettings } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "../_core/ensure";
import { aiAudit, type BilingualReason } from "../_core/auditLog";
import { domainEnrolled, emailDomain } from "../../lib/complianceGuard";

export type Posture = "gentle" | "standard" | "aggressive";
export const POSTURES: Posture[] = ["gentle", "standard", "aggressive"];

/** Posture presets — the only "configuration" an admin ever has to think about. */
export const POSTURE_DEFAULTS: Record<Posture, { dailyCap: number; weeklyCap: number; cooldownDays: number }> = {
  gentle:     { dailyCap: 5,  weeklyCap: 15,  cooldownDays: 21 },
  standard:   { dailyCap: 20, weeklyCap: 60,  cooldownDays: 14 },
  aggressive: { dailyCap: 50, weeklyCap: 200, cooldownDays: 7 },
};

/** Campaigns the Autopilot creates carry this prefix in `notes`, which is how caps are counted. */
export const AUTOPILOT_NOTE_TAG = "[autopilot]";

export function defaultSettings(orgId: number): AiAutopilotSettings {
  const p = POSTURE_DEFAULTS.standard;
  return {
    id: 0, orgId, enabled: false, posture: "standard", language: "en",
    dailyCap: p.dailyCap, weeklyCap: p.weeklyCap, cooldownDays: p.cooldownDays,
    autoLaunchBuilder: true, microTrainingOnClick: true, microTrainingOnSubmit: true,
    reportToSimAuto: true, vishingRequiresApproval: true,
    enabledAt: null, pausedAt: null, updatedByUserId: null,
    createdAt: new Date(0), updatedAt: new Date(0),
  };
}

export async function getAutopilot(orgId: number): Promise<AiAutopilotSettings> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return defaultSettings(orgId);
    const [row] = await db.select().from(aiAutopilotSettings).where(eq(aiAutopilotSettings.orgId, orgId)).limit(1);
    return row ?? defaultSettings(orgId);
  } catch {
    return defaultSettings(orgId);
  }
}

export async function isAutopilotOn(orgId: number): Promise<boolean> {
  return (await getAutopilot(orgId)).enabled;
}

export interface AutopilotPatch {
  enabled?: boolean;
  language?: "en" | "tr";
  posture?: Posture;
  autoLaunchBuilder?: boolean;
  microTrainingOnClick?: boolean;
  microTrainingOnSubmit?: boolean;
  reportToSimAuto?: boolean;
  vishingRequiresApproval?: boolean;
}

/**
 * Upsert the org's settings. Changing posture re-applies that posture's caps/cooldown (postures
 * are presets, not starting points — there is no per-number tuning UI by design).
 * Every change is audited with who did it and what flipped.
 */
export async function setAutopilot(orgId: number, patch: AutopilotPatch, userId?: number): Promise<AiAutopilotSettings> {
  await ensureAiCoreTables();
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const prev = await getAutopilot(orgId);
  const posture: Posture = patch.posture && POSTURES.includes(patch.posture) ? patch.posture : (prev.posture as Posture);
  const caps = POSTURE_DEFAULTS[posture] ?? POSTURE_DEFAULTS.standard;
  const enabled = patch.enabled ?? prev.enabled;
  const now = new Date();
  const values = {
    orgId,
    enabled,
    posture,
    language: patch.language === "tr" ? "tr" : patch.language === "en" ? "en" : prev.language,
    dailyCap: caps.dailyCap,
    weeklyCap: caps.weeklyCap,
    cooldownDays: caps.cooldownDays,
    autoLaunchBuilder: patch.autoLaunchBuilder ?? prev.autoLaunchBuilder,
    microTrainingOnClick: patch.microTrainingOnClick ?? prev.microTrainingOnClick,
    microTrainingOnSubmit: patch.microTrainingOnSubmit ?? prev.microTrainingOnSubmit,
    reportToSimAuto: patch.reportToSimAuto ?? prev.reportToSimAuto,
    vishingRequiresApproval: patch.vishingRequiresApproval ?? prev.vishingRequiresApproval,
    enabledAt: enabled && !prev.enabled ? now : prev.enabledAt,
    pausedAt: !enabled && prev.enabled ? now : (enabled ? null : prev.pausedAt),
    updatedByUserId: userId ?? null,
    updatedAt: now,
  };
  const [row] = await db
    .insert(aiAutopilotSettings)
    .values(values)
    .onConflictDoUpdate({ target: [aiAutopilotSettings.orgId], set: values })
    .returning();

  if (enabled !== prev.enabled) {
    await aiAudit({
      orgId, actor: "admin", capability: "autopilot",
      action: enabled ? "autopilot_enabled" : "autopilot_paused",
      reason: enabled
        ? { en: `AI Autopilot turned ON (${posture} posture): adaptive simulations, instant micro-training, report-to-simulation and risk scoring now run automatically within the safety rails.`,
            tr: `Yapay Zekâ Otopilot AÇILDI (${postureTr(posture)} tempo): uyarlanabilir simülasyonlar, anında mikro eğitim, rapordan simülasyon ve risk puanlama artık güvenlik sınırları içinde otomatik çalışıyor.` }
        : { en: "AI Autopilot PAUSED by an administrator (kill switch). No autonomous action will run until it is turned back on.",
            tr: "Yapay Zekâ Otopilot bir yönetici tarafından DURAKLATILDI (acil durdurma). Yeniden açılana kadar hiçbir otonom işlem çalışmayacak." },
      payload: { posture, dailyCap: caps.dailyCap, weeklyCap: caps.weeklyCap, cooldownDays: caps.cooldownDays, userId: userId ?? null },
    });
  } else if (patch.posture && patch.posture !== prev.posture) {
    await aiAudit({
      orgId, actor: "admin", capability: "autopilot", action: "posture_changed",
      reason: { en: `Posture changed to ${posture}: at most ${caps.dailyCap} simulations/day, ${caps.weeklyCap}/week, and one per employee every ${caps.cooldownDays} days.`,
                tr: `Tempo ${postureTr(posture)} olarak değiştirildi: günde en fazla ${caps.dailyCap}, haftada ${caps.weeklyCap} simülasyon ve her çalışan için ${caps.cooldownDays} günde bir.` },
      payload: { posture, userId: userId ?? null },
    });
  } else {
    await aiAudit({
      orgId, actor: "admin", capability: "autopilot", action: "settings_changed",
      reason: { en: "Autopilot safety settings updated by an administrator.", tr: "Otopilot güvenlik ayarları bir yönetici tarafından güncellendi." },
      payload: { ...patch, userId: userId ?? null },
    });
  }
  return row;
}

export function postureTr(p: string): string {
  return p === "gentle" ? "yumuşak" : p === "aggressive" ? "yoğun" : "standart";
}

// ─── Safety rails ───────────────────────────────────────────────────────────────

export interface RailVerdict {
  allowed: boolean;
  code?: "autopilot_off" | "daily_cap" | "weekly_cap" | "cooldown" | "not_enrolled" | "inactive" | "no_db";
  reason: BilingualReason;
}

const OK: RailVerdict = { allowed: true, reason: { en: "Within safety rails.", tr: "Güvenlik sınırları içinde." } };

/** How many autonomous sends this org has made today / in the last 7 days (UTC). */
export async function autonomousSendCounts(orgId: number): Promise<{ today: number; week: number }> {
  try {
    const db = await getDb();
    if (!db) return { today: 0, week: 0 };
    const startOfDay = new Date(); startOfDay.setUTCHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 86400_000);
    const rows = await db
      .select({ sentAt: campaignResults.emailSentAt })
      .from(campaignResults)
      .innerJoin(campaigns, eq(campaigns.id, campaignResults.campaignId))
      .where(and(
        eq(campaignResults.orgId, orgId),
        gte(campaignResults.emailSentAt, weekAgo),
        sql`${campaigns.notes} LIKE ${AUTOPILOT_NOTE_TAG + "%"}`,
      ));
    let today = 0, week = 0;
    for (const r of rows) {
      if (!r.sentAt) continue;
      week++;
      if (r.sentAt >= startOfDay) today++;
    }
    return { today, week };
  } catch {
    return { today: 0, week: 0 };
  }
}

/** When was this employee last sent ANY simulation (autonomous or manual)? */
export async function lastSimulationAt(orgId: number, targetId: number): Promise<Date | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const [row] = await db
      .select({ sentAt: campaignResults.emailSentAt })
      .from(campaignResults)
      .where(and(eq(campaignResults.orgId, orgId), eq(campaignResults.targetId, targetId)))
      .orderBy(desc(campaignResults.emailSentAt))
      .limit(1);
    return row?.sentAt ?? null;
  } catch {
    return null;
  }
}

/**
 * The full rail check for ONE autonomous send to ONE employee. `budgetUsed` lets a batch loop
 * account for sends it has already committed in this run (caps are per org, not per call).
 */
export async function checkSendRails(
  settings: AiAutopilotSettings,
  target: { id: number; email: string; isActive: boolean },
  verifiedDomains: string[],
  counts: { today: number; week: number },
): Promise<RailVerdict> {
  if (!settings.enabled) {
    return { allowed: false, code: "autopilot_off", reason: { en: "Autopilot is paused — nothing is sent autonomously.", tr: "Otopilot duraklatıldı — otonom gönderim yapılmaz." } };
  }
  if (!target.isActive) {
    return { allowed: false, code: "inactive", reason: { en: "Employee is inactive.", tr: "Çalışan pasif durumda." } };
  }
  const dom = emailDomain(target.email);
  if (!dom || !domainEnrolled(dom, verifiedDomains)) {
    return { allowed: false, code: "not_enrolled", reason: { en: `Recipient domain ${dom ?? "(none)"} is not a verified, enrolled domain — consent gate blocks the send.`, tr: `Alıcı alan adı ${dom ?? "(yok)"} doğrulanmış ve kayıtlı değil — onay kapısı gönderimi engelledi.` } };
  }
  if (counts.today >= settings.dailyCap) {
    return { allowed: false, code: "daily_cap", reason: { en: `Daily cap reached (${settings.dailyCap} autonomous simulations/day). Resumes tomorrow.`, tr: `Günlük sınıra ulaşıldı (günde ${settings.dailyCap} otonom simülasyon). Yarın devam eder.` } };
  }
  if (counts.week >= settings.weeklyCap) {
    return { allowed: false, code: "weekly_cap", reason: { en: `Weekly cap reached (${settings.weeklyCap} autonomous simulations/7 days).`, tr: `Haftalık sınıra ulaşıldı (7 günde ${settings.weeklyCap} otonom simülasyon).` } };
  }
  const last = await lastSimulationAt(settings.orgId, target.id);
  if (last) {
    const days = (Date.now() - last.getTime()) / 86400_000;
    if (days < settings.cooldownDays) {
      const left = Math.ceil(settings.cooldownDays - days);
      return { allowed: false, code: "cooldown", reason: { en: `Employee was simulated ${Math.floor(days)} day(s) ago; the ${settings.cooldownDays}-day cooldown protects them for ${left} more day(s).`, tr: `Çalışana ${Math.floor(days)} gün önce simülasyon gönderildi; ${settings.cooldownDays} günlük bekleme süresi ${left} gün daha koruyor.` } };
    }
  }
  return OK;
}

/** Enrolled + active targets of an org — the ONLY population any autonomous action may touch. */
export async function enrolledTargets(orgId: number) {
  const [all, verified] = await Promise.all([getTargets(orgId), getVerifiedDomains(orgId)]);
  return {
    verifiedDomains: verified,
    targets: all.filter((t) => t.isActive && (() => { const d = emailDomain(t.email); return !!d && domainEnrolled(d, verified); })()),
  };
}

/** Does the org have at least one verified (enrolled) domain? Step 1 of the 2-step setup. */
export async function hasEnrolledDomain(orgId: number): Promise<{ ok: boolean; domains: string[] }> {
  try {
    const domains = await getVerifiedDomains(orgId);
    return { ok: domains.length > 0, domains };
  } catch {
    return { ok: false, domains: [] };
  }
}

/** Open (not yet executed) plans for an org, highest risk first. */
export async function openPlans(orgId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(adaptiveCampaigns)
    .where(and(eq(adaptiveCampaigns.orgId, orgId), inArray(adaptiveCampaigns.status, ["planned", "enqueued"])))
    .orderBy(sql`${adaptiveCampaigns.riskScoreAtPlan} DESC NULLS LAST`);
}
