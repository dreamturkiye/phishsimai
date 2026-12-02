// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-PWPOLICY-01 — configurable per-org password policy, PURE and DB-free.
//
//  The IDENTICAL check runs wherever a password is set or changed (register uses the baseline
//  default because no org exists yet; password change within an org uses that org's policy). Pure
//  so it is trivially testable and cannot drift between callers. Expiry is a read-side concept
//  (passwordExpired) evaluated against the last password-change timestamp — enforcement (forcing a
//  change) is the caller's job; this module only decides whether it is due.
// ─────────────────────────────────────────────────────────────────────────────

export interface PasswordPolicy {
  minLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSymbol: boolean;
  /** 0 = never expires. Otherwise, days after which a password must be changed. */
  expiryDays: number;
}

/** The product baseline — matches the historical register minimum (8 chars) so nothing regresses. */
export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  requireUppercase: false,
  requireLowercase: false,
  requireNumber: false,
  requireSymbol: false,
  expiryDays: 0,
};

export type PasswordRejectReason =
  | "too_short"
  | "need_uppercase"
  | "need_lowercase"
  | "need_number"
  | "need_symbol";

export type PasswordVerdict = { ok: true } | { ok: false; reasons: PasswordRejectReason[] };

/** Validate a candidate password against a policy. Returns every unmet rule, not just the first. */
export function validatePassword(password: string, policy: PasswordPolicy): PasswordVerdict {
  const reasons: PasswordRejectReason[] = [];
  const pw = typeof password === "string" ? password : "";
  if (pw.length < policy.minLength) reasons.push("too_short");
  if (policy.requireUppercase && !/[A-ZÇĞİÖŞÜ]/u.test(pw)) reasons.push("need_uppercase");
  if (policy.requireLowercase && !/[a-zçğıöşü]/u.test(pw)) reasons.push("need_lowercase");
  if (policy.requireNumber && !/\d/u.test(pw)) reasons.push("need_number");
  if (policy.requireSymbol && !/[^A-Za-z0-9ÇĞİÖŞÜçğıöşü]/u.test(pw)) reasons.push("need_symbol");
  return reasons.length ? { ok: false, reasons } : { ok: true };
}

/** Whether a password set at `changedAt` is now expired under the policy. 0 expiryDays = never. */
export function passwordExpired(changedAt: Date | null | undefined, policy: PasswordPolicy, now: Date = new Date()): boolean {
  if (!policy.expiryDays || policy.expiryDays <= 0) return false;
  if (!changedAt) return false; // unknown change time never forces a lockout on its own
  const ageMs = now.getTime() - new Date(changedAt).getTime();
  return ageMs > policy.expiryDays * 24 * 60 * 60 * 1000;
}

const EN: Record<PasswordRejectReason, string> = {
  too_short: "be at least {n} characters",
  need_uppercase: "contain an uppercase letter",
  need_lowercase: "contain a lowercase letter",
  need_number: "contain a number",
  need_symbol: "contain a symbol",
};
const TR: Record<PasswordRejectReason, string> = {
  too_short: "en az {n} karakter olmalı",
  need_uppercase: "bir büyük harf içermeli",
  need_lowercase: "bir küçük harf içermeli",
  need_number: "bir rakam içermeli",
  need_symbol: "bir simge içermeli",
};

/** A single, human, bilingual sentence describing why a password was rejected. */
export function describeReasons(reasons: PasswordRejectReason[], policy: PasswordPolicy, lang: "en" | "tr"): string {
  const dict = lang === "tr" ? TR : EN;
  const parts = reasons.map((r) => dict[r].replace("{n}", String(policy.minLength)));
  if (lang === "tr") return `Parola şunları sağlamalı: ${parts.join(", ")}.`;
  return `Password must ${parts.join(", ")}.`;
}
