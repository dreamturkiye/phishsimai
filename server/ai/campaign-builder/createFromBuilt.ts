// PS-AI-AUTOPILOT — one sentence → a COMPLETE campaign.
//
// Takes a BuiltCampaign (from buildCampaign) and turns it into real product objects: a private org
// template + a campaign whose targets the AI picks by risk (or the admin chose), optionally
// scheduled, optionally launched right now through the SAME gated launch core as the admin button.
//
// Guardrails: the content is re-asserted lookalike-only server-side (a client could tamper with
// what it sends back); targets are restricted to enrolled, active employees; launch respects the
// allowlist gate + compliance floor + plan entitlements exactly like a manual launch.
import { getDb, getOrgById, createTemplate, createCampaign, getTemplateById, getCampaigns } from "../../db";
import { campaigns, type Template } from "../../../drizzle/schema";
import { sql } from "drizzle-orm";
import { assertLookalikeOnly } from "../_core/guardrails";
import { aiAudit } from "../_core/auditLog";
import { entitlementsFor, upgradeMessage } from "../../lib/entitlements";
import { launchCampaign, LaunchError } from "../../lib/campaignLaunch";
import { getRiskProfiles, selectTopRisk } from "../risk/riskEngine";
import { enrolledTargets, getAutopilot, AUTOPILOT_NOTE_TAG } from "../autopilot/autopilot";
import type { BuiltCampaign } from "./campaignBuilder";
import type { AiLanguage } from "../_core/context";

const ATTACK_TYPES = new Set(["credential_harvest", "link_click", "attachment", "vishing", "smishing", "pretexting"]);

export interface CreateFromBuiltInput {
  orgId: number;
  userId: number;
  language: AiLanguage;
  /** Either a freshly built campaign (saved as a new template) or an existing template id. */
  built?: BuiltCampaign;
  templateId?: number;
  name?: string;
  targetMode: "top_risk" | "all_enrolled" | "ids";
  targetIds?: number[];
  /** unix ms; when set and not launching now, the campaign is created as `scheduled`. */
  scheduledAt?: number | null;
  launch: boolean;
}

export interface CreateFromBuiltResult {
  templateId: number;
  campaignId: number;
  targetCount: number;
  status: "draft" | "scheduled" | "active";
  launched: boolean;
  sent?: number;
  rejected?: number;
  message?: string;
  lookalikeBrand?: string;
}

export class CreateError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.name = "CreateError"; this.status = status; }
}

function str(v: unknown, max = 255): string { return typeof v === "string" ? v.trim().slice(0, max) : ""; }

