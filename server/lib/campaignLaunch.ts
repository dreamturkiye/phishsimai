// PS-AI-AUTOPILOT — the ONE campaign launch core.
//
// Extracted verbatim from `campaigns.launch` in server/routers.ts so that the admin's Launch button
// and the AI Autopilot (adaptive orchestrator, scheduled-campaign cron, Campaign Builder one-click
// launch) all go through the SAME gates, in the SAME order:
//
//   1. allowlist gate (PS-DELIVER-ALLOWLIST-01) — BEFORE the first send, never after
//   2. compliance floor per recipient (enqueueCampaignSend → trg_assert_target_domain_enrolled)
//   3. provider send; `sent` counts CONFIRMED provider acceptances only (PS-SEND-01)
//
// Nothing here is new policy — a launch that was refused yesterday is refused today, whoever asks.
// Errors are thrown as LaunchError with a TRPC-style code so the router can map 1:1 and Autopilot
// can record the plain-language reason in its audit log.
import { getCampaignById, getTemplateById, getTargets, getOrgAllowlistState, updateCampaign } from "../db";
import { checkAllowlistGate } from "./allowlistGate";
import { audit } from "./campaignSend";

export type LaunchErrorCode = "NOT_FOUND" | "BAD_REQUEST" | "PRECONDITION_FAILED";

export class LaunchError extends Error {
  readonly code: LaunchErrorCode;
  constructor(code: LaunchErrorCode, message: string) {
    super(message);
    this.name = "LaunchError";
    this.code = code;
  }
}

export interface LaunchResult {
  success: true;
  sent: number;
  rejected: number;
  failed: number;
  rejectedDetail: string[];
  failedDetail: string[];
  message: string;
}

/**
 * Launch a campaign: gate → per-recipient compliance floor → send → status active.
 * `actor` is recorded in the allowlist audit so an autonomous launch is distinguishable from a click.
 */
export async function launchCampaign(opts: { orgId: number; campaignId: number; actor?: "admin" | "autopilot" | "scheduler" }): Promise<LaunchResult> {
  const { orgId, campaignId } = opts;
  const campaign = await getCampaignById(campaignId, orgId);
  if (!campaign) throw new LaunchError("NOT_FOUND", "Campaign not found");
  if (!campaign.templateId) throw new LaunchError("BAD_REQUEST", "No template assigned to campaign");

  // PS-DELIVER-ALLOWLIST-01 — ALLOWLIST GATE. Before a single email leaves: a check that runs
  // after the send loop is not a gate (mail already gone, only the status update refused).
  // Passing requires the admin to have CONFIRMED allowlisting or KNOWINGLY skipped it. We never
  // verify the tenant policy ourselves — no vendor API exposes it — so the audit records the
  // admin's claim as a claim, never as a verification.
  {
    const allowlistRow = await getOrgAllowlistState(orgId);
    const gate = checkAllowlistGate(allowlistRow);
    if (!gate.allowed) {
      throw new LaunchError("PRECONDITION_FAILED", `Allowlist step incomplete — ${gate.detail}`);
    }
    await audit("allowlist_gate", "campaign_launch_allowed", `campaign:${campaignId}`, {
      orgId, state: gate.state, note: gate.note, actor: opts.actor ?? "admin",
    });
  }
  const template = await getTemplateById(campaign.templateId, orgId);
  if (!template) throw new LaunchError("NOT_FOUND", "Template not found");
  const allTargets = await getTargets(orgId);
  const targets = allTargets.filter(t => (campaign.targetIds ?? []).includes(t.id));
  if (targets.length === 0) throw new LaunchError("BAD_REQUEST", "No targets assigned. Add employees before launching.");
  // COMPLIANCE FLOOR (mandatory; replaces the old opt-in allowlist). Every send is
  // routed through the single choke point enqueueCampaignSend, which runs the pure
  // compliance check, audits the verdict, and creates the campaign_results row ONLY
  // when the recipient's domain is enrolled for this org. Sends happen only on allow.
  const appBaseUrl = process.env.VITE_APP_URL ?? "https://phishsimai.com";
  const { sendCampaignEmail } = await import("../email/sender");
  const { enqueueCampaignSend, markCampaignResultSent } = await import("./campaignSend");
  const { nanoid } = await import("nanoid");
  // PS-SEND-01: `sent` counts CONFIRMED provider acceptances only. Blocked (the compliance floor
  // said no) and failed (the provider said no) are tracked separately — they need different fixes
  // from the customer, so they must not be merged.
  let sent = 0;
  const rejected: string[] = [];
  const failed: string[] = [];
  for (const target of targets) {
    const trackingToken = nanoid(32);
    const verdict = await enqueueCampaignSend(campaign.id, target, trackingToken);
    if (!verdict.allowed) {
      rejected.push(`${target.email} (${verdict.reason})`);
      continue;
    }
    // PS-SIM-ISOLATION-01: sims must NOT default to the apex identity. The default sim sender is
    // env-driven (CAMPAIGN_DEFAULT_SENDER) so ops can point it at a dedicated, verified,
    // reputation-isolated sim subdomain WITHOUT a code deploy. A per-campaign senderEmail overrides.
    const defaultSender = process.env.CAMPAIGN_DEFAULT_SENDER ?? "security@phishsimai.com";
    const result = await sendCampaignEmail({ to: target.email, fromName: campaign.senderName ?? "IT Security Team", fromEmail: campaign.senderEmail ?? defaultSender, subject: template.subject, htmlBody: template.htmlBody, trackingToken, appBaseUrl, firstName: target.firstName });
    if (!result.ok) {
      failed.push(`${target.email} (${result.error})`);
      continue; // row stays with emailSentAt NULL — it was authorised, not delivered
    }
    if (verdict.resultId !== undefined) await markCampaignResultSent(verdict.resultId, result.id);
    sent++;
  }
  if (sent === 0) {
    // Say WHICH wall they hit. "Blocked by compliance" and "the mail provider errored"
    // are entirely different problems and the old message asserted the former for both.
    const parts: string[] = [];
    if (rejected.length) parts.push(`${rejected.length} blocked by the compliance floor (recipient domain must be a verified enrolled domain): ${rejected.slice(0, 5).join("; ")}`);
    if (failed.length) parts.push(`${failed.length} failed to send: ${failed.slice(0, 5).join("; ")}`);
    throw new LaunchError("BAD_REQUEST", `Cannot launch — nothing was sent. ${parts.join(". ") || "No eligible targets."}`);
  }
  // Only reached when at least one email was genuinely accepted by the provider.
  await updateCampaign(campaignId, orgId, { status: "active" });
  const detail = [`${sent} sent`, rejected.length ? `${rejected.length} blocked by the compliance floor` : "", failed.length ? `${failed.length} failed to send` : ""].filter(Boolean).join(", ");
  return { success: true, sent, rejected: rejected.length, failed: failed.length, rejectedDetail: rejected.slice(0, 10), failedDetail: failed.slice(0, 10), message: `Campaign launched — ${detail}.` };
}
