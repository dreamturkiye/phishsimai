// PS-AI-CORE — HTTP endpoints for the six AI capabilities.
//
// Auth model mirrors Mia (server/mia/http.ts): session via sdk.authenticateRequest,
// org access via getOrgMember. The orchestrator cron is guarded by CRON_SECRET /
// HQ_SECRET like the other crons. Every handler degrades gracefully: the underlying
// modules tolerate a missing DB/table (blocked-prod-apply safety), so a handler
// returns a clear 4xx/5xx rather than crashing the lambda.
import type { Request, Response, Express } from "express";
import { sdk } from "../_core/sdk";
import { getOrgMember, getOrgById, getOrgAnalytics, getTargets } from "../db";
import { coerceLanguage, type CoreAiContext } from "./_core/context";
import { buildCampaign } from "./campaign-builder/campaignBuilder";
import { recalculateRiskProfile, getRiskProfiles, enqueueTopRisk, recomputeOrgProfiles, selectTopRisk, type RiskEventType } from "./risk/riskEngine";
import { buildRiskEvidenceHtml } from "./risk/evidenceExport";
import { runOrchestratorTick, runOrchestratorForOrg, onRiskChange, getAdaptiveQueue, getAdaptiveHistory } from "./orchestrator/orchestrator";
import { generateMicroTraining, acknowledgeMicroTraining, getMicroTrainingMoments } from "./micro-training/microTraining";
import { reportToSimulation, getReportedPhishTemplates, convertReportedTemplate } from "./report-to-sim/reportToSim";
import { generateVishingScript, synthesizeVishingAudio, getVishingSimulations, decideVishing } from "./vishing/vishing";
import { RealBrandViolation } from "./_core/guardrails";
import { AiBudgetExceeded, getAiUsageToday } from "./_core/budget";
import { aiAudit, getAiAuditLog, countAutonomousActions, type AiCapability } from "./_core/auditLog";
import { getAutopilot, setAutopilot, hasEnrolledDomain, enrolledTargets, autonomousSendCounts, POSTURES, type Posture } from "./autopilot/autopilot";
import { createFromBuilt, CreateError } from "./campaign-builder/createFromBuilt";

function clientError(e: unknown): { status: number; error: string } {
  const err = e as { status?: number; statusCode?: number };
  const status = err.status ?? err.statusCode;
  const msg = e instanceof Error ? e.message : String(e);
  if (e instanceof RealBrandViolation) return { status: 422, error: msg };
  if (e instanceof AiBudgetExceeded) return { status: 429, error: msg };
  if (e instanceof CreateError) return { status: e.status, error: msg };
  if (status === 400 || status === 404 || status === 409 || status === 412) return { status, error: msg };
  if (status === 401 || /invalid session|user not found|unauthorized/i.test(msg)) {
    return { status: 401, error: "Please sign in again." };
  }
  if (status === 403 || /^forbidden$/i.test(msg)) {
    return { status: 403, error: "You do not have access to this workspace." };
  }
  if (/provider refusal|temporarily unavailable|^FORBIDDEN$/i.test(msg)) {
    return { status: 503, error: "AI is temporarily unavailable. Try again in a moment." };
  }
  return { status: 500, error: "Something went wrong. Try again." };
}

function fail(res: Response, e: unknown) {
  const body = clientError(e);
  res.status(body.status).json({ error: body.error });
}

async function requireOrg(req: Request, orgId: number) {
  const user = await sdk.authenticateRequest(req);
  const member = await getOrgMember(orgId, user.id);
  if (!member) {
    const err = new Error("Forbidden") as Error & { status: number };
    err.status = 403;
    throw err;
  }
  return user;
}

async function buildCtx(orgId: number, body: Record<string, unknown>): Promise<CoreAiContext> {
  const org = await getOrgById(orgId);
  return {
    orgId,
    language: coerceLanguage(body.language),
    orgName: org?.name ?? "the organization",
    userRole: typeof body.userRole === "string" ? body.userRole : undefined,
    department: typeof body.department === "string" ? body.department : undefined,
    culturalNotes: typeof body.culturalNotes === "string" ? body.culturalNotes : undefined,
    previousFailures: Array.isArray(body.previousFailures) ? (body.previousFailures as string[]) : undefined,
    threatIntelContext: typeof body.threatIntelContext === "string" ? body.threatIntelContext : undefined,
  };
}

