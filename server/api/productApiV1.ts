// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-APITOKEN-01 — the customer READ API (v1).
//
//  A minimal, documented, READ-ONLY JSON API scoped to ONE organization by a bearer token
//  (Authorization: Bearer psk_...). The token is hashed at rest; it is resolved per request via
//  resolveApiToken. Scope is 'read' only — there are NO write endpoints here, so a leaked token can
//  read that org's simulation results and risk scores but can never change anything or reach another
//  org. Rate-limited per token (fixed window). Every response is org-scoped at the query level.
//
//  ENDPOINTS (documented in docs/PHISHSIM-API-TR.md):
//    GET /api/v1/ping                         — token check (returns orgId + scopes)
//    GET /api/v1/campaigns                    — campaigns for the org, with per-stage counts
//    GET /api/v1/campaigns/:id/results        — per-target outcome timestamps for one campaign
//    GET /api/v1/risk-scores                  — per-target human-risk score + A–F grade
// ─────────────────────────────────────────────────────────────────────────────
import type { Express, Request, Response } from "express";
import { resolveApiToken } from "../auth/securityDb";
import { getCampaigns, getCampaignResults, getGamificationScores, getTargets } from "../db";
import type { ApiToken } from "../../drizzle/schema";

// ── Rate limiter: fixed 60s window per token id. Conservative default; honest 429 with Retry-After.
const RATE_LIMIT = Number(process.env.PS_API_RATE_LIMIT || 120); // requests per window
const WINDOW_MS = 60_000;
const buckets = new Map<number, { count: number; resetAt: number }>();

function rateLimited(tokenId: number): { limited: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  let b = buckets.get(tokenId);
  if (!b || b.resetAt <= now) { b = { count: 0, resetAt: now + WINDOW_MS }; buckets.set(tokenId, b); }
  b.count++;
  const remaining = Math.max(0, RATE_LIMIT - b.count);
  if (b.count > RATE_LIMIT) return { limited: true, retryAfterSec: Math.ceil((b.resetAt - now) / 1000), remaining: 0 };
  return { limited: false, retryAfterSec: 0, remaining };
}

/** Resolve + authorize the bearer token. Returns the row, or writes the error response and null. */
async function authApi(req: Request, res: Response, needScope = "read"): Promise<ApiToken | null> {
  const header = String(req.headers["authorization"] || "");
  const m = header.match(/^Bearer\s+(.+)$/i);
  if (!m) { res.status(401).json({ error: "Missing bearer token. Send 'Authorization: Bearer psk_...'." }); return null; }
  const row = await resolveApiToken(m[1].trim());
  if (!row) { res.status(401).json({ error: "Invalid or revoked API token." }); return null; }
  if (!Array.isArray(row.scopes) || !row.scopes.includes(needScope)) { res.status(403).json({ error: `Token lacks the '${needScope}' scope.` }); return null; }
  const rl = rateLimited(row.id);
  res.set("X-RateLimit-Limit", String(RATE_LIMIT));
  res.set("X-RateLimit-Remaining", String(rl.remaining));
  if (rl.limited) { res.set("Retry-After", String(rl.retryAfterSec)).status(429).json({ error: "Rate limit exceeded. Slow down." }); return null; }
  return row;
}

/** Map a 0–100 risk score to an A–F grade (lower risk = better grade). Mirrors server/lib/grading. */
export function riskGrade(score: number): string {
  if (score <= 20) return "A";
  if (score <= 40) return "B";
  if (score <= 60) return "C";
  if (score <= 80) return "D";
  return "F";
}

export function registerProductApiV1(app: Express): void {
  app.get("/api/v1/ping", async (req, res) => {
    const token = await authApi(req, res);
    if (!token) return;
    res.json({ ok: true, orgId: token.orgId, scopes: token.scopes, name: token.name });
  });

  app.get("/api/v1/campaigns", async (req, res) => {
    const token = await authApi(req, res);
    if (!token) return;
    try {
      const campaigns = await getCampaigns(token.orgId);
      const out = await Promise.all(campaigns.map(async (c) => {
        const results = await getCampaignResults(c.id, token.orgId);
        const count = (pred: (r: (typeof results)[number]) => boolean) => results.filter(pred).length;
        return {
          id: c.id,
          name: c.name,
          status: c.status,
          campaignType: c.campaignType,
          createdAt: c.createdAt,
          completedAt: c.completedAt,
          recipients: results.length,
          sent: count((r) => !!r.emailSentAt),
          opened: count((r) => !!r.emailOpenedAt),
          clicked: count((r) => !!r.linkClickedAt),
          submitted: count((r) => !!r.credentialSubmittedAt),
          reported: count((r) => !!r.reportedAt),
        };
      }));
      res.json({ orgId: token.orgId, count: out.length, campaigns: out });
    } catch (e) { res.status(500).json({ error: "Could not read campaigns." }); }
  });

  app.get("/api/v1/campaigns/:id/results", async (req, res) => {
    const token = await authApi(req, res);
    if (!token) return;
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) { res.status(400).json({ error: "Invalid campaign id." }); return; }
    try {
      // getCampaignResults is org-scoped, so a token can only read its own org's campaigns.
      const results = await getCampaignResults(id, token.orgId);
      const targets = await getTargets(token.orgId);
      const emailById = new Map(targets.map((t) => [t.id, t.email]));
      res.json({
        orgId: token.orgId,
        campaignId: id,
        count: results.length,
        results: results.map((r) => ({
          targetId: r.targetId,
          email: emailById.get(r.targetId) ?? null,
          sentAt: r.emailSentAt,
          openedAt: r.emailOpenedAt,
          clickedAt: r.linkClickedAt,
          submittedAt: r.credentialSubmittedAt,
          reportedAt: r.reportedAt,
          trainingCompletedAt: r.trainingCompletedAt,
        })),
      });
    } catch (e) { res.status(500).json({ error: "Could not read results." }); }
  });

  app.get("/api/v1/risk-scores", async (req, res) => {
    const token = await authApi(req, res);
    if (!token) return;
    try {
      const scores = await getGamificationScores(token.orgId);
      const targets = await getTargets(token.orgId);
      const nameById = new Map(targets.map((t) => [t.id, `${t.firstName} ${t.lastName}`.trim()]));
      const emailById = new Map(targets.map((t) => [t.id, t.email]));
      res.json({
        orgId: token.orgId,
        count: scores.length,
        riskScores: scores.map((s) => ({
          targetId: s.targetId,
          name: nameById.get(s.targetId) ?? null,
          email: emailById.get(s.targetId) ?? null,
          riskScore: Math.round(s.riskScore),
          grade: riskGrade(s.riskScore),
          clickCount: s.clickCount,
          reportCount: s.reportCount,
          trainingCount: s.trainingCount,
        })),
      });
    } catch (e) { res.status(500).json({ error: "Could not read risk scores." }); }
  });
}

/** Test-only: reset rate-limit buckets + exercise the limiter. */
export function __resetApiRateLimitForTest(): void { buckets.clear(); }
export function __rateLimitForTest(tokenId: number) { return rateLimited(tokenId); }
