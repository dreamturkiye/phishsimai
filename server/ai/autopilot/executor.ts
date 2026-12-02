// PS-AI-AUTOPILOT — the executor: turns the orchestrator's plans into REAL, gated, idempotent
// launches when Autopilot is ON. This is the only place in the AI layer that creates campaigns.
//
// Flow per org run:
//   1. kill switch           — settings.enabled re-read here, not cached
//   2. baseline bootstrap    — an org with no sends yet gets ONE baseline simulation to enrolled
//                              employees (within caps), so risk scores can exist at all
//   3. plan execution        — open plans → rails (consent, caps, cooldown) → grouped into ONE
//                              campaign per (channel, attack type, difficulty, language) → CAS
//                              status planned→launching (idempotency) → launchCampaign (the same
//                              gated core the admin button uses) → launched / deferred / skipped
//   4. vishing plans         — script + synthetic audio generated automatically; the LAUNCH waits
//                              for a human approval when vishingRequiresApproval is on (default)
// Every outcome, including every non-action, is written to the AI audit log with its reason.
import { and, eq, inArray, sql } from "drizzle-orm";
import {
  getDb, getOrgById, getOrgMembers, createCampaign, deleteCampaign, getTemplates, createTemplate,
} from "../../db";
import { campaignResults, campaigns, type Target, type Template } from "../../../drizzle/schema";
import { adaptiveCampaigns, type AdaptiveCampaign, type AiAutopilotSettings } from "../../../drizzle/aiSchema";
import { entitlementsFor } from "../../lib/entitlements";
import { launchCampaign, LaunchError } from "../../lib/campaignLaunch";
import { aiAudit } from "../_core/auditLog";
import { buildCampaign } from "../campaign-builder/campaignBuilder";
import { generateVishingScript, synthesizeVishingAudio, setVishingStatus } from "../vishing/vishing";
import type { AiLanguage } from "../_core/context";
import {
  AUTOPILOT_NOTE_TAG, autonomousSendCounts, checkSendRails, enrolledTargets, getAutopilot, openPlans,
} from "./autopilot";

export interface ExecuteSummary {
  orgId: number;
  autopilot: boolean;
  baselineSent: number;
  launched: number;      // plans turned into a confirmed send
  awaitingApproval: number; // vishing plans generated, waiting for a human
  deferred: number;      // left open (cap / cooldown) — retried next run
  skipped: number;       // closed without a send (not enrolled / inactive / plan limit)
  campaignsCreated: number[];
  errors: string[];
}

const ATTACK_TYPES = new Set(["credential_harvest", "link_click", "attachment", "vishing", "smishing", "pretexting"]);

function tname(t: Pick<Target, "firstName" | "lastName">): string {
  return `${t.firstName} ${t.lastName}`.trim();
}

/** The user an autonomous campaign is attributed to: whoever last touched Autopilot, else an owner/admin. */
async function actingUserId(orgId: number, settings: AiAutopilotSettings): Promise<number | null> {
  if (settings.updatedByUserId) return settings.updatedByUserId;
  try {
    const members = await getOrgMembers(orgId);
    const admin = members.find((m) => m.member.role === "admin") ?? members[0];
    return admin?.member.userId ?? null;
  } catch {
    return null;
  }
}

/** Template ids this target has already received — avoid showing the same lure twice. */
async function seenTemplateIds(orgId: number, targetIds: number[]): Promise<Set<number>> {
  const db = await getDb();
  if (!db || !targetIds.length) return new Set();
  const rows = await db
    .select({ templateId: campaigns.templateId })
    .from(campaignResults)
    .innerJoin(campaigns, eq(campaigns.id, campaignResults.campaignId))
    .where(and(eq(campaignResults.orgId, orgId), inArray(campaignResults.targetId, targetIds)));
  return new Set(rows.map((r) => r.templateId).filter((x): x is number => typeof x === "number"));
}