function okCron(req: Request): boolean {
  const cron = (process.env.CRON_SECRET || "").trim();
  const hq = (process.env.HQ_SECRET || "").trim();
  const q = String((req.query?.secret as string) || "");
  const auth = String(req.headers["authorization"] || "");
  const hqh = String(req.headers["x-hq-secret"] || "");
  if (cron && (q === cron || auth === `Bearer ${cron}`)) return true;
  if (hq && (q === hq || hqh === hq)) return true;
  return false;
}

// ─── Capability 2: Natural-Language Campaign Builder ─────────────────────────────
async function campaignBuild(req: Request, res: Response) {
  try {
    const { orgId, sentence } = req.body ?? {};
    if (!orgId || !sentence?.trim()) return res.status(400).json({ error: "orgId and sentence required" });
    await requireOrg(req, Number(orgId));
    const ctx = await buildCtx(Number(orgId), req.body);
    const built = await buildCampaign({
      sentence: String(sentence),
      context: ctx,
      includeSms: Boolean(req.body.includeSms),
      includeVishing: Boolean(req.body.includeVishing),
    });
    res.json({ ok: true, campaign: built });
  } catch (e) { fail(res, e); }
}

// ─── Capability 1: Human Risk Scoring ────────────────────────────────────────────
async function riskRecalculate(req: Request, res: Response) {
  try {
    const { orgId, targetId, eventType } = req.body ?? {};
    if (!orgId || !targetId) return res.status(400).json({ error: "orgId and targetId required" });
    await requireOrg(req, Number(orgId));
    const lang = coerceLanguage(req.body.language);
    const profile = await recalculateRiskProfile(
      Number(orgId), Number(targetId),
      (["open", "click", "submit", "report", "training"].includes(eventType) ? eventType : "open") as RiskEventType,
      lang,
    );
    // Event-driven orchestrator hook (fire-and-forget).
    onRiskChange(Number(orgId), Number(targetId), (eventType || "open") as RiskEventType, lang).catch(() => {});
    res.json({ ok: true, profile });
  } catch (e) { fail(res, e); }
}

async function riskProfiles(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, profiles: await getRiskProfiles(orgId) });
  } catch (e) { fail(res, e); }
}

/** "Recalculate": rebuild EVERY profile from raw events (no LLM; pure scoring). */
async function riskRecompute(req: Request, res: Response) {
  try {
    const { orgId } = req.body ?? {};
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    const user = await requireOrg(req, Number(orgId));
    const n = await recomputeOrgProfiles(Number(orgId), coerceLanguage(req.body.language));
    await aiAudit({ orgId: Number(orgId), actor: "admin", capability: "risk", action: "risk_recomputed",
      reason: { en: `An administrator recalculated all human-risk scores from the raw simulation history (${n} profile(s)).`, tr: `Bir yönetici tüm insan risk puanlarını ham simülasyon geçmişinden yeniden hesapladı (${n} profil).` },
      payload: { profiles: n, userId: user.id } });
    res.json({ ok: true, recomputed: n, profiles: await getRiskProfiles(Number(orgId)) });
  } catch (e) { fail(res, e); }
}

async function riskEnqueue(req: Request, res: Response) {
  try {
    const { orgId } = req.body ?? {};
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, Number(orgId));
    res.json({ ok: true, enqueued: await enqueueTopRisk(Number(orgId)) });
  } catch (e) { fail(res, e); }
}

async function riskEvidence(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    const language = coerceLanguage(req.query.language);
    const org = await getOrgById(orgId);
    const analytics = (await getOrgAnalytics(orgId)) ?? { total: 0, sent: 0, opened: 0, clicked: 0, submitted: 0, reported: 0 };
    const profiles = await getRiskProfiles(orgId);
    const targets = await getTargets(orgId);
    const targetNames: Record<number, string> = {};
    for (const t of targets) targetNames[t.id] = `${t.firstName} ${t.lastName}`.trim();
    const html = buildRiskEvidenceHtml({
      orgName: org?.name ?? "the organization",
      language,
      analytics,
      profiles,
      targetNames,
    });
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).send(html);
  } catch (e) { fail(res, e); }
}

// ─── Capability 4: Instant Micro-Training ────────────────────────────────────────
async function microTrainingGenerate(req: Request, res: Response) {
  try {
    const { orgId, targetId, trigger } = req.body ?? {};
    if (!orgId || !targetId) return res.status(400).json({ error: "orgId and targetId required" });
    await requireOrg(req, Number(orgId));
    const ctx = await buildCtx(Number(orgId), req.body);
    const moment = await generateMicroTraining({
      orgId: Number(orgId),
      targetId: Number(targetId),
      campaignResultId: req.body.campaignResultId != null ? Number(req.body.campaignResultId) : undefined,
      trigger: trigger === "credential_submit" ? "credential_submit" : "click",
      context: ctx,
      simulation: req.body.simulation,
      cuesMissed: Array.isArray(req.body.cuesMissed) ? req.body.cuesMissed : undefined,
    });
    if (!moment) return res.status(503).json({ error: "Could not generate training right now." });
    res.json({ ok: true, moment });
  } catch (e) { fail(res, e); }
}

