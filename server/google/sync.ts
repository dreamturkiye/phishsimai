// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — the directory sync engine (IO orchestration around pure map.ts).
//
//  One run: refresh the access token (persist a rotated refresh token if Google returns one), read
//  the whole directory, map it under the compliance floor + plan cap (map.ts), upsert the importable
//  targets, deactivate leavers (planLeavers), and record the run. Idempotent — a second run creates
//  no duplicate rows. The simulation-authorization model is untouched: this only populates `targets`.
// ─────────────────────────────────────────────────────────────────────────────
import { getGoogleConfig } from "./config";
import { googleTokenKeyConfigured, decryptToken, encryptToken } from "./crypto";
import { refreshAccessToken, fetchAllUsers, NotWorkspaceAdminError } from "./directory";
import { mapDirectoryUsersToTargets, planLeavers, type DirectoryUser } from "./map";
import {
  getGoogleConnection,
  updateRefreshToken,
  setConnectionError,
  finishConnectionSync,
  recordSyncRun,
  getLeanTargets,
  upsertDirectoryTargets,
  deactivateTargets,
} from "./store";
import { getOrgById, getDepartments, getVerifiedDomains, getTargets } from "../db";
import { entitlementsFor } from "../lib/entitlements";

export type SyncTrigger = "initial" | "manual" | "scheduled";

export interface SyncOutcome {
  ok: boolean;
  ranSync: boolean;          // false when there is nothing to do (no connection / not configured)
  reason?: string;           // why it didn't run, or the error message
  notAdmin?: boolean;        // true when the stored token lacks Workspace directory (admin) access
  imported?: number;
  reactivated?: number;
  skipped?: number;
  removed?: number;
  scanned?: number;
  skippedDomains?: string[];
}

/** NFD-fold a department name so "İK"/"ik"/"Ik" map to the same existing department. */
function foldName(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/\s+/g, " ").trim();
}

/**
 * Run one directory sync for an org. Safe to call when nothing is connected (returns ranSync:false).
 * Never throws — failures are recorded on the connection (status:error, lastError) and returned.
 *
 * `fetchImpl` is injectable for tests; defaults to global fetch so prod makes real Directory calls.
 */
export async function syncOrgDirectory(
  orgId: number,
  trigger: SyncTrigger,
  fetchImpl: typeof fetch = fetch,
): Promise<SyncOutcome> {
  const startedAt = new Date();
  const cfg = getGoogleConfig();
  if (!cfg || !googleTokenKeyConfigured()) {
    return { ok: true, ranSync: false, reason: "not_configured" };
  }
  const conn = await getGoogleConnection(orgId);
  if (!conn || conn.status === "disconnected" || !conn.refreshTokenEnc) {
    return { ok: true, ranSync: false, reason: "not_connected" };
  }

  try {
    // 1) Refresh the access token; persist a rotated refresh token if Google returned one.
    const refreshToken = decryptToken(conn.refreshTokenEnc);
    const token = await refreshAccessToken(cfg, refreshToken, fetchImpl);
    if (token.refreshToken && token.refreshToken !== refreshToken) {
      await updateRefreshToken(orgId, encryptToken(token.refreshToken));
    }

    // 2) Read the whole directory.
    const users: DirectoryUser[] = await fetchAllUsers(token.accessToken, fetchImpl);

    // 3) Map under the compliance floor + plan cap.
    const org = await getOrgById(orgId);
    const ent = entitlementsFor(org ?? ({ plan: "free", planExpiresAt: null } as any));
    let remainingCap: number | null = null;
    if (!ent.full) {
      const current = (await getTargets(orgId)).length;
      remainingCap = Math.max(0, ent.limits.targets - current);
    }
    const verifiedDomains = await getVerifiedDomains(orgId);
    const mapped = mapDirectoryUsersToTargets(users, { verifiedDomains, remainingCap });

    // 4) Upsert importable targets (dept match by name).
    const depts = await getDepartments(orgId);
    const deptIdByFoldedName = new Map(depts.map((d) => [foldName(d.name), d.id]));
    const { imported, reactivated } = await upsertDirectoryTargets(orgId, mapped.importable, deptIdByFoldedName, foldName);

    // 5) Leavers: Google-owned active targets whose directory id is no longer active → deactivate.
    const activeExternalIds = new Set(mapped.importable.map((m) => m.externalId));
    const existing = await getLeanTargets(orgId);
    const { deactivateIds } = planLeavers(existing, activeExternalIds);
    const removed = await deactivateTargets(orgId, deactivateIds);

    const skipped = mapped.skipped.length;
    await finishConnectionSync(orgId, { trigger, imported, skipped, removed });
    await recordSyncRun({
      orgId, trigger, status: "ok",
      imported, reactivated, skipped, removed,
      scanned: users.length,
      skippedDomains: mapped.skippedDomains,
      error: null, startedAt,
    });
    return { ok: true, ranSync: true, imported, reactivated, skipped, removed, scanned: users.length, skippedDomains: mapped.skippedDomains };
  } catch (e: any) {
    const notAdmin = e instanceof NotWorkspaceAdminError;
    const message = notAdmin
      ? "The connected Google account is not a Workspace administrator, so it cannot read the directory. Reconnect with an admin account."
      : (e instanceof Error ? e.message : String(e));
    await setConnectionError(orgId, message).catch(() => {});
    await recordSyncRun({
      orgId, trigger, status: "error",
      imported: 0, reactivated: 0, skipped: 0, removed: 0, scanned: 0,
      skippedDomains: [], error: message.slice(0, 500), startedAt,
    }).catch(() => {});
    return { ok: false, ranSync: true, reason: message, notAdmin };
  }
}
