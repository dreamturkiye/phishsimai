// ─────────────────────────────────────────────────────────────────────────────
//  PS-ENTRA-DIRSYNC-01 — the directory sync engine (IO orchestration around pure map.ts).
//
//  One run: refresh the access token (persist a rotated refresh token), read the whole directory,
//  map it under the compliance floor + plan cap (map.ts), upsert the importable targets, deactivate
//  leavers (planLeavers), and record the run. Idempotent — a second run creates no duplicate rows.
//  The simulation-authorization model is untouched: this only populates `targets`.
// ─────────────────────────────────────────────────────────────────────────────
import { getEntraConfig } from "./config";
import { entraTokenKeyConfigured, decryptToken, encryptToken } from "./crypto";
import { refreshAccessToken, fetchAllUsers } from "./graph";
import { mapGraphUsersToTargets, planLeavers, type GraphUser } from "./map";
import {
  getEntraConnection,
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
 * `fetchImpl` is injectable for tests; defaults to global fetch so prod makes real Graph calls.
 */
export async function syncOrgDirectory(
  orgId: number,
  trigger: SyncTrigger,
  fetchImpl: typeof fetch = fetch,
): Promise<SyncOutcome> {
  const startedAt = new Date();
  const cfg = getEntraConfig();
  if (!cfg || !entraTokenKeyConfigured()) {
    return { ok: true, ranSync: false, reason: "not_configured" };
  }
  const conn = await getEntraConnection(orgId);
  if (!conn || conn.status === "disconnected" || !conn.refreshTokenEnc) {
    return { ok: true, ranSync: false, reason: "not_connected" };
  }

  try {
    // 1) Refresh the access token; persist a rotated refresh token if Microsoft returned one.
    const refreshToken = decryptToken(conn.refreshTokenEnc);
    const token = await refreshAccessToken(cfg, refreshToken, fetchImpl);
    if (token.refreshToken && token.refreshToken !== refreshToken) {
      await updateRefreshToken(orgId, encryptToken(token.refreshToken));
    }

    // 2) Read the whole directory.
    const users: GraphUser[] = await fetchAllUsers(token.accessToken, fetchImpl);

    // 3) Map under the compliance floor + plan cap.
    const org = await getOrgById(orgId);
    const ent = entitlementsFor(org ?? ({ plan: "free", planExpiresAt: null } as any));
    let remainingCap: number | null = null;
    if (!ent.full) {
      const current = (await getTargets(orgId)).length;
      remainingCap = Math.max(0, ent.limits.targets - current);
    }
    const verifiedDomains = await getVerifiedDomains(orgId);
    const mapped = mapGraphUsersToTargets(users, { verifiedDomains, remainingCap });

    // 4) Upsert importable targets (dept match by name).
    const depts = await getDepartments(orgId);
    const deptIdByFoldedName = new Map(depts.map((d) => [foldName(d.name), d.id]));
    const { imported, reactivated } = await upsertDirectoryTargets(orgId, mapped.importable, deptIdByFoldedName, foldName);

    // 5) Leavers: Entra-owned active targets whose directory id is no longer enabled → deactivate.
    const enabledExternalIds = new Set(mapped.importable.map((m) => m.externalId));
    const existing = await getLeanTargets(orgId);
    const { deactivateIds } = planLeavers(existing, enabledExternalIds);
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
    const message = e instanceof Error ? e.message : String(e);
    await setConnectionError(orgId, message).catch(() => {});
    await recordSyncRun({
      orgId, trigger, status: "error",
      imported: 0, reactivated: 0, skipped: 0, removed: 0, scanned: 0,
      skippedDomains: [], error: message.slice(0, 500), startedAt,
    }).catch(() => {});
    return { ok: false, ranSync: true, reason: message };
  }
}
