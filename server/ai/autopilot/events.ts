// PS-AI-AUTOPILOT — event-driven entry points (what makes the program "self-improving").
//
// Called fire-and-forget from the tracking routes (server/email/tracker.ts) and the phish-report
// intake. Rules that keep this safe and cheap:
//   • Risk re-scoring is pure arithmetic (no LLM) and ALWAYS runs — it is analytics, not an action.
//   • Everything that costs an LLM call or touches an employee (micro-training, report-to-sim)
//     runs ONLY when the org's Autopilot is ON and the matching trigger is enabled.
//   • No event ever LAUNCHES a simulation. Events plan; the daily run (or the admin's "Run now")
//     executes, inside caps + cooldown. That is the structural guarantee against click→send loops.
//   • Micro-training is generated at most once per simulation result (idempotent per result).
import { eq } from "drizzle-orm";
import { getDb, getOrgById } from "../../db";
import { campaignResults, campaigns, templates } from "../../../drizzle/schema";
import { recalculateRiskProfile, type RiskEventType } from "../risk/riskEngine";
import { onRiskChange } from "../orchestrator/orchestrator";
import { generateMicroTraining, getMomentForResult, acknowledgeMomentForResult } from "../micro-training/microTraining";
import { reportToSimulation, type ReportedEmailInput } from "../report-to-sim/reportToSim";
import { getAutopilot } from "./autopilot";
import { aiAudit } from "../_core/auditLog";
import type { AiLanguage } from "../_core/context";
import type { MicroTrainingMoment } from "../../../drizzle/aiSchema";

interface ResultContext {
  resultId: number;
  orgId: number;
  targetId: number;
  campaignId: number;
  language: AiLanguage;
  senderName: string | null;
  subject: string | null;
  attackType: string | null;
}

async function contextForToken(token: string): Promise<ResultContext | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const rows = await db
      .select({
        resultId: campaignResults.id, orgId: campaignResults.orgId, targetId: campaignResults.targetId, campaignId: campaignResults.campaignId,
        language: campaigns.language, cSender: campaigns.senderName, tSender: templates.senderName, subject: templates.subject, attackType: templates.attackType,
      })
      .from(campaignResults)
      .innerJoin(campaigns, eq(campaigns.id, campaignResults.campaignId))
      .leftJoin(templates, eq(templates.id, campaigns.templateId))
      .where(eq(campaignResults.trackingToken, token))
      .limit(1);
    const r = rows[0];
    if (!r) return null;
    return {
      resultId: r.resultId, orgId: r.orgId, targetId: r.targetId, campaignId: r.campaignId,
      language: r.language === "tr" ? "tr" : "en",
      senderName: r.cSender ?? r.tSender ?? null, subject: r.subject ?? null, attackType: r.attackType ?? null,
    };
  } catch {
    return null;
  }
}

const RISK_EVENT: Record<string, RiskEventType> = { open: "open", click: "click", submit: "submit", report: "report", training: "training" };

/**
 * A simulation event happened for a tracking token. Re-score risk (always), plan if now top-risk
 * (always — a recommendation), and when Autopilot is on, generate the instant micro-training.
 * Never throws; never blocks the HTTP response that fired it.
 */
export async function onSimulationEvent(token: string, event: "open" | "click" | "submit" | "report" | "training"): Promise<void> {
  try {
    const ctx = await contextForToken(token);
    if (!ctx) return;
    const riskEvent = RISK_EVENT[event] ?? "open";
    await recalculateRiskProfile(ctx.orgId, ctx.targetId, riskEvent, ctx.language);
    const plan = await onRiskChange(ctx.orgId, ctx.targetId, riskEvent, ctx.language);
    if (plan) {
      await aiAudit({ orgId: ctx.orgId, actor: "autopilot", capability: "orchestrator", action: "plan_created_on_event", subjectType: "target", subjectId: ctx.targetId,
        reason: { en: `After a "${event}" event this employee entered the top-risk group; the next simulation was planned (${plan.recommendedDifficulty} ${plan.recommendedAttackType} via ${plan.recommendedChannel}). It will be sent in the next run, inside the cooldown and caps.`,
                  tr: `"${event}" olayından sonra bu çalışan en yüksek risk grubuna girdi; sonraki simülasyon planlandı (${plan.recommendedDifficulty} ${plan.recommendedAttackType}, kanal: ${plan.recommendedChannel}). Bekleme süresi ve sınırlar içinde bir sonraki çalışmada gönderilecek.` },
        payload: { event, planId: plan.id, riskScoreAtPlan: plan.riskScoreAtPlan } });
    }
    if (event === "click" || event === "submit") {
      const settings = await getAutopilot(ctx.orgId);
      const on = settings.enabled && (event === "click" ? settings.microTrainingOnClick : settings.microTrainingOnSubmit);
      if (on) await ensureMomentForResult(ctx, event === "submit" ? "credential_submit" : "click");
    }
    if (event === "training") {
      await acknowledgeMomentForResult(ctx.orgId, ctx.resultId);
    }
  } catch (e) {
    console.warn("[ai-events] onSimulationEvent:", e instanceof Error ? e.message : e);
  }
}

