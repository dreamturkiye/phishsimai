// ─────────────────────────────────────────────────────────────────────────────
//  PS-ENTRA-DIRSYNC-01 — Express routes: the OAuth redirect callback and the scheduled resync.
//
//  These are NOT tRPC: the callback is a browser redirect from Microsoft carrying ?code&state, and
//  the resync is a Vercel cron GET. The connect URL itself and connect/disconnect/sync-now actions
//  are tRPC (server/routers.ts `entra`). Nothing here hardcodes a secret; the callback stores the
//  refresh token only as ciphertext and logs no secret.
// ─────────────────────────────────────────────────────────────────────────────
import type { Express } from "express";
import { sdk } from "../_core/sdk";
import { getOrgMember } from "../db";
import { getEntraConfig, entraConfigured } from "./config";
import { entraTokenKeyConfigured, encryptToken } from "./crypto";
import { verifyState } from "./state";
import { exchangeCodeForTokens } from "./graph";
import { upsertEntraConnection, listConnectedOrgIds } from "./store";
import { syncOrgDirectory } from "./sync";
import { requireTrustedCron } from "../os/cronAuth";

const CALLBACK_PATH = "/api/integrations/microsoft/callback";
const SYNC_ALL_PATH = "/api/integrations/microsoft/sync-all";

function redirectTargets(res: any, params: Record<string, string>) {
  const q = new URLSearchParams(params).toString();
  res.redirect(`/targets?${q}`);
}

export function registerEntraRoutes(app: Express): void {
  // ── OAuth redirect callback ────────────────────────────────────────────────
  app.get(CALLBACK_PATH, async (req: any, res: any) => {
    try {
      const err = typeof req.query?.error === "string" ? req.query.error : null;
      if (err) {
        // Admin declined consent, or Microsoft refused — honest, non-secret reason only.
        return redirectTargets(res, { entra: "error", reason: err.slice(0, 64) });
      }
      const code = typeof req.query?.code === "string" ? req.query.code : null;
      const stateRaw = typeof req.query?.state === "string" ? req.query.state : null;
      const state = await verifyState(stateRaw);
      if (!code || !state) return redirectTargets(res, { entra: "error", reason: "bad_state" });

      if (!entraConfigured() || !entraTokenKeyConfigured()) {
        return redirectTargets(res, { entra: "error", reason: "not_configured" });
      }

      // The person finishing the flow must be the signed-in user who started it, and still an admin.
      let user: any = null;
      try { user = await sdk.authenticateRequest(req); } catch { user = null; }
      if (!user) return res.redirect(`/login?next=${encodeURIComponent("/targets")}`);
      if (user.id !== state.uid) return redirectTargets(res, { entra: "error", reason: "user_mismatch" });
      const member = await getOrgMember(state.orgId, user.id);
      if (!member || member.role !== "admin") return redirectTargets(res, { entra: "error", reason: "not_admin" });

      const cfg = getEntraConfig()!;
      const token = await exchangeCodeForTokens(cfg, code);
      if (!token.refreshToken) {
        // No refresh token means no unattended resync is possible — tell the admin honestly.
        return redirectTargets(res, { entra: "error", reason: "no_refresh_token" });
      }
      await upsertEntraConnection({
        orgId: state.orgId,
        tenantId: token.tenantId || "unknown",
        tenantDisplayName: token.tenantDisplayName,
        connectedByUserId: user.id,
        refreshTokenEnc: encryptToken(token.refreshToken),
        scopes: token.scope || cfg.scopes.join(" "),
      });
      // Initial import, inline, so the roster is populated by the time the admin lands back.
      const out = await syncOrgDirectory(state.orgId, "initial");
      return redirectTargets(res, {
        entra: out.ok ? "connected" : "error",
        ...(out.ok ? {} : { reason: "sync_failed" }),
      });
    } catch (e: any) {
      console.error("[entra] callback failed:", e?.message || e);
      return redirectTargets(res, { entra: "error", reason: "exception" });
    }
  });

  // ── Scheduled daily resync (Vercel cron) ───────────────────────────────────
  app.get(SYNC_ALL_PATH, async (req: any, res: any) => {
    if (!requireTrustedCron(req, res)) return;
    if (!entraConfigured() || !entraTokenKeyConfigured()) {
      return res.json({ ok: true, ranSync: false, reason: "not_configured", orgs: 0 });
    }
    const orgIds = await listConnectedOrgIds();
    let ok = 0, failed = 0, imported = 0, removed = 0;
    for (const orgId of orgIds) {
      const out = await syncOrgDirectory(orgId, "scheduled").catch((e: any) => ({ ok: false, ranSync: true, reason: String(e?.message || e) } as any));
      if (out.ok) { ok += 1; imported += out.imported ?? 0; removed += out.removed ?? 0; }
      else failed += 1;
    }
    return res.json({ ok: true, orgs: orgIds.length, synced: ok, failed, imported, removed });
  });
}