/**
 * Pick a template for (language, attackType, difficulty): org's own first, then built-in; relax
 * difficulty, then attack type, but NEVER the language. Falls back to GENERATING one with the
 * Campaign Builder (lookalike-asserted) when the library has nothing suitable.
 */
export async function pickTemplate(opts: {
  orgId: number; language: AiLanguage; attackType: string; difficulty: string; avoid: Set<number>; orgName: string;
}): Promise<{ template: Template; generated: boolean } | null> {
  const tryQuery = async (q: Parameters<typeof getTemplates>[0]) => {
    const rows = await getTemplates(q);
    const usable = rows.filter((t) => t.moderationStatus !== "rejected");
    return usable.find((t) => !opts.avoid.has(t.id)) ?? usable[0] ?? null;
  };
  const attempts: Array<Parameters<typeof getTemplates>[0]> = [
    { orgId: opts.orgId, language: opts.language, attackType: opts.attackType, difficulty: opts.difficulty },
    { isBuiltIn: true, language: opts.language, attackType: opts.attackType, difficulty: opts.difficulty },
    { orgId: opts.orgId, language: opts.language, attackType: opts.attackType },
    { isBuiltIn: true, language: opts.language, attackType: opts.attackType },
    { orgId: opts.orgId, language: opts.language },
    { isBuiltIn: true, language: opts.language },
  ];
  for (const q of attempts) {
    const t = await tryQuery(q);
    if (t) return { template: t, generated: false };
  }
  // Library empty for this language → build one (guardrails assert lookalike-only inside).
  try {
    const tr = opts.language === "tr";
    const sentence = tr
      ? `${opts.difficulty === "hard" ? "Zor" : opts.difficulty === "easy" ? "Kolay" : "Orta"} seviyede, ${opts.attackType.replace("_", " ")} türünde, taklit markalı kurumsal bir phishing simülasyonu.`
      : `A ${opts.difficulty} ${opts.attackType.replace("_", " ")} phishing simulation using an invented lookalike corporate brand.`;
    const built = await buildCampaign({ sentence, context: { orgId: opts.orgId, language: opts.language, orgName: opts.orgName } });
    const template = await createTemplate({
      orgId: opts.orgId, createdByUserId: null, name: built.name, subject: built.emailSubject,
      senderName: built.emailSenderName, htmlBody: built.emailHtml, language: opts.language,
      attackType: (ATTACK_TYPES.has(built.attackType) ? built.attackType : "credential_harvest") as Template["attackType"],
      industry: null, difficulty: built.difficulty, mspTenantId: null, isBuiltIn: false, isShared: false,
      moderationStatus: "pending", isMspTemplate: false, tags: ["autopilot", "lookalike", built.lookalikeBrand].filter(Boolean),
    });
    return { template, generated: true };
  } catch (e) {
    console.warn("[ai-autopilot] template generation failed:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Create + launch one autonomous campaign through the shared gated core. Cleans up on refusal. */
async function createAndLaunch(opts: {
  orgId: number; userId: number; name: string; template: Template; targetIds: number[]; language: AiLanguage; note: string;
}): Promise<{ ok: true; campaignId: number; sent: number; rejected: number } | { ok: false; campaignId: number | null; error: string }> {
  let campaignId: number | null = null;
  try {
    const c = await createCampaign({
      orgId: opts.orgId, createdByUserId: opts.userId, name: opts.name, templateId: opts.template.id,
      status: "draft", language: opts.language, targetDepartmentIds: [], targetIds: opts.targetIds,
      scheduledAt: null, completedAt: null, isRecurring: false, cronExpression: null, scheduleCronTaskUid: null,
      senderName: opts.template.senderName ?? null, senderEmail: null, trackingDomain: null,
      notes: `${AUTOPILOT_NOTE_TAG} ${opts.note}`.slice(0, 2000),
      // Credential-capture page only for credential lures, and ALWAYS the unbranded skin: the
      // lookalike-only rule applies to the landing page too (no real-brand login skins).
      captureCredentials: opts.template.attackType === "credential_harvest",
      loginPageBrand: "generic_it",
      campaignType: "email",
    });
    campaignId = c.id;
    const r = await launchCampaign({ orgId: opts.orgId, campaignId: c.id, actor: "autopilot" });
    return { ok: true, campaignId: c.id, sent: r.sent, rejected: r.rejected };
  } catch (e) {
    const msg = e instanceof LaunchError ? e.message : (e instanceof Error ? e.message : String(e));
    if (campaignId) { try { await deleteCampaign(campaignId, opts.orgId); } catch { /* best effort */ } }
    return { ok: false, campaignId: null, error: msg };
  }
}

/** Org has never sent a simulation → nothing to score → send ONE baseline round (within caps). */
async function bootstrapBaseline(orgId: number, settings: AiAutopilotSettings, summary: ExecuteSummary): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(campaignResults).where(eq(campaignResults.orgId, orgId));
  if ((row?.n ?? 0) > 0) return;
  const org = await getOrgById(orgId);
  const language: AiLanguage = settings.language === "tr" ? "tr" : "en";
  const { targets, verifiedDomains } = await enrolledTargets(orgId);
  if (!targets.length) {
    await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "baseline_skipped",
      reason: { en: "No enrolled employees yet — add employees on a verified domain and the Autopilot will send the baseline automatically.",
                tr: "Henüz kayıtlı çalışan yok — doğrulanmış alan adında çalışan ekleyin, Otopilot temel ölçümü otomatik gönderecek." } });
    return;
  }
  const counts = await autonomousSendCounts(orgId);
  const chosen: Target[] = [];
  for (const t of targets) {
    const v = await checkSendRails(settings, t, verifiedDomains, { today: counts.today + chosen.length, week: counts.week + chosen.length });
    if (v.allowed) chosen.push(t);
    if (v.code === "daily_cap" || v.code === "weekly_cap") break;
  }
  if (!chosen.length) return;
  const userId = await actingUserId(orgId, settings);
  if (!userId) { summary.errors.push("no acting user"); return; }
  const picked = await pickTemplate({ orgId, language, attackType: "link_click", difficulty: "medium", avoid: new Set(), orgName: org?.name ?? "the organization" });
  if (!picked) { summary.errors.push("no baseline template"); return; }
  const date = new Date().toISOString().slice(0, 10);
  const res = await createAndLaunch({
    orgId, userId, template: picked.template, targetIds: chosen.map((t) => t.id), language,
    name: language === "tr" ? `Otopilot · Temel ölçüm · ${date}` : `Autopilot · Baseline · ${date}`,
    note: "baseline",
  });
  if (res.ok) {
    summary.baselineSent += res.sent;
    summary.campaignsCreated.push(res.campaignId);
    await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "baseline_sent", subjectType: "campaign", subjectId: res.campaignId,
      reason: { en: `Baseline simulation sent to ${res.sent} enrolled employee(s) so every risk score starts from real behavior, not a guess.`,
                tr: `${res.sent} kayıtlı çalışana temel ölçüm simülasyonu gönderildi; böylece her risk puanı tahmine değil gerçek davranışa dayanır.` },
      payload: { sent: res.sent, rejected: res.rejected, templateId: picked.template.id, generatedTemplate: picked.generated } });
  } else {
    summary.errors.push(`baseline: ${res.error}`);
    await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "baseline_blocked",
      reason: { en: `Baseline not sent: ${res.error}`, tr: `Temel ölçüm gönderilemedi: ${res.error}` } });
  }
}

