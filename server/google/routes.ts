// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — Express routes: the OAuth redirect callback and the scheduled resync.
//
//  These are NOT tRPC: the callback is a browser redirect from Google carrying ?code&state, and the
//  resync is a Vercel cron GET. The connect URL itself and connect/disconnect/sync-now actions are
//  tRPC (server/routers.ts `google`). Nothing here hardcodes a secret; the callback stores the
//  refresh token only as ciphertext and logs no secret.
// ─────────────────────────────────────────────────────────────────────────────
import type { Express } from "express";
import { sdk } from "../_core/sdk";
import { getOrgMember } from "../db";
import { getGoogleConfig, googleConfigured } from "./config";
import { googleTokenKeyConfigured, encryptToken } from "./crypto";
import { verifyState } from "./state";
import { exchangeCodeForTokens } from "./directory";
import { upsertGoogleConnection, listConnectedOrgIds } from "./store";
import { syncOrgDirectory } from "./sync";
import { requireTrustedCron } from "../os/cronAuth";

const CALLBACK_PATH = "/api/integrations/google/callback";
const SYNC_ALL_PATH = "/api/integrations/google/sync-all";

function redirectTargets(res: any, params: Record<string, string>) {
  const q = new URLSearchParams(params).toString();
  res.redirect(`/targets?${q}`);
}

export function registerGoogleRoutes(app: Express): void {
  // ── OAuth redirect callback ────────────────────────────────────────────────
  app.get(CALLBACK_PATH, async (req: any, res: any) => {
    try {
      const err = typeof req.query?.error === "string" ? req.query.error : null;
      if (err) {
        // Admin declined consent, or Google refused — honest, non-secret reason only.
        return redirectTargets(res, { google: "error", reason: err.slice(0, 64) });
      }
      const code = typeof req.query?.code === "string" ? req.query.code : null;
      const stateRaw = typeof req.query?.state === "string" ? req.query.state : null;
      const state = await verifyState(stateRaw);
      if (!code || !state) return redirectTargets(res, { google: "error", reason: "bad_state" });

      if (!googleConfigured() || !googleTokenKeyConfigured()) {
        return redirectTargets(res, { google: "error", reason: "not_configured" });
      }

      // The person finishing the flow must be the signed-in user who started it, and still an admin.
      let user: any = null;
      try { user = await sdk.authenticateRequest(req); } catch { user = null; }
      if (!user) return res.redirect(`/login?next=${encodeURIComponent("/targets")}`);
      if (user.id !== state.uid) return redirectTargets(res, { google: "error", reason: "user_mismatch" });
      const member = await getOrgMember(state.orgId, user.id);
      if (!member || member.role !== "admin") return redirectTargets(res, { google: "error", reason: "not_admin" });

      const cfg = getGoogleConfig()!;
      const token = await exchangeCodeForTokens(cfg, code);
      if (!token.refreshToken) {
        // No refresh token means no unattended resync is possible — tell the admin honestly. (Google
        // only re-issues one with prompt=consent, which buildAuthorizeUrl always sends.)
        return redirectTargets(res, { google: "error", reason: "no_refresh_token" });
      }
      await upsertGoogleConnection({
        orgId: state.orgId,
        hostedDomain: token.hostedDomain,
        adminEmail: token.adminEmail,
        connectedByUserId: user.id,
        refreshTokenEnc: encryptToken(token.refreshToken),
        scopes: token.scope || cfg.scopes.join(" "),
      });
      // Initial import, inline, so the roster is populated by the time the admin lands back.
      const out = await syncOrgDirectory(state.orgId, "initial");
      return redirectTargets(res, {
        google: out.ok ? "connected" : "error",
        ...(out.ok ? {} : { reason: out.notAdmin ? "not_workspace_admin" : "sync_failed" }),
      });
    } catch (e: any) {
      console.error("[google] callback failed:", e?.message || e);
      return redirectTargets(res, { google: "error", reason: "exception" });
    }
  });

  // ── Scheduled daily resync (Vercel cron) ───────────────────────────────────
  app.get(SYNC_ALL_PATH, async (req: any, res: any) => {
    if (!requireTrustedCron(req, res)) return;
    if (!googleConfigured() || !googleTokenKeyConfigured()) {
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
