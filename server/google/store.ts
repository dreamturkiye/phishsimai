// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — directory-integration persistence.
//
//  All reads/writes for the per-org connection, the sync-run audit, and the directory-owned target
//  rows. Every function self-heals the tables first (ensureGoogleTables) and is wrapped so a missing
//  table or unreachable DB degrades gracefully — the feature reports not-ready, the app never
//  breaks. The refresh token is only ever written as ciphertext (callers encrypt before calling).
// ─────────────────────────────────────────────────────────────────────────────
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { ensureGoogleTables } from "./ensure";
import { googleConnections, googleSyncRuns, targets, type GoogleConnection } from "../../drizzle/schema";
import type { MappedTarget } from "./map";

export async function getGoogleConnection(orgId: number): Promise<GoogleConnection | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    await ensureGoogleTables();
    const [row] = await db.select().from(googleConnections).where(eq(googleConnections.orgId, orgId)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

export async function upsertGoogleConnection(input: {
  orgId: number;
  hostedDomain: string | null;
  adminEmail: string | null;
  connectedByUserId: number | null;
  refreshTokenEnc: string;
  scopes: string;
}): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureGoogleTables();
  await db
    .insert(googleConnections)
    .values({
      orgId: input.orgId,
      hostedDomain: input.hostedDomain,
      adminEmail: input.adminEmail,
      connectedByUserId: input.connectedByUserId,
      refreshTokenEnc: input.refreshTokenEnc,
      scopes: input.scopes,
      status: "connected",
      lastError: null,
    })
    .onConflictDoUpdate({
      target: googleConnections.orgId,
      set: {
        hostedDomain: input.hostedDomain,
        adminEmail: input.adminEmail,
        connectedByUserId: input.connectedByUserId,
        refreshTokenEnc: input.refreshTokenEnc,
        scopes: input.scopes,
        status: "connected",
        lastError: null,
        updatedAt: new Date(),
      },
    });
}

/** Persist a (possibly rotated) refresh token after a successful refresh. */
export async function updateRefreshToken(orgId: number, refreshTokenEnc: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(googleConnections).set({ refreshTokenEnc, updatedAt: new Date() }).where(eq(googleConnections.orgId, orgId));
}

export async function disconnectGoogle(orgId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await ensureGoogleTables();
  // Remove the connection (and with it the stored token). Targets already imported stay — the admin
  // keeps their roster; a future reconnect re-adopts rows by externalId.
  await db.delete(googleConnections).where(eq(googleConnections.orgId, orgId));
}

export async function setConnectionError(orgId: number, message: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(googleConnections)
    .set({ status: "error", lastError: message.slice(0, 500), updatedAt: new Date() })
    .where(eq(googleConnections.orgId, orgId));
}

export async function finishConnectionSync(orgId: number, input: {
  trigger: string;
  imported: number;
  skipped: number;
  removed: number;
}): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(googleConnections)
    .set({
      status: "connected",
      lastError: null,
      lastSyncAt: new Date(),
      lastSyncTrigger: input.trigger,
      lastImported: input.imported,
      lastSkipped: input.skipped,
      lastRemoved: input.removed,
      updatedAt: new Date(),
    })
    .where(eq(googleConnections.orgId, orgId));
}

export async function recordSyncRun(input: {
  orgId: number;
  trigger: string;
  status: "ok" | "error";
  imported: number;
  reactivated: number;
  skipped: number;
  removed: number;
  scanned: number;
  skippedDomains: string[];
  error: string | null;
  startedAt: Date;
}): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await ensureGoogleTables();
  await db.insert(googleSyncRuns).values({ ...input, finishedAt: new Date() });
}

export interface LeanTarget {
  id: number;
  email: string;
  source: string;
  externalId: string | null;
  isActive: boolean;
}

/** Every target row for an org, in the lean shape the leaver planner needs. */
export async function getLeanTargets(orgId: number): Promise<LeanTarget[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: targets.id,
      email: targets.email,
      source: targets.source,
      externalId: targets.externalId,
      isActive: targets.isActive,
    })
    .from(targets)
    .where(eq(targets.orgId, orgId));
  return rows as LeanTarget[];
}

export interface UpsertCounts {
  imported: number;
  reactivated: number;
}

/**
 * Idempotently write the mapped directory targets for an org. Matches existing rows by lowercase
 * e-mail: a match is updated in place (claimed as source='google', externalId set, name/title
 * refreshed, reactivated if it had been deactivated); a miss is inserted. Never double-creates.
 */
export async function upsertDirectoryTargets(
  orgId: number,
  mapped: MappedTarget[],
  deptIdByFoldedName: Map<string, number>,
  foldName: (s: string) => string,
): Promise<UpsertCounts> {
  const db = await getDb();
  if (!db) return { imported: 0, reactivated: 0 };
  const existing = await getLeanTargets(orgId);
  const byEmail = new Map(existing.map((t) => [t.email.toLowerCase(), t]));
  let imported = 0;
  let reactivated = 0;
  for (const m of mapped) {
    const email = m.email.toLowerCase();
    const departmentId = m.department ? deptIdByFoldedName.get(foldName(m.department)) ?? null : null;
    const hit = byEmail.get(email);
    if (hit) {
      const set: Record<string, unknown> = {
        source: "google",
        externalId: m.externalId,
        firstName: m.firstName || "",
        lastName: m.lastName || "",
        title: m.title,
        updatedAt: new Date(),
      };
      if (departmentId !== null) set.departmentId = departmentId;
      if (!hit.isActive) { set.isActive = true; reactivated += 1; }
      await db.update(targets).set(set).where(and(eq(targets.id, hit.id), eq(targets.orgId, orgId)));
    } else {
      await db.insert(targets).values({
        orgId,
        email,
        firstName: m.firstName || "",
        lastName: m.lastName || "",
        title: m.title,
        departmentId,
        isActive: true,
        source: "google",
        externalId: m.externalId,
      });
      imported += 1;
    }
  }
  return { imported, reactivated };
}

/** Deactivate (never delete) leaver target rows. */
export async function deactivateTargets(orgId: number, ids: number[]): Promise<number> {
  if (ids.length === 0) return 0;
  const db = await getDb();
  if (!db) return 0;
  await db
    .update(targets)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(targets.orgId, orgId), inArray(targets.id, ids)));
  return ids.length;
}

/** Every org that currently has a connected directory — the scheduled resync iterates these. */
export async function listConnectedOrgIds(): Promise<number[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    await ensureGoogleTables();
    const rows = await db
      .select({ orgId: googleConnections.orgId })
      .from(googleConnections)
      .where(eq(googleConnections.status, "connected"));
    return rows.map((r) => r.orgId);
  } catch {
    return [];
  }
}
