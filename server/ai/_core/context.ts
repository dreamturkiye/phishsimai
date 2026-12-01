// PS-AI-CORE — the shared language layer every AI capability runs through.
//
// Every AI call receives a CoreAiContext carrying language ('en' | 'tr') and the
// cultural context needed for NATIVE-reading output. Turkish output must read as
// native Turkish, not a translation. All LLM calls go through the repo's existing
// llmComplete (server/os/llmChat.ts) — we never add a second LLM client — so the
// provider chain, the Cerebras zai-glm-4.7 reasoning_effort rule, the 8192-token
// free-tier cap and the response_format 400-fallback are all inherited unchanged.
import { llmComplete, type LlmMessage } from "../../os/llmChat";
import { chargeAiCall, AiBudgetExceeded } from "./budget";

export type AiLanguage = "en" | "tr";

/** The context object passed into every AI capability. */
export interface CoreAiContext {
  language: AiLanguage;
  orgName: string;
  /** PS-AI-AUTOPILOT: when set, every LLM call is charged against the org's daily budget. */
  orgId?: number;
  userRole?: string;
  department?: string;
  /** Free-form notes that steer tone/register — merged with the language default below. */
  culturalNotes?: string;
  /** Prior simulation failures for this audience, so generation can target real weak spots. */
  previousFailures?: string[];
  /** Threat-intel context (e.g. TTPs/tags from a reported email) for report-to-sim + orchestrator. */
  threatIntelContext?: string;
}

/** Default cultural context per language — so a caller that only sets `language` still gets
 *  native-reading output. Merged with any caller-supplied culturalNotes. */
export function defaultCulturalContext(language: AiLanguage): string {
  if (language === "tr") {
    return [
      "Hedef kitle Türkiye'deki çalışanlar. Türkçe metin tamamen doğal, ana dil Türkçesi olmalı.",
      "Resmî kurumsal e-postalarda kibar-resmî dil (siz/rica ederiz), acil/baskı tonu gerçekçi olmalı.",
      "Türk iş kültürüne uygun selamlama ve imza biçimleri kullanın.",
    ].join(" ");
  }
  return [
    "Audience is employees at a company. Write idiomatic business English.",
    "Formal corporate emails use a polite, professional register; urgency should feel realistic.",
  ].join(" ");
}

/** Build the standard system preamble shared by capabilities (language + cultural steer). */
export function systemPreamble(ctx: CoreAiContext): string {
  const culture = [defaultCulturalContext(ctx.language), ctx.culturalNotes].filter(Boolean).join(" ");
  const lines = [
    ctx.language === "tr"
      ? "Çıktıyı TAMAMEN Türkçe ve ana dil gibi yaz."
      : "Write ALL output in natural, native English.",
    `Organization: ${ctx.orgName}.`,
  ];
  if (ctx.department) lines.push(`Target department: ${ctx.department}.`);
  if (ctx.userRole) lines.push(`Target role: ${ctx.userRole}.`);
  if (ctx.previousFailures?.length) {
    lines.push(`Known weak spots for this audience: ${ctx.previousFailures.slice(0, 8).join("; ")}.`);
  }
  if (ctx.threatIntelContext) lines.push(`Threat-intel context: ${ctx.threatIntelContext}.`);
  lines.push(culture);
  return lines.join("\n");
}

/** Strip markdown code fences and isolate the JSON object/array a model returned. */
export function stripJsonFences(text: string): string {
  const cleaned = (text || "").replace(/```json/gi, "").replace(/```/g, "").trim();
  return cleaned;
}

/** Parse a model's JSON reply tolerantly: strip fences, else grab the first {...} / [...] span. */
export function parseModelJson<T = unknown>(text: string): T {
  const cleaned = stripJsonFences(text);
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]) as T;
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) return JSON.parse(arrMatch[0]) as T;
    throw new Error("AI returned no parseable JSON");
  }
}

// ── PS-AI-AUTOPILOT hardening: caps + retry/backoff around the shared chain ─────────────────────
/** Hard per-call output cap. The Cerebras free tier is 8,192 ctx; the builder's 2,400 is the max. */
export const MAX_OUTPUT_TOKENS = 2400;
const RETRY_DELAYS_MS = [400, 1200];

function isTransient(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  // Provider hiccups, rate limits, timeouts, and a malformed JSON reply are worth ONE more try.
  return /timeout|timed out|ECONNRESET|EAI_AGAIN|fetch failed|429|502|503|504|rate limit|temporarily|no parseable JSON|structural validation|Unexpected token|JSON/i.test(msg);
}

async function withRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (e instanceof AiBudgetExceeded || !isTransient(e) || attempt === RETRY_DELAYS_MS.length) throw e;
      const delay = RETRY_DELAYS_MS[attempt];
      console.warn(`[ai-core] ${label} attempt ${attempt + 1} failed (${e instanceof Error ? e.message : e}); retrying in ${delay}ms`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

/**
 * Structured completion. Asks for JSON via response_format {type:'json_object'} (the repo rule —
 * NOT json_schema), and llmComplete already falls back to no response_format if a provider 400s.
 * We still parse/validate server-side via parseModelJson. `validate` lets a caller reject a
 * structurally-wrong reply so the error is explicit rather than a silent bad object.
 *
 * Hardened: output tokens are clamped to MAX_OUTPUT_TOKENS, transient failures (provider, rate
 * limit, unparseable JSON) are retried with backoff, and when `orgId` is given the call is charged
 * against the org's daily LLM budget FIRST (AiBudgetExceeded is never retried).
 */
export async function completeJson<T = unknown>(opts: {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  validate?: (v: unknown) => v is T;
  orgId?: number;
}): Promise<{ data: T; provider: string; model: string }> {
  const messages: LlmMessage[] = [
    { role: "system", content: opts.system },
    { role: "user", content: opts.user },
  ];
  const maxTokens = Math.min(opts.maxTokens ?? 1200, MAX_OUTPUT_TOKENS);
  if (opts.orgId) await chargeAiCall(opts.orgId, maxTokens);
  return withRetry("completeJson", async () => {
    const res = await llmComplete({
      messages,
      max_tokens: maxTokens,
      temperature: opts.temperature ?? 0.6,
      response_format: { type: "json_object" },
    });
    const data = parseModelJson<T>(res.text);
    if (opts.validate && !opts.validate(data)) {
      throw new Error("AI reply failed structural validation");
    }
    return { data, provider: res.provider, model: res.model };
  });
}

/** Plain text completion through the shared chain (same caps / retry / budget rules). */
export async function completeText(opts: {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  orgId?: number;
}): Promise<{ text: string; provider: string; model: string }> {
  const maxTokens = Math.min(opts.maxTokens ?? 800, MAX_OUTPUT_TOKENS);
  if (opts.orgId) await chargeAiCall(opts.orgId, maxTokens);
  return withRetry("completeText", async () => {
    const res = await llmComplete({
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
      max_tokens: maxTokens,
      temperature: opts.temperature ?? 0.6,
    });
    return { text: res.text.trim(), provider: res.provider, model: res.model };
  });
}

export function coerceLanguage(v: unknown): AiLanguage {
  return v === "tr" ? "tr" : "en";
}
