// PS-AI-CORE-02 — Natural-Language Multi-Channel Campaign Builder.
//
// One Turkish OR English sentence → a full simulation: email template (subject +
// HTML body) + landing-page HTML + optional SMS + optional vishing script. Fully
// bilingual (native-reading output). Every generated artifact is checked against
// the lookalike-only guardrail BEFORE it is returned — a model that slips a real
// brand in is rejected, not stored.
import {
  completeJson,
  systemPreamble,
  type CoreAiContext,
} from "../_core/context";
import { assertLookalikeOnly, guardrailPromptRules } from "../_core/guardrails";

export interface CampaignBuildRequest {
  sentence: string;
  context: CoreAiContext;
  includeSms?: boolean;
  includeVishing?: boolean;
}

export interface BuiltCampaign {
  name: string;
  emailSubject: string;
  emailSenderName: string;
  emailHtml: string;
  landingPageHtml: string;
  lookalikeBrand: string;       // the INVENTED brand this simulation used
  lookalikeDomain: string;      // the INVENTED lookalike domain
  difficulty: "easy" | "medium" | "hard";
  attackType: string;
  sms?: string;
  vishingScript?: string;
  meta: { provider: string; model: string; language: "en" | "tr" };
}

interface RawBuilt {
  name?: unknown;
  emailSubject?: unknown;
  emailSenderName?: unknown;
  emailHtml?: unknown;
  landingPageHtml?: unknown;
  lookalikeBrand?: unknown;
  lookalikeDomain?: unknown;
  difficulty?: unknown;
  attackType?: unknown;
  sms?: unknown;
  vishingScript?: unknown;
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}

const DIFFICULTIES = new Set(["easy", "medium", "hard"]);

export async function buildCampaign(req: CampaignBuildRequest): Promise<BuiltCampaign> {
  const { context: ctx } = req;
  const tr = ctx.language === "tr";

  const system = [
    systemPreamble(ctx),
    guardrailPromptRules(ctx.language),
    "",
    "You are building an authorized phishing-SIMULATION for security-awareness training.",
    "Return ONLY a JSON object with these keys:",
    '  "name"            : a short internal campaign name',
    '  "lookalikeBrand"  : the INVENTED fictional brand this simulation impersonates',
    '  "lookalikeDomain" : an INVENTED lookalike domain (fictional; may look .com.tr-style)',
    '  "attackType"      : one of credential_harvest | link_click | attachment | smishing | pretexting',
    '  "difficulty"      : one of easy | medium | hard',
    '  "emailSenderName" : the display name of the fake sender',
    '  "emailSubject"    : the email subject line',
    '  "emailHtml"       : full HTML body of the phishing email (inline CSS; a call-to-action link)',
    '  "landingPageHtml" : full standalone HTML of the fake landing page the link leads to',
    req.includeSms ? '  "sms"             : a short SMS (smishing) variant (<=160 chars)' : "",
    req.includeVishing ? '  "vishingScript"   : a short spoken vishing call script for a GENERIC synthetic voice' : "",
    "Do NOT include real malware, real working credential capture, or any real brand/logo.",
    tr ? "Tüm metinler doğal, ana dil Türkçesi olmalı." : "All text must read as native English.",
  ]
    .filter(Boolean)
    .join("\n");

  const user = [
    tr ? "Kampanya isteği (tek cümle):" : "Campaign request (one sentence):",
    req.sentence.trim().slice(0, 1000),
  ].join("\n");

  const { data, provider, model } = await completeJson<RawBuilt>({
    system,
    user,
    maxTokens: 2400,
    temperature: 0.7,
    orgId: ctx.orgId,
  });

  const built: BuiltCampaign = {
    name: str(data.name, tr ? "Yapay Zekâ Kampanyası" : "AI Campaign"),
    emailSubject: str(data.emailSubject),
    emailSenderName: str(data.emailSenderName, tr ? "Bilgi İşlem" : "IT Support"),
    emailHtml: str(data.emailHtml),
    landingPageHtml: str(data.landingPageHtml),
    lookalikeBrand: str(data.lookalikeBrand),
    lookalikeDomain: str(data.lookalikeDomain),
    difficulty: DIFFICULTIES.has(String(data.difficulty)) ? (data.difficulty as BuiltCampaign["difficulty"]) : "medium",
    attackType: str(data.attackType, "credential_harvest"),
    meta: { provider, model, language: ctx.language },
  };
  if (req.includeSms) built.sms = str(data.sms) || undefined;
  if (req.includeVishing) built.vishingScript = str(data.vishingScript) || undefined;

  if (!built.emailSubject || !built.emailHtml || !built.landingPageHtml) {
    throw new Error("Campaign builder returned an incomplete template");
  }

  // GUARDRAIL: reject any real brand that slipped through, across every generated artifact.
  assertLookalikeOnly(
    built.name,
    built.emailSubject,
    built.emailSenderName,
    built.emailHtml,
    built.landingPageHtml,
    built.lookalikeBrand,
    built.lookalikeDomain,
    built.sms,
    built.vishingScript,
  );

  return built;
}