async function microTrainingAck(req: Request, res: Response) {
  try {
    const { orgId, momentId } = req.body ?? {};
    if (!orgId || !momentId) return res.status(400).json({ error: "orgId and momentId required" });
    await requireOrg(req, Number(orgId));
    res.json({ ok: await acknowledgeMicroTraining(Number(orgId), Number(momentId)) });
  } catch (e) { fail(res, e); }
}

async function microTrainingList(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, items: await getMicroTrainingMoments(orgId) });
  } catch (e) { fail(res, e); }
}

// ─── Capability 5: Report-to-Simulation ──────────────────────────────────────────
async function reportToSim(req: Request, res: Response) {
  try {
    const { orgId, report } = req.body ?? {};
    if (!orgId || !report) return res.status(400).json({ error: "orgId and report required" });
    const user = await requireOrg(req, Number(orgId));
    const ctx = await buildCtx(Number(orgId), req.body);
    const result = await reportToSimulation({
      orgId: Number(orgId),
      context: ctx,
      report,
      phishReportId: req.body.phishReportId != null ? Number(req.body.phishReportId) : undefined,
      createdByUserId: user.id,
    });
    res.json({ ok: true, result });
  } catch (e) { fail(res, e); }
}

async function reportedTemplates(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, items: await getReportedPhishTemplates(orgId) });
  } catch (e) { fail(res, e); }
}

async function reportedConvert(req: Request, res: Response) {
  try {
    const { orgId, id } = req.body ?? {};
    if (!orgId || !id) return res.status(400).json({ error: "orgId and id required" });
    const user = await requireOrg(req, Number(orgId));
    const row = await convertReportedTemplate(Number(orgId), Number(id), user.id);
    if (!row) return res.status(404).json({ error: "Not found or no generated template" });
    res.json({ ok: true, item: row });
  } catch (e) { fail(res, e); }
}

// ─── Capability 3: Orchestrator ──────────────────────────────────────────────────
async function orchestratorQueue(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, queue: await getAdaptiveQueue(orgId) });
  } catch (e) { fail(res, e); }
}

async function orchestratorHistory(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, items: await getAdaptiveHistory(orgId) });
  } catch (e) { fail(res, e); }
}

/** "Run now" — the admin's manual tick for THEIR org (session-gated, org-scoped; never cross-org). */
async function orchestratorRun(req: Request, res: Response) {
  try {
    const { orgId } = req.body ?? {};
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, Number(orgId));
    const summary = await runOrchestratorForOrg(Number(orgId), "manual", coerceLanguage(req.body.language));
    res.json({ ok: true, summary });
  } catch (e) { fail(res, e); }
}

/** Daily cron — secret-gated, no user session. */
async function orchestratorTick(req: Request, res: Response) {
  if (!okCron(req)) return res.status(401).json({ error: "unauthorized" });
  const summary = await runOrchestratorTick();
  res.json(summary);
}

// ─── Capability 6: Vishing ───────────────────────────────────────────────────────
async function vishingScript(req: Request, res: Response) {
  try {
    const { orgId, scenario } = req.body ?? {};
    if (!orgId || !scenario?.trim()) return res.status(400).json({ error: "orgId and scenario required" });
    const user = await requireOrg(req, Number(orgId));
    const ctx = await buildCtx(Number(orgId), req.body);
    const sim = await generateVishingScript({
      orgId: Number(orgId),
      context: ctx,
      scenario: String(scenario),
      campaignId: req.body.campaignId != null ? Number(req.body.campaignId) : undefined,
      targetId: req.body.targetId != null ? Number(req.body.targetId) : undefined,
      createdByUserId: user.id,
    });
    if (!sim) return res.status(503).json({ error: "Could not generate vishing script right now." });
    res.json({ ok: true, vishing: sim });
  } catch (e) { fail(res, e); }
}

