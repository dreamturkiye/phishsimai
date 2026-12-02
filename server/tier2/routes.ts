// PS-TIER2 — public recipient routes (USB-open beacon, survey page+submit, policy notice+ack) and
// the DB-driven policy-repeat cron handler. Mounted by productApiMount.ts. Every handler is
// best-effort: a tracking/record failure never breaks the recipient's page.
import type { Express, Request, Response } from "express";
import { markUsbOpened } from "./usbDrop";
import { getSurveyByToken, recordSurveyResponse } from "./surveys";
import { renderSurveyPage, renderPolicyPage, simpleResultPage } from "./publicPages";
import { getPolicyByToken, recordAck, dueRepeatPolicies, runPolicyRepeat } from "./policyAck";
import { trackEvent } from "../db";
import { captureServerError } from "../os/sentryServer";

// Same alphabet/length as the tracking tokens (nanoid(32), URL-safe). Reject anything else.
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

export function registerTier2Routes(app: Express): void {
  // ── USB-drop file-open beacon. The bait HTML embeds <img src="/u/:token">. Opening the file
  //    fires this; we stamp the per-artifact open AND the normal click event (so the funnel counts
  //    the open exactly like a link click), then return a 1x1 gif. ──
  app.get("/u/:token", async (req, res) => {
    const token = req.params.token;
    if (TOKEN_RE.test(token)) {
      try { await markUsbOpened(token, (req.ip ?? "") || null, (req.headers["user-agent"] as string) ?? null); } catch (e) { captureServerError(e, { scope: "usb_open" }); }
      try { await trackEvent(token, "click", { ip: req.ip ?? "", ua: (req.headers["user-agent"] as string) ?? "" }); } catch (e) { captureServerError(e, { scope: "usb_open_track" }); }
    }
    res.set("Content-Type", "image/gif").set("Cache-Control", "no-store").send(GIF);
  });

  // ── Survey page + submit ──
  app.get("/survey/:token", async (req, res) => {
    if (!TOKEN_RE.test(req.params.token)) { res.status(404).send("Not found"); return; }
    try {
      const bundle = await getSurveyByToken(req.params.token);
      if (!bundle) { res.status(404).send(simpleResultPage("Not found", "This survey link is not valid.", "en")); return; }
      if (bundle.survey.status === "closed") { res.set("Content-Type", "text/html").send(simpleResultPage(bundle.survey.language === "tr" ? "Anket kapalı" : "Survey closed", bundle.survey.language === "tr" ? "Bu anket artık yanıt kabul etmiyor." : "This survey is no longer accepting responses.", bundle.survey.language as "en" | "tr")); return; }
      res.set("Content-Type", "text/html").send(renderSurveyPage(bundle.survey, req.params.token));
    } catch (e) { captureServerError(e, { scope: "survey_page" }); res.status(500).send("Error"); }
  });

  app.post("/api/survey/:token/submit", async (req, res) => {
    if (!TOKEN_RE.test(req.params.token)) { res.status(400).json({ ok: false }); return; }
    try {
      const answers = (req.body && typeof req.body === "object" && req.body.answers && typeof req.body.answers === "object") ? req.body.answers : {};
      const r = await recordSurveyResponse(req.params.token, answers as Record<string, string | string[] | number>);
      res.status(r.ok ? 200 : 400).json(r);
    } catch (e) { captureServerError(e, { scope: "survey_submit" }); res.status(500).json({ ok: false }); }
  });

  // ── Policy notice page + acknowledgment ──
  app.get("/ack/:token", async (req, res) => {
    if (!TOKEN_RE.test(req.params.token)) { res.status(404).send("Not found"); return; }
    try {
      const bundle = await getPolicyByToken(req.params.token);
      if (!bundle) { res.status(404).send(simpleResultPage("Not found", "This acknowledgment link is not valid.", "en")); return; }
      res.set("Content-Type", "text/html").send(renderPolicyPage(bundle.policy, req.params.token));
    } catch (e) { captureServerError(e, { scope: "policy_page" }); res.status(500).send("Error"); }
  });

  // POST-only (a GET would be prefetched by mail scanners and mark people acknowledged who never clicked).
  app.post("/api/policy/:token/ack", async (req, res) => {
    if (!TOKEN_RE.test(req.params.token)) { res.status(400).send("Bad request"); return; }
    let lang: "en" | "tr" = "en";
    try {
      const bundle = await getPolicyByToken(req.params.token);
      if (bundle) lang = bundle.policy.language as "en" | "tr";
      const r = await recordAck(req.params.token, (req.ip ?? "") || null, (req.headers["user-agent"] as string) ?? null);
      if ((req.headers.accept ?? "").includes("application/json")) { res.status(r.ok ? 200 : 400).json(r); return; }
      if (!r.ok) { res.status(400).set("Content-Type", "text/html").send(simpleResultPage(lang === "tr" ? "Kaydedilemedi" : "Could not record", lang === "tr" ? "Onayınız kaydedilemedi. Lütfen BT ekibinize bildirin." : "We could not record your acknowledgment. Please tell your IT team.", lang)); return; }
      res.set("Content-Type", "text/html").send(simpleResultPage(lang === "tr" ? "Teşekkürler" : "Thank you", lang === "tr" ? "Politikayı okuduğunuz ve onayladığınız kaydedildi." : "Your acknowledgment has been recorded.", lang));
    } catch (e) { captureServerError(e, { scope: "policy_ack" }); res.status(500).send("Error"); }
  });
}

/**
 * DB-driven repeat cron for policy acknowledgments (wired in vercel.json → /api/scheduled/policy-ack).
 * CRON_SECRET-gated, fail-closed, mirrors scheduledCampaignHandler. Finds policies whose nextRunAt
 * has passed and starts a fresh acknowledgment cycle for each (same recipients as the prior cycle).
 */
export async function policyAckRepeatHandler(req: Request, res: Response) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) return res.status(500).json({ error: "Server misconfiguration: CRON_SECRET not set" });
    if (req.headers.authorization !== `Bearer ${cronSecret}`) return res.status(401).json({ error: "Unauthorized" });
    const due = await dueRepeatPolicies();
    const ran: number[] = [];
    for (const p of due) {
      try { const r = await runPolicyRepeat(p.id, p.orgId); if (r) ran.push(p.id); } catch (e) { captureServerError(e, { scope: "policy_repeat" }); }
    }
    return res.json({ success: true, triggeredAt: new Date().toISOString(), due: due.length, ran });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message ?? "Internal error" });
  }
}
