// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — the SINGLE guarded choke point for sending an SMS.
//
//  Every SMS the platform sends — smishing simulation, survey invitation, policy notice, and the
//  settings test — flows through sendOrgSms(). It:
//    1. loads the ORG's chosen provider + its OWN (decrypted) credentials — no shared account,
//    2. runs the shared SMS compliance floor (enrolment + suppression + İYS consent),
//    3. routes to the selected adapter (Netgsm | İleti Merkezi),
//    4. audits EVERY verdict (allow + reject) to audit_log, and records the honest last-status,
//  and returns a normalised result. It NEVER logs or returns credentials.
// ─────────────────────────────────────────────────────────────────────────────
import { getVerifiedDomains } from "../db";
import { audit } from "../lib/campaignSend";
import { netgsmProvider } from "./netgsm";
import { iletiMerkeziProvider } from "./iletimerkezi";
import { getSmsConfig, configCredentials, recordSmsDelivery } from "./smsConfigDb";
import { getDoNotSmsSet } from "./doNotSmsDb";
import { checkSmsSendAllowed } from "./smsGuard";
import { ensureSmsTables } from "./ensure";
import type { SmsProvider, SmsProviderName, SmsSendOptions, SmsSendResult } from "./types";

function providerFor(name: SmsProviderName): SmsProvider {
  return name === "iletimerkezi" ? iletiMerkeziProvider : netgsmProvider;
}

export interface OrgSmsRequest {
  orgId: number;
  /** Enrolment anchor — the org user this SMS is for. */
  recipientEmail: string;
  /** Destination number (any accepted form). */
  phone: string | null | undefined;
  message: string;
  targetActive?: boolean;
  /** Correlation for audit (e.g. `smishing:campaign:12 target:34`). */
  context?: string;
  consentGranted?: boolean;
  opts?: SmsSendOptions;
}

export type OrgSmsOutcome = SmsSendResult & { gated?: true };

/**
 * Send one SMS for an org, through the full gate. Returns a normalised result; a blocked send has
 * ok:false with gated:true and an errorKind describing the gate reason.
 */
export async function sendOrgSms(req: OrgSmsRequest): Promise<OrgSmsOutcome> {
  await ensureSmsTables();

  const config = await getSmsConfig(req.orgId);
  if (!config || !config.enabled) {
    return { ok: false, gated: true, errorKind: "config", error: "SMS is not enabled for this organisation." };
  }
  const creds = configCredentials(config);
  if (!creds) {
    return { ok: false, gated: true, errorKind: "config", error: "No usable SMS credentials are configured (or the encryption key is missing)." };
  }

  const verifiedDomains = await getVerifiedDomains(req.orgId);
  const suppressedPhones = await getDoNotSmsSet(req.orgId);

  const verdict = checkSmsSendAllowed({
    orgId: req.orgId,
    recipientEmail: req.recipientEmail,
    phone: req.phone,
    verifiedDomains,
    targetActive: req.targetActive,
    suppressedPhones,
    messageType: req.opts?.messageType,
    consentGranted: req.consentGranted,
  });

  if (!verdict.allowed) {
    await audit("sms_guard", "sms_send_reject", req.context ?? `org:${req.orgId}`, {
      orgId: req.orgId, provider: config.provider, reason: verdict.reason, detail: verdict.detail,
    });
    return { ok: false, gated: true, errorKind: verdict.reason === "invalid_phone" ? "invalid_number" : "config", error: verdict.detail };
  }

  const provider = providerFor(config.provider as SmsProviderName);
  const result = await provider.send(verdict.phone, req.message, creds, req.opts);

  await audit("sms_guard", result.ok ? "sms_send_allow" : "sms_send_fail", req.context ?? `org:${req.orgId}`, {
    orgId: req.orgId, provider: config.provider, ok: result.ok,
    messageId: result.messageId, errorKind: result.errorKind, vendorCode: result.vendorCode,
    // The audit records WHO/WHAT/outcome only — never the message body or any credential.
  });
  await recordSmsDelivery(req.orgId, result.ok ? "sent" : (result.errorKind ?? "error"), result.ok ? null : (result.error ?? null));

  return result;
}

/** Send a synthetic test SMS to verify the org's provider + credentials end-to-end. The recipient
 *  is given by the admin and is gated exactly like any other send. */
export async function sendTestSms(orgId: number, recipientEmail: string, phone: string): Promise<OrgSmsOutcome> {
  return sendOrgSms({
    orgId,
    recipientEmail,
    phone,
    message: "PhishSim AI — test mesajı. SMS yapılandırmanız çalışıyor. (Test message: your SMS configuration works.)",
    targetActive: true,
    context: `sms_test:org:${orgId}`,
    opts: { messageType: "bilgilendirme" },
  });
}