async function vishingSynthesize(req: Request, res: Response) {
  try {
    const { orgId, vishingId } = req.body ?? {};
    if (!orgId || !vishingId) return res.status(400).json({ error: "orgId and vishingId required" });
    await requireOrg(req, Number(orgId));
    const result = await synthesizeVishingAudio(Number(orgId), Number(vishingId));
    if (!result.ok || !result.audio) return res.status(502).json({ error: result.error ?? "synth failed" });
    res.set({
      "Content-Type": result.mime,
      "Content-Length": String(result.audio.length),
      "Cache-Control": "no-store",
      ...(result.audioUrl ? { "X-Audio-Url": result.audioUrl } : {}),
    }).send(result.audio);
  } catch (e) { fail(res, e); }
}

async function vishingList(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, items: await getVishingSimulations(orgId) });
  } catch (e) { fail(res, e); }
}

async function vishingDecide(req: Request, res: Response) {
  try {
    const { orgId, vishingId, decision } = req.body ?? {};
    if (!orgId || !vishingId || !["approve", "reject"].includes(decision)) return res.status(400).json({ error: "orgId, vishingId and decision required" });
    const user = await requireOrg(req, Number(orgId));
    const row = await decideVishing(Number(orgId), Number(vishingId), decision, user.id);
    if (!row) return res.status(404).json({ error: "Vishing simulation not found" });
    res.json({ ok: true, vishing: row });
  } catch (e) { fail(res, e); }
}

/** Enrolled, active employees — the ONLY people any AI action may touch. Used by the pickers. */
async function enrolledTargetsList(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    const { targets, verifiedDomains } = await enrolledTargets(orgId);
    res.json({ ok: true, verifiedDomains, targets: targets.map((t) => ({ id: t.id, firstName: t.firstName, lastName: t.lastName, email: t.email, departmentId: t.departmentId, title: t.title })) });
  } catch (e) { fail(res, e); }
}

// ─── Campaign Builder: one sentence → complete campaign ──────────────────────────
async function campaignCreate(req: Request, res: Response) {
  try {
    const b = req.body ?? {};
    if (!b.orgId) return res.status(400).json({ error: "orgId required" });
    const user = await requireOrg(req, Number(b.orgId));
    const result = await createFromBuilt({
      orgId: Number(b.orgId), userId: user.id, language: coerceLanguage(b.language),
      built: b.built && typeof b.built === "object" ? b.built : undefined,
      templateId: b.templateId != null ? Number(b.templateId) : undefined,
      name: typeof b.name === "string" ? b.name : undefined,
      targetMode: b.targetMode === "ids" ? "ids" : b.targetMode === "all_enrolled" ? "all_enrolled" : "top_risk",
      targetIds: Array.isArray(b.targetIds) ? b.targetIds.map(Number).filter(Number.isFinite) : undefined,
      scheduledAt: b.scheduledAt != null ? Number(b.scheduledAt) : null,
      launch: Boolean(b.launch),
    });
    res.json({ ok: true, result });
  } catch (e) { fail(res, e); }
}

// ─── AI Autopilot: the switch, the rails, the explainable log ───────────────────
async function autopilotGet(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    const [settings, enrollment, counts, usage] = await Promise.all([getAutopilot(orgId), hasEnrolledDomain(orgId), autonomousSendCounts(orgId), getAiUsageToday(orgId)]);
    res.json({ ok: true, settings, enrollment, counts, usage });
  } catch (e) { fail(res, e); }
}

async function autopilotSet(req: Request, res: Response) {
  try {
    const b = req.body ?? {};
    if (!b.orgId) return res.status(400).json({ error: "orgId required" });
    const user = await requireOrg(req, Number(b.orgId));
    const orgId = Number(b.orgId);
    if (b.enabled === true) {
      // Step 1 of the 2-step setup is a hard precondition: no enrolled domain → nothing to send to.
      const enrollment = await hasEnrolledDomain(orgId);
      if (!enrollment.ok) return res.status(412).json({ error: "Verify at least one sending domain (Settings → Verified Domains) before turning Autopilot on." });
    }
    const patch: Parameters<typeof setAutopilot>[1] = {};
    if (typeof b.enabled === "boolean") patch.enabled = b.enabled;
    if (typeof b.posture === "string" && POSTURES.includes(b.posture as Posture)) patch.posture = b.posture as Posture;
    if (b.language === "tr" || b.language === "en") patch.language = b.language;
    for (const k of ["autoLaunchBuilder", "microTrainingOnClick", "microTrainingOnSubmit", "reportToSimAuto", "vishingRequiresApproval"] as const) {
      if (typeof b[k] === "boolean") patch[k] = b[k];
    }
    const settings = await setAutopilot(orgId, patch, user.id);
    // Turning it ON starts the program immediately (baseline / plans) — no waiting for tomorrow's cron.
    if (patch.enabled === true) runOrchestratorForOrg(orgId, "event", settings.language === "tr" ? "tr" : "en").catch(() => {});
    res.json({ ok: true, settings });
  } catch (e) { fail(res, e); }
}