export async function createFromBuilt(input: CreateFromBuiltInput): Promise<CreateFromBuiltResult> {
  const org = await getOrgById(input.orgId);
  if (!org) throw new CreateError(404, "Organization not found");
  const ent = entitlementsFor(org);

  // 1. Template — re-assert the guardrail on anything the client sent back.
  let template: Template | undefined;
  let lookalikeBrand: string | undefined;
  if (input.built) {
    const b = input.built;
    const name = str(b.name) || (input.language === "tr" ? "Yapay Zekâ Kampanyası" : "AI Campaign");
    const subject = str(b.emailSubject, 500);
    const senderName = str(b.emailSenderName, 150) || null;
    const emailHtml = typeof b.emailHtml === "string" ? b.emailHtml : "";
    if (!subject || !emailHtml) throw new CreateError(400, "Generated template is incomplete.");
    assertLookalikeOnly(name, subject, senderName, emailHtml, b.landingPageHtml, b.lookalikeBrand, b.lookalikeDomain, b.sms, b.vishingScript);
    lookalikeBrand = str(b.lookalikeBrand, 120) || undefined;
    template = await createTemplate({
      orgId: input.orgId, createdByUserId: input.userId, name, subject, senderName, htmlBody: emailHtml,
      language: input.language,
      attackType: (ATTACK_TYPES.has(String(b.attackType)) ? String(b.attackType) : "credential_harvest") as Template["attackType"],
      industry: null, difficulty: (["easy", "medium", "hard"].includes(String(b.difficulty)) ? String(b.difficulty) : "medium") as Template["difficulty"],
      mspTenantId: null, isBuiltIn: false, isShared: false, moderationStatus: "pending", isMspTemplate: false,
      tags: ["ai-builder", "lookalike", lookalikeBrand ?? ""].filter(Boolean),
    });
  } else if (input.templateId) {
    template = await getTemplateById(input.templateId, input.orgId);
    if (!template) throw new CreateError(404, "Template not found");
  } else {
    throw new CreateError(400, "built or templateId required");
  }

  // 2. Targets — ONLY enrolled, active employees; by risk when asked.
  const { targets } = await enrolledTargets(input.orgId);
  let chosen = targets;
  if (input.targetMode === "ids") {
    const want = new Set(input.targetIds ?? []);
    chosen = targets.filter((t) => want.has(t.id));
  } else if (input.targetMode === "top_risk") {
    const profiles = await getRiskProfiles(input.orgId);
    const top = new Set(selectTopRisk(profiles, 0.2).map((p) => p.targetId));
    const byRisk = targets.filter((t) => top.has(t.id));
    chosen = byRisk.length ? byRisk : targets; // no scores yet → everyone enrolled (the baseline)
  }
  if (!chosen.length) throw new CreateError(400, "No enrolled employees to target. Add employees on a verified domain first.");

  // 3. Entitlements (same rules as campaigns.create).
  if (!ent.full) {
    if (input.scheduledAt && !ent.limits.scheduling) throw new CreateError(403, upgradeMessage("scheduling", "Scheduled & recurring campaigns are a paid feature."));
    const existing = await getCampaigns(input.orgId);
    if (existing.length >= ent.limits.campaigns) throw new CreateError(403, upgradeMessage("campaign", `Your free plan includes ${ent.limits.campaigns} campaign. Upgrade to launch more.`));
  }

  // 4. Campaign.
  const autopilot = await getAutopilot(input.orgId);
  const scheduledAt = !input.launch && input.scheduledAt ? new Date(input.scheduledAt) : null;
  const name = str(input.name) || template.name;
  const campaign = await createCampaign({
    orgId: input.orgId, createdByUserId: input.userId, name, templateId: template.id,
    status: scheduledAt ? "scheduled" : "draft", language: input.language, targetDepartmentIds: [],
    targetIds: chosen.map((t) => t.id), scheduledAt, completedAt: null, isRecurring: false, cronExpression: null,
    scheduleCronTaskUid: null, senderName: template.senderName ?? null, senderEmail: null, trackingDomain: null,
    notes: `${autopilot.enabled ? AUTOPILOT_NOTE_TAG + " " : ""}ai-builder targets:${input.targetMode}`,
    captureCredentials: template.attackType === "credential_harvest",
    loginPageBrand: "generic_it", // lookalike-only applies to the landing page skin too
    campaignType: "email",
  });

  await aiAudit({ orgId: input.orgId, actor: "admin", capability: "builder", action: "campaign_created", subjectType: "campaign", subjectId: campaign.id,
    reason: { en: `Campaign "${name}" created from one sentence: ${chosen.length} enrolled employee(s) ${input.targetMode === "top_risk" ? "picked by risk score" : input.targetMode === "ids" ? "chosen by the administrator" : "(all enrolled)"}${scheduledAt ? `, scheduled for ${scheduledAt.toISOString().slice(0, 16).replace("T", " ")} UTC` : ""}. Lookalike brand only${lookalikeBrand ? ` (${lookalikeBrand})` : ""}.`,
              tr: `"${name}" kampanyası tek cümleden oluşturuldu: ${chosen.length} kayıtlı çalışan ${input.targetMode === "top_risk" ? "risk puanına göre seçildi" : input.targetMode === "ids" ? "yönetici tarafından seçildi" : "(tüm kayıtlılar)"}${scheduledAt ? `, ${scheduledAt.toISOString().slice(0, 16).replace("T", " ")} UTC için zamanlandı` : ""}. Yalnızca taklit marka${lookalikeBrand ? ` (${lookalikeBrand})` : ""}.` },
    payload: { templateId: template.id, targetCount: chosen.length, targetMode: input.targetMode, scheduled: !!scheduledAt, lookalikeBrand: lookalikeBrand ?? null } });

  const base: CreateFromBuiltResult = { templateId: template.id, campaignId: campaign.id, targetCount: chosen.length, status: scheduledAt ? "scheduled" : "draft", launched: false, lookalikeBrand };
  if (!input.launch) return base;

  // 5. Launch now — through the one gated core.
  try {
    const r = await launchCampaign({ orgId: input.orgId, campaignId: campaign.id, actor: "admin" });
    await aiAudit({ orgId: input.orgId, actor: "admin", capability: "builder", action: "campaign_launched", subjectType: "campaign", subjectId: campaign.id,
      reason: { en: `Launched: ${r.sent} sent${r.rejected ? `, ${r.rejected} blocked by the consent gate` : ""}.`, tr: `Başlatıldı: ${r.sent} gönderildi${r.rejected ? `, ${r.rejected} onay kapısı tarafından engellendi` : ""}.` },
      payload: { sent: r.sent, rejected: r.rejected, failed: r.failed } });
    return { ...base, status: "active", launched: true, sent: r.sent, rejected: r.rejected, message: r.message };
  } catch (e) {
    // The campaign stays as a draft the admin can fix and launch from /campaigns — never a silent loss.
    const msg = e instanceof LaunchError ? e.message : (e instanceof Error ? e.message : String(e));
    await aiAudit({ orgId: input.orgId, actor: "admin", capability: "builder", action: "launch_blocked", subjectType: "campaign", subjectId: campaign.id,
      reason: { en: `Created as a draft; launch was refused: ${msg}`, tr: `Taslak olarak oluşturuldu; başlatma reddedildi: ${msg}` } });
    throw new CreateError(e instanceof LaunchError && e.code === "PRECONDITION_FAILED" ? 412 : 400, `${msg} (campaign saved as draft #${campaign.id})`);
  }
}

/** Due scheduled campaigns across all orgs (for the hourly scheduler). */
export async function dueScheduledCampaignIds(now = new Date()): Promise<Array<{ id: number; orgId: number }>> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ id: campaigns.id, orgId: campaigns.orgId })
    .from(campaigns)
    .where(sql`${campaigns.status} = 'scheduled' AND ${campaigns.scheduledAt} IS NOT NULL AND ${campaigns.scheduledAt} <= ${now}`);
  return rows;
}

