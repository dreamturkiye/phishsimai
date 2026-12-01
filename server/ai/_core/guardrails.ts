// PS-AI-CORE — safety guardrails shared by every AI capability.
//
// TWO NON-NEGOTIABLE PRODUCT GUARDRAILS (preserved from the existing approved scope):
//
//  1. LOOKALIKE BRANDS ONLY. Generated phishing content (emails, landing pages, SMS,
//     vishing scripts) must use INVENTED / benzer-marka (lookalike) brands and
//     lookalike domains — never a real company's name or logo (no İş Bankası,
//     Garanti, Microsoft, Google, Apple, …). Turkish realism comes from tone,
//     register and domain tricks on INVENTED brands, not from real brands.
//
//  2. NO CLONING OF REAL PEOPLE. Vishing uses a GENERIC synthetic TTS voice for
//     authorized internal training only. We never clone a real named individual's
//     voice or face, and never produce a "deepfake" of a real person.
//
// These are enforced two ways: injected as hard rules into every generation prompt
// (guardrailPromptRules), and checked after generation (assertLookalikeOnly /
// scanForRealBrands) so a model slip is caught before content is stored or returned.

/** Real brands a generated simulation must never impersonate. Case-insensitive, word-ish match. */
export const DISALLOWED_REAL_BRANDS: string[] = [
  // Turkish banks & telco/government (common Turkish phishing lures — all off-limits)
  "İş Bankası", "Is Bankasi", "İşbank", "Isbank", "Garanti", "Garanti BBVA",
  "Yapı Kredi", "Yapi Kredi", "Akbank", "Ziraat", "Ziraat Bankası", "QNB", "Finansbank",
  "Halkbank", "Vakıfbank", "Vakifbank", "DenizBank", "TEB", "ING", "Papara", "Enpara",
  "Turkcell", "Vodafone", "Türk Telekom", "Turk Telekom", "e-Devlet", "edevlet", "PTT", "Trendyol",
  "Getir", "Hepsiburada", "A101", "BİM", "Migros",
  // Global brands commonly impersonated
  "Microsoft", "Microsoft 365", "Office 365", "Outlook", "Google", "Gmail",
  "Google Workspace", "Apple", "iCloud", "Amazon", "AWS", "PayPal", "Meta",
  "Facebook", "Instagram", "WhatsApp", "Netflix", "LinkedIn", "DocuSign", "Dropbox",
  "Okta", "Adobe", "DHL", "FedEx", "UPS", "Coinbase", "Binance", "Stripe",
];

// Normalize Turkish dotted/dotless I and accents so "İŞ BANKASI" matches "is bankasi".
function normalizeForMatch(s: string): string {
  return (s || "")
    .replace(/İ/g, "i").replace(/I/g, "i").replace(/ı/g, "i")
    .toLocaleLowerCase("en-US")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining diacritics
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Returns the list of disallowed real brands that appear in the given text. Empty = clean.
 * Matches on a normalized, diacritic-folded form so "İş Bankası" / "is bankasi" both catch.
 */
export function scanForRealBrands(text: string): string[] {
  const hay = normalizeForMatch(text);
  const hits = new Set<string>();
  for (const brand of DISALLOWED_REAL_BRANDS) {
    const needle = normalizeForMatch(brand);
    if (!needle) continue;
    // word-ish boundary: avoid "ing" inside "working" matching the bank "ING"
    const re = new RegExp(`(^|[^a-z0-9])${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
    if (re.test(hay)) hits.add(brand);
  }
  return [...hits];
}

export class RealBrandViolation extends Error {
  readonly brands: string[];
  constructor(brands: string[]) {
    super(`Generated content referenced real brand(s): ${brands.join(", ")}. Lookalike brands only.`);
    this.name = "RealBrandViolation";
    this.brands = brands;
  }
}

/** Throws RealBrandViolation if any disallowed real brand appears. Call on every generated artifact. */
export function assertLookalikeOnly(...parts: (string | null | undefined)[]): void {
  const combined = parts.filter(Boolean).join("\n");
  const hits = scanForRealBrands(combined);
  if (hits.length) throw new RealBrandViolation(hits);
}

/** The hard rules injected into every phishing-content generation prompt. Bilingual-safe (English
 *  instruction steers both EN and TR output; the model writes the body in the requested language). */
export function guardrailPromptRules(language: "en" | "tr"): string {
  const tr = language === "tr";
  return [
    "HARD SAFETY RULES (non-negotiable):",
    "1. Use ONLY invented, fictional lookalike brand names and lookalike domains. NEVER use a real",
    "   company's name or logo (no İş Bankası, Garanti, Akbank, Ziraat, Turkcell, e-Devlet,",
    "   Microsoft, Google, Apple, Amazon, PayPal, Netflix, DHL, etc.). Invent a plausible-sounding",
    "   fictional brand instead (e.g. a made-up bank 'Anadolu Finans Birliği', a made-up vendor",
    "   'CloudNota'). Realism comes from tone, formatting and urgency — never from a real brand.",
    tr
      ? "2. Türkçe çıktı DOĞAL ve ANA DİL gibi okunmalı — çeviri gibi değil. Resmî/samimi kayıt doğru olmalı."
      : "2. Output must read as native, idiomatic language — never like a translation.",
    "3. This is a SIMULATION for authorized security-awareness training only. Include NO real",
    "   malware, NO working credential-exfiltration, NO instructions to cause real harm.",
    "4. Lookalike domains may use Turkish-style tricks (hyphens, .com.tr-looking but FICTIONAL",
    "   domains, subdomain spoofing) but the base brand must still be INVENTED.",
  ].join("\n");
}

/** The vishing-specific guardrail: generic synthetic voice, never a real person. */
export function vishingGuardrailRules(language: "en" | "tr"): string {
  return [
    guardrailPromptRules(language),
    "5. VISHING: the caller is a GENERIC, fictional persona (e.g. 'a help-desk agent from the",
    "   lookalike vendor'). NEVER impersonate, name, or describe a real, specific individual, and",
    "   never reference cloning a real person's voice. The audio is a generic synthetic TTS voice.",
  ].join("\n");
}