async function auditList(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    const capability = typeof req.query.capability === "string" ? (req.query.capability as AiCapability) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    res.json({ ok: true, items: await getAiAuditLog(orgId, { limit, capability }) });
  } catch (e) { fail(res, e); }
}

/** ONE call for the dashboard card + every AI screen header: did / doing / next. */
async function overview(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    const [settings, enrollment, profiles, queue, history, moments, reported, vishing, actions24h, recent, counts, usage] = await Promise.all([
      getAutopilot(orgId), hasEnrolledDomain(orgId), getRiskProfiles(orgId), getAdaptiveQueue(orgId), getAdaptiveHistory(orgId, 20),
      getMicroTrainingMoments(orgId, 500), getReportedPhishTemplates(orgId), getVishingSimulations(orgId), countAutonomousActions(orgId, 24),
      getAiAuditLog(orgId, { limit: 8 }), autonomousSendCounts(orgId), getAiUsageToday(orgId),
    ]);
    const avg = profiles.length ? Math.round(profiles.reduce((a, p) => a + p.riskScore, 0) / profiles.length) : null;
    const top = selectTopRisk(profiles, 0.2);
    const nextDaily = (() => { const d = new Date(); d.setUTCHours(10, 0, 0, 0); if (d.getTime() <= Date.now()) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString(); })();
    res.json({
      ok: true,
      settings, enrollment, counts, usage, actions24h, recent, nextDailyRunAt: nextDaily,
      risk: { profiles: profiles.length, avgScore: avg, topRisk: top.length, autoEnqueued: profiles.filter((p) => p.autoEnqueued).length },
      orchestrator: { open: queue.length, launched: history.filter((h) => h.status === "launched").length, awaitingApproval: history.filter((h) => h.status === "awaiting_approval").length },
      microTraining: { total: moments.length, acknowledged: moments.filter((m) => m.acknowledgedAt).length, last7d: moments.filter((m) => Date.now() - new Date(m.createdAt).getTime() < 7 * 86400_000).length },
      reportToSim: { total: reported.length, generated: reported.filter((r) => r.generatedTemplateId).length, converted: reported.filter((r) => r.status === "converted").length },
      vishing: { total: vishing.length, awaitingApproval: vishing.filter((v) => v.status === "awaiting_approval").length, approved: vishing.filter((v) => v.status === "approved").length },
    });
  } catch (e) { fail(res, e); }
}

export function mountAiApi(app: Express): void {
  // PS-AI-AUTOPILOT
  app.get("/api/ai/overview", overview);
  app.get("/api/ai/autopilot", autopilotGet);
  app.post("/api/ai/autopilot", autopilotSet);
  app.get("/api/ai/audit", auditList);
  app.get("/api/ai/targets/enrolled", enrolledTargetsList);
  app.post("/api/ai/campaign/create", campaignCreate);
  app.post("/api/ai/risk/recompute", riskRecompute);
  app.get("/api/ai/micro-training/list", microTrainingList);
  app.post("/api/ai/report-to-sim/convert", reportedConvert);
  app.get("/api/ai/orchestrator/history", orchestratorHistory);
  app.post("/api/ai/orchestrator/run", orchestratorRun);
  app.post("/api/ai/vishing/decide", vishingDecide);

  app.post("/api/ai/campaign/build", campaignBuild);

  app.post("/api/ai/risk/recalculate", riskRecalculate);
  app.get("/api/ai/risk/profiles", riskProfiles);
  app.post("/api/ai/risk/enqueue", riskEnqueue);
  app.get("/api/ai/risk/evidence", riskEvidence);

  app.post("/api/ai/micro-training/generate", microTrainingGenerate);
  app.post("/api/ai/micro-training/ack", microTrainingAck);

  app.post("/api/ai/report-to-sim", reportToSim);
  app.get("/api/ai/report-to-sim/templates", reportedTemplates);

  app.get("/api/ai/orchestrator/queue", orchestratorQueue);
  // Cron (GET) + manual (POST), both secret-gated.
  app.get("/api/ai/orchestrator/tick", orchestratorTick);
  app.post("/api/ai/orchestrator/tick", orchestratorTick);

  app.post("/api/ai/vishing/script", vishingScript);
  app.post("/api/ai/vishing/synthesize", vishingSynthesize);
  app.get("/api/ai/vishing/list", vishingList);
}
