// PS-AI-CORE-05 — Report-to-Simulation loop.
//
// From a user-reported suspicious email, extract the TTPs (tactics/techniques used)
// and threat-intel tags, then generate a NEW simulation template that mimics the
// pattern — using INVENTED lookalike brands only (never the real brand the real
// attacker impersonated). The generated template lands with moderationStatus
// 'pending' (not community-visible until approved) and is tagged with the extracted
// threat-intel tags. Bilingual.
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "../../db";
import { templates } from "../../../drizzle/schema";
import { reportedPhishTemplates, type ReportedPhishTemplate } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "../_core/ensure";
import { completeJson, systemPreamble, type CoreAiContext } from "../_core/context";
import { buildCampaign } from "../campaign-builder/campaignBuilder";
import { aiAudit } from "../_core/auditLog";

export interface ReportedEmailInput {
  subject?: string;
  senderDisplay?: string;
  senderAddress?: string;
  bodyExcerpt?: string;
}

export interface ReportToSimRequest {
  orgId: number;
  context: CoreAiContext;
  report: ReportedEmailInput;
  phishReportId?: number;
  createdByUserId?: number;
}

interface RawTtp {
  tactics?: unknown;        // e.g. ["urgency","authority","credential_harvest"]
  techniques?: unknown;     // free-form technique notes
  impersonatedType?: unknown; // e.g. "bank", "IT help desk" (category, NOT a real brand)
  threatIntelTags?: unknown;  // e.g. ["credential-phishing","invoice-fraud","tr-banking-lure"]
  confidence?: unknown;       // 0..1
  simulationSentence?: unknown; // one sentence describing an equivalent LOOKALIKE simulation
  attackType?: unknown;
}

export interface ReportToSimResult {
  reportedPhishTemplate: ReportedPhishTemplate | null;
  generatedTemplateId: number | null;
  threatIntelTags: string[];
  extractedTtps: Record<string, unknown>;
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => (x as string).trim()).filter(Boolean) : [];
}

export async function reportToSimulation(req: ReportToSimRequest): Promise<ReportToSimResult> {
  const { context: ctx } = req;
  const tr = ctx.language === "tr";

  const reportText = [
    req.report.subject ? `Subject: ${req.report.subject}` : "",
    req.report.senderDisplay ? `From (display): ${req.report.senderDisplay}` : "",
    req.report.senderAddress ? `From (address): ${req.report.senderAddress}` : "",
    req.report.bodyExcerpt ? `Body excerpt:\n${req.report.bodyExcerpt}` : "",
  ].filter(Boolean).join("\n").slice(0, 4000);

  const extractSystem = [
    systemPreamble(ctx),
    "",
    "Analyze a REAL suspicious email a user reported. Extract its attack pattern — do NOT reproduce",
    "any real brand name. Return ONLY a JSON object with keys:",
    '  "tactics"           : array of social-engineering tactics (urgency, authority, scarcity, fear, reward)',
    '  "techniques"        : array of technique notes (e.g. "spoofed display name", "lookalike domain", "credential form")',
    '  "impersonatedType"  : the CATEGORY impersonated (e.g. "bank", "IT help desk", "cargo company") — a category, NOT a real brand',
    '  "threatIntelTags"   : array of short kebab-case threat-intel tags',
    '  "attackType"        : one of credential_harvest | link_click | attachment | smishing | pretexting',
    '  "confidence"        : a number 0..1 for how confident the extraction is',
    '  "simulationSentence": ONE sentence describing an equivalent training simulation using an INVENTED lookalike brand',
  ].join("\n");

  const result: ReportToSimResult = {
    reportedPhishTemplate: null, generatedTemplateId: null, threatIntelTags: [], extractedTtps: {},
  };

  try {
    await ensureAiCoreTables();
    const { data } = await completeJson<RawTtp>({
      system: extractSystem,
      user: reportText || (tr ? "(Boş rapor)" : "(Empty report)"),
      maxTokens: 700,
      temperature: 0.3,
      orgId: req.orgId,
    });

    const tags = strArr(data.threatIntelTags);
    const ttps = {
      tactics: strArr(data.tactics),
      techniques: strArr(data.techniques),
      impersonatedType: typeof data.impersonatedType === "string" ? data.impersonatedType : null,
      attackType: typeof data.attackType === "string" ? data.attackType : "credential_harvest",
    };
    const confidence = typeof data.confidence === "number" ? Math.max(0, Math.min(1, data.confidence)) : null;
    const simSentence = typeof data.simulationSentence === "string" && data.simulationSentence.trim()
      ? data.simulationSentence.trim()
      : (tr
          ? `${ttps.impersonatedType ?? "bir kurum"} gibi görünen, aciliyet içeren, taklit markalı bir phishing simülasyonu oluştur.`
          : `Build a phishing simulation that mimics a ${ttps.impersonatedType ?? "an organization"} with urgency, using an invented lookalike brand.`);

    result.threatIntelTags = tags;
    result.extractedTtps = ttps;

    // Generate a lookalike template from the pattern (guardrail enforced inside buildCampaign).
    let generatedTemplateId: number | null = null;
    try {
      const built = await buildCampaign({ sentence: simSentence, context: ctx });
      const db = await getDb();
      if (db) {
        const [row] = await db
          .insert(templates)
          .values({
            orgId: req.orgId,
            createdByUserId: req.createdByUserId ?? null,
            name: built.name || (tr ? "Rapordan üretilen simülasyon" : "Report-derived simulation"),
            subject: built.emailSubject,
            senderName: built.emailSenderName,
            htmlBody: built.emailHtml,
            language: ctx.language,
            attackType: (ttps.attackType as any) || "credential_harvest",
            difficulty: built.difficulty,
            isBuiltIn: false,
            isShared: false,
            moderationStatus: "pending", // never community-visible until approved
            tags,
          })
          .returning({ id: templates.id });
        generatedTemplateId = row?.id ?? null;
      }
    } catch (e) {
      console.warn("[ai-report-to-sim] template generation:", e instanceof Error ? e.message : e);
    }
    result.generatedTemplateId = generatedTemplateId;

    const db = await getDb();
    if (db) {
      const [row] = await db
        .insert(reportedPhishTemplates)
        .values({
          orgId: req.orgId,
          phishReportId: req.phishReportId ?? null,
          language: ctx.language,
          extractedTtps: ttps,
          threatIntelTags: tags,
          generatedTemplateId,
          status: generatedTemplateId ? "template_generated" : "extracted",
          confidence,
          createdByUserId: req.createdByUserId ?? null,
        })
        .returning();
      result.reportedPhishTemplate = row ?? null;
    }
    return result;
  } catch (e) {
    console.warn("[ai-report-to-sim] reportToSimulation:", e instanceof Error ? e.message : e);
    return result;
  }
}