/** Mark plan rows with a CAS on status so two overlapping runs can never both launch the same plan. */
async function claimPlans(ids: number[]): Promise<number[]> {
  const db = await getDb();
  if (!db || !ids.length) return [];
  const rows = await db
    .update(adaptiveCampaigns)
    .set({ status: "launching" })
    .where(and(inArray(adaptiveCampaigns.id, ids), inArray(adaptiveCampaigns.status, ["planned", "enqueued"])))
    .returning({ id: adaptiveCampaigns.id });
  return rows.map((r) => r.id);
}

async function setPlans(ids: number[], patch: Partial<AdaptiveCampaign>): Promise<void> {
  const db = await getDb();
  if (!db || !ids.length) return;
  await db.update(adaptiveCampaigns).set(patch).where(inArray(adaptiveCampaigns.id, ids));
}

/** Vishing plan: generate script + synthetic audio now; launch waits for the human gate. */
async function executeVishingPlan(orgId: number, settings: AiAutopilotSettings, plan: AdaptiveCampaign, target: Target, orgName: string, summary: ExecuteSummary): Promise<void> {
  const claimed = await claimPlans([plan.id]);
  if (!claimed.length) return;
  const language = plan.language as AiLanguage;
  const tr = language === "tr";
  const scenario = tr
    ? `Yüksek riskli bir çalışan için, taklit markalı bir BT yardım masası görevlisinin arayıp acil bir parola doğrulaması istediği kısa bir eğitim araması. Gerekçe: ${plan.reason ?? ""}`
    : `A short training call for a high-risk employee: a help-desk agent from an invented lookalike vendor asks for an urgent password verification. Rationale: ${plan.reason ?? ""}`;
  const sim = await generateVishingScript({ orgId, context: { orgId, language, orgName }, scenario, targetId: target.id });
  if (!sim) {
    await setPlans([plan.id], { status: "planned", skipReason: "vishing script generation failed; will retry" });
    summary.deferred++;
    return;
  }
  const synth = await synthesizeVishingAudio(orgId, sim.id);
  const next = settings.vishingRequiresApproval ? "awaiting_approval" : "approved";
  await setVishingStatus(orgId, sim.id, next);
  await setPlans([plan.id], { status: "awaiting_approval", vishingId: sim.id, skipReason: synth.ok ? null : `audio: ${synth.error ?? "failed"}` });
  summary.awaitingApproval++;
  await aiAudit({ orgId, actor: "autopilot", capability: "vishing", action: settings.vishingRequiresApproval ? "vishing_prepared_awaiting_approval" : "vishing_prepared_auto_approved",
    subjectType: "vishing", subjectId: sim.id,
    reason: settings.vishingRequiresApproval
      ? { en: `Prepared a vishing simulation for ${tname(target)} (risk ${Math.round(plan.riskScoreAtPlan ?? 0)}): script and generic synthetic voice are ready. Waiting for an administrator's approval before any call — robo-calls always need a human sign-off.`,
          tr: `${tname(target)} için (risk ${Math.round(plan.riskScoreAtPlan ?? 0)}) bir vishing simülasyonu hazırlandı: senaryo ve jenerik sentetik ses hazır. Arama yapılmadan önce yönetici onayı bekleniyor — otomatik aramalar her zaman insan onayı gerektirir.` }
      : { en: `Prepared and auto-approved a vishing simulation for ${tname(target)} (approval gate is off in settings).`,
          tr: `${tname(target)} için vishing simülasyonu hazırlandı ve otomatik onaylandı (ayarlarda onay kapısı kapalı).` },
    payload: { targetId: target.id, planId: plan.id, audioReady: synth.ok } });
}

