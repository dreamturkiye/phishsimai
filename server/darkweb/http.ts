// PS-DARKWEB-01 — HTTP endpoints for the Dark Web Exposure panel.
//
// Auth mirrors server/ai/http.ts: session via sdk.authenticateRequest, org access via
// getOrgMember (org-scoped; never cross-org). FREE TO ALL TIERS — there is NO entitlement
// gate here (founder-confirmed). The only switch is the org-wide feature flag, which, when
// off, hides the panel. Handlers degrade gracefully: the service tolerates a missing DB /
// provider, so a failure returns a NOT_CHECKED result rather than crashing the lambda.
import type { Request, Response, Express } from "express";
import { sdk } from "../_core/sdk";
import { getOrgMember } from "../db";
import { isDarkwebEnabled } from "./flag";
import { getExposure, refreshExposure } from "./service";
import { readTargetSnapshots } from "./db";

function fail(res: Response, e: unknown) {
  const err = e as { status?: number; statusCode?: number };
  const status = err.status ?? err.statusCode;
  const msg = e instanceof Error ? e.message : String(e);
  if (status === 400 || status === 404) return res.status(status).json({ error: msg });
  if (status === 401 || /invalid session|user not found|unauthorized/i.test(msg)) return res.status(401).json({ error: "Please sign in again." });
  if (status === 403 || /^forbidden$/i.test(msg)) return res.status(403).json({ error: "You do not have access to this workspace." });
  return res.status(500).json({ error: "Something went wrong. Try again." });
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

/** GET the cached org exposure + flag state (what the panel reads on load). */
async function exposureGet(req: Request, res: Response) {
  try {
    const orgId = Number(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    const enabled = isDarkwebEnabled();
    if (!enabled) return res.json({ ok: true, enabled: false, exposure: null, targets: [] });
    await requireOrg(req, orgId);
    const [exposure, targets] = await Promise.all([getExposure(orgId), readTargetSnapshots(orgId)]);
    res.json({
      ok: true,
      enabled: true,
      exposure,
      targets: targets.map((t) => ({ scope: t.scope, count: t.count, breaches: t.breaches, status: t.status })),
    });
  } catch (e) { fail(res, e); }
}

/** POST re-query the free source for this org (consent-gated inside the service). */
async function exposureRefresh(req: Request, res: Response) {
  try {
    const orgId = Number((req.body ?? {}).orgId);
    if (!orgId) return res.status(400).json({ error: "orgId required" });
    if (!isDarkwebEnabled()) return res.status(404).json({ error: "Dark Web Exposure is disabled." });
    await requireOrg(req, orgId);
    const result = await refreshExposure(orgId);
    res.json({ ok: true, enabled: true, exposure: result.org, scopeSize: result.scopeSize, passwordSignal: result.passwordSignal });
  } catch (e) { fail(res, e); }
}

export function mountDarkwebApi(app: Express): void {
  app.get("/api/darkweb/exposure", exposureGet);
  app.post("/api/darkweb/refresh", exposureRefresh);
}