/** Read an org's reported-phish → template records. */
export type ReportedPhishTemplateView = ReportedPhishTemplate & {
  template: { id: number; name: string; subject: string; senderName: string | null; attackType: string; difficulty: string; language: string } | null;
};

/** Newest first, with the generated lookalike template's headline fields joined in (never its HTML). */
export async function getReportedPhishTemplates(orgId: number): Promise<ReportedPhishTemplateView[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select().from(reportedPhishTemplates).where(eq(reportedPhishTemplates.orgId, orgId)).orderBy(desc(reportedPhishTemplates.createdAt)).limit(200);
    const ids = rows.map((r) => r.generatedTemplateId).filter((x): x is number => typeof x === "number");
    const tmap = new Map<number, ReportedPhishTemplateView["template"]>();
    if (ids.length) {
      const ts = await db
        .select({ id: templates.id, name: templates.name, subject: templates.subject, senderName: templates.senderName, attackType: templates.attackType, difficulty: templates.difficulty, language: templates.language })
        .from(templates)
        .where(and(eq(templates.orgId, orgId), inArray(templates.id, ids)));
      for (const t of ts) tmap.set(t.id, t);
    }
    return rows.map((r) => ({ ...r, template: r.generatedTemplateId ? tmap.get(r.generatedTemplateId) ?? null : null }));
  } catch {
    return [];
  }
}

/**
 * "Convert to simulation template": the admin accepts the generated lookalike template for use in
 * this org. The template row already exists (private to the org, pending for the community); this
 * marks the report as converted and audits who accepted it.
 */
export async function convertReportedTemplate(orgId: number, id: number, userId?: number): Promise<ReportedPhishTemplate | null> {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(reportedPhishTemplates).where(and(eq(reportedPhishTemplates.orgId, orgId), eq(reportedPhishTemplates.id, id))).limit(1);
  if (!row || !row.generatedTemplateId) return null;
  await db.update(reportedPhishTemplates).set({ status: "converted" }).where(eq(reportedPhishTemplates.id, id));
  await aiAudit({ orgId, actor: "admin", capability: "report_to_sim", action: "template_converted", subjectType: "template", subjectId: row.generatedTemplateId,
    reason: { en: "An administrator accepted the lookalike template generated from a reported email; it is now available under Templates.", tr: "Bir yönetici, bildirilen e-postadan üretilen taklit şablonu kabul etti; artık Şablonlar altında kullanılabilir." },
    payload: { reportedId: id, tags: row.threatIntelTags ?? [], userId: userId ?? null } });
  return { ...row, status: "converted" };
}
