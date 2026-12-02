// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — the SMS send-boundary predicate. PURE and DB-free, exactly like
//  server/lib/complianceGuard.ts (checkSendAllowed) for email, so the identical check can run at
//  build time and at send time and cannot drift between doors.
//
//  An SMS send obeys the SAME enrolment gate as email: the recipient must be an ACTIVE org user
//  whose email domain is enrolled for the org (a smishing simulation targets only enrolled org
//  users — never an arbitrary number). On top of that, SMS adds:
//    • a valid MSISDN,
//    • the per-org SMS suppression / ret list (org_do_not_sms) — honoured here in the SHARED floor
//      so EVERY SMS path (smishing, survey, policy) refuses a suppressed number, no exception,
//    • Turkish commercial-SMS (İYS) consent: a 'ticari' message requires recorded consent;
//      'bilgilendirme' (transactional/internal) does not.
//
//  Fails closed: an empty enrolled-domain list rejects every recipient.
// ─────────────────────────────────────────────────────────────────────────────
import { domainEnrolled, emailDomain } from "../lib/complianceGuard";
import { normalizePhone } from "./phone";
import type { SmsMessageType } from "./types";

export type SmsRejectReason =
  | "domain_not_enrolled"
  | "target_inactive"
  | "invalid_phone"
  | "suppressed"
  | "consent_required";

export type SmsVerdict =
  | { allowed: true; phone: string }
  | { allowed: false; reason: SmsRejectReason; detail: string };

export interface SmsGateInput {
  orgId: number;
  /** The org user this SMS is for — the enrolment anchor (their email domain must be enrolled). */
  recipientEmail: string;
  /** The destination number (any accepted form; normalised internally). */
  phone: string | null | undefined;
  /** Enrolled/verified domains for the org (same list email uses). */
  verifiedDomains: string[];
  /** false => target_inactive. */
  targetActive?: boolean;
  /** Per-org suppressed numbers (normalised MSISDNs) — the ret / do-not-sms list. */
  suppressedPhones?: string[] | Set<string>;
  /** Message classification (İYS). Defaults to 'bilgilendirme'. */
  messageType?: SmsMessageType;
  /** Evidence of recorded commercial consent, required only when messageType === 'ticari'. */
  consentGranted?: boolean;
}

export function checkSmsSendAllowed(input: SmsGateInput): SmsVerdict {
  const { orgId } = input;

  if (input.targetActive === false) {
    return { allowed: false, reason: "target_inactive", detail: `org ${orgId}: ${input.recipientEmail}` };
  }

  // Enrolment gate — identical rule to email: the recipient must be an enrolled org user.
  const dom = emailDomain(input.recipientEmail);
  if (!dom) {
    return { allowed: false, reason: "domain_not_enrolled", detail: `org ${orgId}: recipient has no parseable email domain to anchor enrolment` };
  }
  if (!domainEnrolled(dom, input.verifiedDomains)) {
    return {
      allowed: false,
      reason: "domain_not_enrolled",
      detail: `org ${orgId}: ${dom} not in enrolled [${input.verifiedDomains.join(", ") || "(none)"}]`,
    };
  }

  const phone = normalizePhone(input.phone);
  if (!phone) {
    return { allowed: false, reason: "invalid_phone", detail: `org ${orgId}: unusable phone "${String(input.phone).slice(0, 40)}"` };
  }

  // Suppression (ret / do-not-sms) — can only BLOCK, never widen.
  if (input.suppressedPhones) {
    const set = input.suppressedPhones instanceof Set
      ? input.suppressedPhones
      : new Set(input.suppressedPhones.map((p) => String(normalizePhone(p) ?? p)));
    if (set.has(phone)) {
      return { allowed: false, reason: "suppressed", detail: `org ${orgId}: ${phone} is on the do-not-sms (ret) list` };
    }
  }

  // Turkish commercial-SMS rule: a ticari message needs recorded consent; bilgilendirme does not.
  if (input.messageType === "ticari" && !input.consentGranted) {
    return { allowed: false, reason: "consent_required", detail: `org ${orgId}: ${phone} has no recorded İYS consent for a commercial (ticari) message` };
  }

  return { allowed: true, phone };
}