/** Generate the micro-training for this result exactly once (idempotent per result). */
async function ensureMomentForResult(ctx: ResultContext, trigger: "click" | "credential_submit"): Promise<MicroTrainingMoment | null> {
  const existing = await getMomentForResult(ctx.orgId, ctx.resultId);
  if (existing) return existing;
  const org = await getOrgById(ctx.orgId);
  const moment = await generateMicroTraining({
    orgId: ctx.orgId, targetId: ctx.targetId, campaignResultId: ctx.resultId, trigger,
    context: { orgId: ctx.orgId, language: ctx.language, orgName: org?.name ?? "the organization" },
    simulation: { senderName: ctx.senderName ?? undefined, subject: ctx.subject ?? undefined, attackType: ctx.attackType ?? undefined },
  });
  if (moment) {
    await aiAudit({ orgId: ctx.orgId, actor: "autopilot", capability: "micro_training", action: "micro_training_generated", subjectType: "target", subjectId: ctx.targetId,
      reason: { en: `Generated a ${moment.estimatedSeconds}-second micro-training in ${ctx.language === "tr" ? "Turkish" : "English"} right after the employee ${trigger === "credential_submit" ? "entered credentials on the simulated page" : "clicked the simulated link"}, naming the exact cues they missed.`,
                tr: `Çalışan ${trigger === "credential_submit" ? "simüle sayfaya kimlik bilgisi girdikten" : "simüle bağlantıya tıkladıktan"} hemen sonra, kaçırdığı ipuçlarını tek tek belirten ${moment.estimatedSeconds} saniyelik ${ctx.language === "tr" ? "Türkçe" : "İngilizce"} bir mikro eğitim üretildi.` },
      payload: { momentId: moment.id, campaignResultId: ctx.resultId, trigger } });
  }
  return moment;
}

/**
 * For the landing page: return the personalized module for this token, generating it (bounded by
 * `timeoutMs`) when Autopilot is on and it does not exist yet. null → the page uses its static lesson.
 */
export async function momentForLanding(token: string, timeoutMs = 7000): Promise<MicroTrainingMoment | null> {
  try {
    const ctx = await contextForToken(token);
    if (!ctx) return null;
    const existing = await getMomentForResult(ctx.orgId, ctx.resultId);
    if (existing) return existing;
    const settings = await getAutopilot(ctx.orgId);
    if (!settings.enabled || !settings.microTrainingOnClick) return null;
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), timeoutMs));
    return await Promise.race([ensureMomentForResult(ctx, "click"), timeout]);
  } catch {
    return null;
  }
}

/** Minimal, safe markdown → HTML for the landing page (headings, bold, bullets, paragraphs). */
export function renderMomentHtml(m: MicroTrainingMoment): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = (m.bodyMarkdown || "").split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { if (inList) { out.push("</ul>"); inList = false; } continue; }
    const li = line.match(/^[-*•]\s+(.*)$/);
    if (li) { if (!inList) { out.push("<ul>"); inList = true; } out.push(`<li>${inline(li[1])}</li>`); continue; }
    if (inList) { out.push("</ul>"); inList = false; }
    const h = line.match(/^#{1,3}\s+(.*)$/);
    if (h) { out.push(`<h3>${inline(h[1])}</h3>`); continue; }
    out.push(`<p>${inline(line)}</p>`);
  }
  if (inList) out.push("</ul>");
  function inline(s: string): string {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`(.+?)`/g, "<code>$1</code>");
  }
  const cues = Array.isArray(m.cuesMissed) ? (m.cuesMissed as string[]) : [];
  const tr = m.language === "tr";
  const cuesHtml = cues.length
    ? `<div class="mt-cues"><div class="mt-cues-h">${tr ? "Kaçırdığınız ipuçları" : "Cues you missed"}</div><ul>${cues.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></div>`
    : "";
  return `<div class="mt-wrap"><div class="mt-badge">${tr ? "Size özel mikro eğitim" : "Your personal micro-training"} · ${m.estimatedSeconds}s</div><h2 class="mt-title">${esc(m.title)}</h2>${cuesHtml}<div class="mt-body">${out.join("")}</div></div>`;
}

/**
 * A user reported a REAL suspicious email (non-simulation). When Autopilot + report-to-sim auto
 * are on, extract its TTPs and generate a tagged LOOKALIKE template from it. Fire-and-forget.
 */
export async function onPhishReported(orgId: number, report: ReportedEmailInput, phishReportId?: number): Promise<void> {
  try {
    const settings = await getAutopilot(orgId);
    if (!settings.enabled || !settings.reportToSimAuto) return;
    const org = await getOrgById(orgId);
    const result = await reportToSimulation({
      orgId, report, phishReportId,
      context: { orgId, language: settings.language === "tr" ? "tr" : "en", orgName: org?.name ?? "the organization" },
    });
    await aiAudit({ orgId, actor: "autopilot", capability: "report_to_sim", action: result.generatedTemplateId ? "report_converted_auto" : "report_extracted_auto",
      subjectType: "template", subjectId: result.generatedTemplateId,
      reason: result.generatedTemplateId
        ? { en: `A reported real phishing email was analyzed (${result.threatIntelTags.slice(0, 4).join(", ") || "tactics extracted"}) and an equivalent lookalike training template was generated automatically — no real brand carried over.`,
            tr: `Bildirilen gerçek bir phishing e-postası analiz edildi (${result.threatIntelTags.slice(0, 4).join(", ") || "taktikler çıkarıldı"}) ve eşdeğer bir taklit eğitim şablonu otomatik üretildi — gerçek marka taşınmadı.` }
        : { en: "A reported email was analyzed and its tactics were recorded; template generation was not possible this time.", tr: "Bildirilen bir e-posta analiz edildi ve taktikleri kaydedildi; bu kez şablon üretilemedi." },
      payload: { phishReportId: phishReportId ?? null, tags: result.threatIntelTags } });
  } catch (e) {
    console.warn("[ai-events] onPhishReported:", e instanceof Error ? e.message : e);
  }
}
