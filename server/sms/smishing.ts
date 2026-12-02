// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — smishing (SMS phishing-simulation) send path.
//
//  A smishing campaign (campaigns.campaignType = 'sms') reuses the EXISTING campaign machinery so
//  it is never a second, weaker door:
//    • enqueueCampaignSend() runs the email compliance floor — domain enrolment + target-active +
//      do-not-email — and is the ONLY writer of campaign_results (the single-writer invariant). So a
//      smishing send targets ONLY an enrolled, active org user, exactly like an email simulation.
//    • the SMS then goes through sendOrgSms(), which adds the SMS floor (valid number, do-not-sms,
//      İYS) and routes to the org's chosen provider.
//    • markCampaignResultSent() stamps the row only on a CONFIRMED provider accept.
//
//  BRAND SAFETY: a simulated SMS may use INVENTED / lookalike brands only. assertLookalikeOnly()
//  (the same scanForRealBrands detector used for generated email content) runs on the rendered
//  message BEFORE anything is enqueued or sent; a real brand throws and the whole send is refused.
// ─────────────────────────────────────────────────────────────────────────────
import { nanoid } from "nanoid";
import { getTargets } from "../db";
import { enqueueCampaignSend, markCampaignResultSent } from "../lib/campaignSend";
import { assertLookalikeOnly } from "../ai/_core/guardrails";
import { sendOrgSms } from "./dispatch";

export interface SmishingSendResult {
  sent: number;
  rejected: number;
  rejectedDetail: string[];
  message: string;
}

/** Render the tracked click link for a smishing SMS (same /c/<token> route email simulations use). */
function trackingLink(token: string): string {
  const base = (process.env.VITE_APP_URL ?? "https://phishsimai.com").replace(/\/+$/, "");
  return `${base}/c/${token}`;
}

/**
 * Send an SMS phishing simulation to the given org targets.
 * `template` may contain {{TRACKING_LINK}} (or {{LINK}}); it is replaced per-recipient with a
 * tracked link. The brand check runs on the template itself (links are our own domain, never a
 * brand). Each recipient is gated through enqueueCampaignSend (enrolment) + sendOrgSms (SMS floor).
 */
export async function sendSmishingCampaign(opts: {
  orgId: number;
  campaignId: number;
  targetIds: number[];
  template: string;
}): Promise<SmishingSendResult> {
  // Brand safety FIRST — refuse the whole campaign if the simulated content names a real brand.
  assertLookalikeOnly(opts.template);

  const all = await getTargets(opts.orgId);
  const targets = all.filter((t) => opts.targetIds.includes(t.id));
  if (targets.length === 0) throw new Error("No recipients selected.");

  let sent = 0;
  const rejected: string[] = [];

  for (const target of targets) {
    if (!target.phone) {
      rejected.push(`${target.email} (no_phone)`);
      continue;
    }
    const token = nanoid(32);

    // Enrolment gate + the single campaign_results writer.
    const enqueue = await enqueueCampaignSend(opts.campaignId, {
      id: target.id, orgId: target.orgId, email: target.email, isActive: target.isActive,
    }, token);
    if (!enqueue.allowed) {
      rejected.push(`${target.email} (${enqueue.reason})`);
      continue;
    }

    const message = opts.template.replace(/\{\{\s*(TRACKING_LINK|LINK)\s*\}\}/g, trackingLink(token));
    const res = await sendOrgSms({
      orgId: opts.orgId,
      recipientEmail: target.email,
      phone: target.phone,
      message,
      targetActive: target.isActive,
      context: `smishing:campaign:${opts.campaignId} target:${target.id}`,
      opts: { messageType: "bilgilendirme", correlationId: token },
    });

    if (res.ok) {
      sent++;
      if (enqueue.resultId) await markCampaignResultSent(enqueue.resultId, res.messageId);
    } else {
      rejected.push(`${target.email} (${res.errorKind ?? "send_failed"})`);
    }
  }

  return {
    sent,
    rejected: rejected.length,
    rejectedDetail: rejected.slice(0, 10),
    message: `${sent} SMS sent${rejected.length ? `, ${rejected.length} blocked/failed` : ""}.`,
  };
}
