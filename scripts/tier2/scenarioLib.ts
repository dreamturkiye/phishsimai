// PS-TIER2 PR-2 — shared library for generating + validating TR lookalike phishing scenarios.
// Used by scripts/tier2/genTrScenarios.ts (the generator) AND server/tier2/content.test.ts (the
// guardrail test over the final JSON). Everything here is pure/deterministic and network-free.
//
// HARD GUARDRAIL: every scenario uses INVENTED lookalike brands only — never a real brand/logo.
// Validation runs each item through assertLookalikeOnly over the VISIBLE content (CSS boilerplate
// like a font stack or a <meta> tag is not brand impersonation and is stripped before scanning),
// with Turkish-diacritic folding already built into the scanner.
import { scanForRealBrands } from "../../server/ai/_core/guardrails";

export interface TrTemplate {
  name: string;
  subject: string;
  senderName: string;
  htmlBody: string;
  difficulty: "easy" | "medium" | "hard";
  attackType: "link_click" | "credential_harvest" | "attachment";
  language: "tr";
  industry: string;
  tags: string[];
  isBuiltIn: boolean;
  isShared: boolean;
  orgId: null;
  createdByUserId: null;
  learningMoment: string;
}

export const REQUIRED_KEYS: (keyof TrTemplate)[] = [
  "name", "subject", "senderName", "htmlBody", "difficulty", "attackType",
  "language", "industry", "tags", "isBuiltIn", "isShared", "orgId", "createdByUserId", "learningMoment",
];

/** Strip <style> blocks, font-family declarations and tags so we scan human-visible copy + hrefs. */
export function visibleText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/font-family:[^;"}]*/gi, " ")
    .replace(/<meta[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The one text we scan for real brands: every human-facing field + hrefs, de-boilerplated. */
export function scanableText(t: TrTemplate): string {
  // keep href targets (lookalike domains) by pulling them out before stripping tags
  const hrefs = Array.from(t.htmlBody.matchAll(/href="([^"]*)"/g)).map((m) => m[1]).join(" ");
  return [t.name, t.subject, t.senderName, t.industry, t.learningMoment, visibleText(t.htmlBody), hrefs].join("\n");
}

export interface ValidationIssue { reason: string; brands?: string[] }

/** Validate one template. Returns null if clean, else the reason it must be dropped. */
export function validateTemplate(t: any): ValidationIssue | null {
  for (const k of REQUIRED_KEYS) if (!(k in t)) return { reason: `missing key ${k}` };
  if (t.language !== "tr") return { reason: "language must be tr" };
  if (!["easy", "medium", "hard"].includes(t.difficulty)) return { reason: "bad difficulty" };
  // Full attack_type enum (the deterministic composer uses only the first three, but existing
  // library templates legitimately use pretexting/vishing/smishing too).
  if (!["link_click", "credential_harvest", "attachment", "vishing", "smishing", "pretexting"].includes(t.attackType)) return { reason: "bad attackType" };
  if (typeof t.subject !== "string" || t.subject.length < 6) return { reason: "subject too short" };
  if (typeof t.htmlBody !== "string" || t.htmlBody.length < 80) return { reason: "body too short" };
  if (!t.htmlBody.includes("{{TRACKING_LINK}}")) return { reason: "no tracking link" };
  if (!Array.isArray(t.tags) || t.tags.length === 0) return { reason: "no tags" };
  // THE guardrail: no real brand in any visible field or href.
  const hits = scanForRealBrands(scanableText(t as TrTemplate));
  if (hits.length) return { reason: "real brand reference", brands: hits };
  return null;
}

/** Normalized subject key for dedupe (diacritic-folded, lowercased, whitespace-collapsed). */
export function subjectKey(subject: string): string {
  return subject
    .replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i")
    .replace(/[Şş]/g, "s").replace(/[Ğğ]/g, "g").replace(/[Üü]/g, "u").replace(/[Öö]/g, "o").replace(/[Çç]/g, "c")
    .toLowerCase().replace(/\{\{firstname\}\}/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// ── Concept-A-ish email shell ────────────────────────────────────────────────
export function renderEmail(opts: {
  brand: string; color: string; heading: string; paragraphs: string[]; ctaLabel: string; infoRow?: string;
}): string {
  const { brand, color, heading, paragraphs, ctaLabel, infoRow } = opts;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const paras = paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151;">${p}</p>`).join("");
  const info = infoRow
    ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f6f7f9;border:1px solid #e5e7eb;border-radius:8px;margin:16px 0;"><tr><td style="padding:12px 16px;font-size:13px;color:#374151;">${infoRow}</td></tr></table>`
    : "";
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#eef1f4;padding:24px 0;"><tr><td align="center"><table role="presentation" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%;background:#ffffff;border-radius:10px;overflow:hidden;font-family:Segoe UI,Arial,sans-serif;"><tr><td style="background:${color};padding:18px 28px;"><span style="display:inline-block;font-size:19px;font-weight:800;letter-spacing:-.3px;color:#fff;">${esc(brand)}</span></td></tr><tr><td style="padding:28px 28px 8px;"><h1 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#111827;">${esc(heading)}</h1><p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151;">Merhaba {{FirstName}},</p>${paras}${info}<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="border-radius:8px;background:${color};"><a href="{{TRACKING_LINK}}" style="display:inline-block;padding:13px 30px;font-size:15px;font-weight:700;color:#fff;text-decoration:none;">${esc(ctaLabel)}</a></td></tr></table></td></tr><tr><td style="padding:16px 28px;border-top:1px solid #eef1f4;font-size:11px;color:#9ca3af;">Bu bir güvenlik farkındalığı simülasyonudur. ${esc(brand)} gerçek bir marka değildir.</td></tr></table></td></tr></table>`;
}
