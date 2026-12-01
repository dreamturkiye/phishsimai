import { updateCampaign } from "./db";
import { launchCampaign, LaunchError } from "./lib/campaignLaunch";
import { dueScheduledCampaignIds } from "./ai/campaign-builder/createFromBuilt";
import { aiAudit } from "./ai/_core/auditLog";

/**
 * Hourly scheduler. PS-AI-AUTOPILOT: this used to be a stub that logged and returned, so a
 * `scheduled` campaign never actually went out. It now launches every due scheduled campaign
 * through the ONE gated launch core (allowlist gate → compliance floor → confirmed sends).
 * Idempotent: a campaign is flipped to `active` by the core on success; a refused launch is parked
 * as `paused` with the reason in notes, so it is not retried blindly every hour.
 */
export async function scheduledCampaignHandler(req: any, res: any) {
  try {
    // SECURITY: CRON_SECRET mandatory — fail closed
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
      console.error("[Cron] FATAL: CRON_SECRET not set. Rejecting request.");
      return res.status(500).json({ error: "Server misconfiguration: CRON_SECRET not set" });
    }
    if (req.headers.authorization !== `Bearer ${cronSecret}`) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    console.log(`[Scheduled Campaign] Cron triggered at ${new Date().toISOString()}`);
    const due = await dueScheduledCampaignIds();
    const launched: number[] = [];
    const parked: Array<{ id: number; error: string }> = [];
    for (const c of due) {
      try {
        const r = await launchCampaign({ orgId: c.orgId, campaignId: c.id, actor: "scheduler" });
        launched.push(c.id);
        await aiAudit({ orgId: c.orgId, actor: "system", capability: "builder", action: "scheduled_campaign_launched", subjectType: "campaign", subjectId: c.id,
          reason: { en: `Scheduled campaign launched on time: ${r.sent} sent${r.rejected ? `, ${r.rejected} blocked by the consent gate` : ""}.`, tr: `Zamanlanmış kampanya zamanında başlatıldı: ${r.sent} gönderildi${r.rejected ? `, ${r.rejected} onay kapısı tarafından engellendi` : ""}.` },
          payload: { sent: r.sent, rejected: r.rejected, failed: r.failed } });
      } catch (e) {
        const msg = e instanceof LaunchError ? e.message : (e instanceof Error ? e.message : String(e));
        parked.push({ id: c.id, error: msg });
        await updateCampaign(c.id, c.orgId, { status: "paused", notes: `[scheduler] launch refused ${new Date().toISOString()}: ${msg}`.slice(0, 2000) });
        await aiAudit({ orgId: c.orgId, actor: "system", capability: "builder", action: "scheduled_campaign_parked", subjectType: "campaign", subjectId: c.id,
          reason: { en: `Scheduled campaign could not launch and was paused: ${msg}`, tr: `Zamanlanmış kampanya başlatılamadı ve duraklatıldı: ${msg}` } });
      }
    }
    return res.json({ success: true, triggeredAt: new Date().toISOString(), due: due.length, launched, parked });
  } catch (err: any) {
    console.error("[Scheduled Campaign] Error:", err);
    return res.status(500).json({ error: err?.message ?? "Internal error" });
  }
}