/** Execute all open plans for ONE org. Safe to call from the cron and from the admin's "Run now". */
export async function executePlans(orgId: number, trigger: "daily" | "manual" | "event"): Promise<ExecuteSummary> {
  const summary: ExecuteSummary = { orgId, autopilot: false, baselineSent: 0, launched: 0, awaitingApproval: 0, deferred: 0, skipped: 0, campaignsCreated: [], errors: [] };
  try {
    const settings = await getAutopilot(orgId);
    summary.autopilot = settings.enabled;
    if (!settings.enabled) return summary; // kill switch: recommendations only

    const org = await getOrgById(orgId);
    const orgName = org?.name ?? "the organization";
    const ent = entitlementsFor(org ?? ({ plan: "free", planExpiresAt: null } as any));

    await bootstrapBaseline(orgId, settings, summary);

    const plans = await openPlans(orgId);
    if (!plans.length) return summary;

    if (!ent.full) {
      const db = await getDb();
      const [row] = db ? await db.select({ n: sql<number>`count(*)::int` }).from(campaigns).where(eq(campaigns.orgId, orgId)) : [{ n: 0 }];
      if ((row?.n ?? 0) >= ent.limits.campaigns) {
        await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "deferred_plan_limit",
          reason: { en: `${plans.length} planned simulation(s) are on hold: the free plan's campaign limit is reached. Upgrade to let the Autopilot continue.`,
                    tr: `${plans.length} planlı simülasyon beklemede: ücretsiz planın kampanya sınırına ulaşıldı. Otopilot'un devam etmesi için planı yükseltin.` },
          payload: { plans: plans.length } });
        summary.deferred += plans.length;
        return summary;
      }
    }

    const { targets, verifiedDomains } = await enrolledTargets(orgId);
    const byId = new Map(targets.map((t) => [t.id, t]));
    const counts = await autonomousSendCounts(orgId);
    let reserved = 0;
    let capHit = false;

    type Group = { key: string; attackType: string; difficulty: string; language: AiLanguage; plans: AdaptiveCampaign[]; targets: Target[] };
    const groups = new Map<string, Group>();

    for (const plan of plans) {
      const target = byId.get(plan.targetId);
      if (!target) {
        await setPlans([plan.id], { status: "skipped", skipReason: "target not enrolled / inactive" });
        summary.skipped++;
        await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "plan_skipped_not_enrolled", subjectType: "target", subjectId: plan.targetId,
          reason: { en: "Skipped a planned simulation: the employee is inactive or not on a verified, enrolled domain (consent gate).", tr: "Planlı simülasyon atlandı: çalışan pasif ya da doğrulanmış, kayıtlı bir alan adında değil (onay kapısı)." },
          payload: { planId: plan.id } });
        continue;
      }
      if (plan.recommendedChannel === "vishing") {
        await executeVishingPlan(orgId, settings, plan, target, orgName, summary);
        continue;
      }
      const verdict = await checkSendRails(settings, target, verifiedDomains, { today: counts.today + reserved, week: counts.week + reserved });
      if (!verdict.allowed) {
        if (verdict.code === "daily_cap" || verdict.code === "weekly_cap") {
          if (!capHit) {
            capHit = true;
            await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "deferred_cap", reason: verdict.reason, payload: { code: verdict.code, dailyCap: settings.dailyCap, weeklyCap: settings.weeklyCap } });
          }
          summary.deferred++;
          continue;
        }
        if (verdict.code === "cooldown") {
          summary.deferred++;
          await setPlans([plan.id], { skipReason: verdict.reason.en });
          continue;
        }
        await setPlans([plan.id], { status: "skipped", skipReason: verdict.reason.en });
        summary.skipped++;
        await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "plan_skipped", subjectType: "target", subjectId: target.id, reason: verdict.reason, payload: { planId: plan.id, code: verdict.code } });
        continue;
      }
      reserved++;
      // SMS has no delivery rail in the product yet → deliver the plan's lure by email (honest downgrade).
      const attackType = plan.recommendedChannel === "sms" || plan.recommendedAttackType === "smishing"
        ? "credential_harvest"
        : (ATTACK_TYPES.has(plan.recommendedAttackType) ? plan.recommendedAttackType : "credential_harvest");
      const language = (plan.language === "tr" ? "tr" : "en") as AiLanguage;
      const key = `${attackType}|${plan.recommendedDifficulty}|${language}`;
      const g = groups.get(key) ?? { key, attackType, difficulty: plan.recommendedDifficulty, language, plans: [], targets: [] };
      g.plans.push(plan); g.targets.push(target);
      groups.set(key, g);
    }

    if (!groups.size) return summary;
    const userId = await actingUserId(orgId, settings);
    if (!userId) { summary.errors.push("no acting user for autonomous campaign"); return summary; }

    for (const g of groups.values()) {
      const claimed = await claimPlans(g.plans.map((p) => p.id));
      if (!claimed.length) continue; // another run owns these
      const claimedSet = new Set(claimed);
      const plansNow = g.plans.filter((p) => claimedSet.has(p.id));
      const targetsNow = plansNow.map((p) => byId.get(p.targetId)!).filter(Boolean);
      const avoid = await seenTemplateIds(orgId, targetsNow.map((t) => t.id));
      const picked = await pickTemplate({ orgId, language: g.language, attackType: g.attackType, difficulty: g.difficulty, avoid, orgName });
      if (!picked) {
        await setPlans(claimed, { status: "planned", skipReason: "no suitable template; will retry" });
        summary.deferred += claimed.length;
        continue;
      }
      const date = new Date().toISOString().slice(0, 10);
      const name = g.language === "tr"
        ? `Otopilot · ${g.difficulty} · ${g.attackType.replace("_", " ")} · ${date}`
        : `Autopilot · ${g.difficulty} ${g.attackType.replace("_", " ")} · ${date}`;
      const res = await createAndLaunch({ orgId, userId, name, template: picked.template, targetIds: targetsNow.map((t) => t.id), language: g.language, note: `plans:${claimed.join(",")} trigger:${trigger}` });
      if (res.ok) {
        await setPlans(claimed, { status: "launched", campaignId: res.campaignId, templateId: picked.template.id, launchedAt: new Date(), skipReason: null });
        summary.launched += claimed.length;
        summary.campaignsCreated.push(res.campaignId);
        for (const p of plansNow) {
          const t = byId.get(p.targetId)!;
          await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "simulation_launched", subjectType: "target", subjectId: t.id,
            reason: { en: `Sent a ${g.difficulty} ${g.attackType.replace("_", " ")} simulation to ${tname(t)} (risk ${Math.round(p.riskScoreAtPlan ?? 0)}/100). Why: ${p.reason ?? "adaptive plan"}.`,
                      tr: `${tname(t)} adlı çalışana ${g.difficulty === "hard" ? "zor" : g.difficulty === "easy" ? "kolay" : "orta"} seviyede bir ${g.attackType.replace("_", " ")} simülasyonu gönderildi (risk ${Math.round(p.riskScoreAtPlan ?? 0)}/100). Neden: ${p.reason ?? "uyarlanabilir plan"}.` },
            payload: { planId: p.id, campaignId: res.campaignId, templateId: picked.template.id, generatedTemplate: picked.generated, trigger } });
        }
      } else {
        // Refused by a gate (allowlist / compliance / provider). Plans go back to open so the
        // next run retries after the admin fixes the cause; the reason is on the plan and in the log.
        await setPlans(claimed, { status: "planned", skipReason: res.error.slice(0, 500) });
        summary.deferred += claimed.length;
        summary.errors.push(res.error);
        await aiAudit({ orgId, actor: "autopilot", capability: "orchestrator", action: "launch_blocked",
          reason: { en: `Could not launch ${claimed.length} planned simulation(s): ${res.error}`, tr: `${claimed.length} planlı simülasyon başlatılamadı: ${res.error}` },
          payload: { plans: claimed, trigger } });
      }
    }
    return summary;
  } catch (e) {
    summary.errors.push(e instanceof Error ? e.message : String(e));
    console.warn("[ai-autopilot] executePlans:", e instanceof Error ? e.message : e);
    return summary;
  }
}
