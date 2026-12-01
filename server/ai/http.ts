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
import { recalculateRiskProfile, getRiskProfiles, enqueueTopRisk, type RiskEventType } from "./risk/riskEngine";
import { buildRiskEvidenceHtml } from "./risk/evidenceExport";
import { runOrchestratorTick, onRiskChange, getAdaptiveQueue } from "./orchestrator/orchestrator";
import { generateMicroTraining, acknowledgeMicroTraining } from "./micro-training/microTraining";
import { reportToSimulation, getReportedPhishTemplates } from "./report-to-sim/reportToSim";
import { generateVishingScript, synthesizeVishingAudio, getVishingSimulations } from "./vishing/vishing";
import { RealBrandViolation } from "./_core/guardrails";

function clientError(e: unknown): { status: number; error: string } {
  const err = e as { status?: number; statusCode?: number };
  const status = err.status ?? err.statusCode;
  const msg = e instanceof Error ? e.message : String(e);
  if (e instanceof RealBrandViolation) return { status: 422, error: msg };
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

// ─── Capability 3: Orchestrator ──────────────────────────────────────────────────
async function orchestratorQueue(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    await requireOrg(req, orgId);
    res.json({ ok: true, queue: await getAdaptiveQueue(orgId) });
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

export function mountAiApi(app: Express): void {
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
