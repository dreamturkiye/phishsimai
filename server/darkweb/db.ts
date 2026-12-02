// PS-DARKWEB-01 — persistence for exposure snapshots. Read/write the cache the panel and
// the Human Risk Score consume. Everything degrades gracefully (returns null/[] if the DB
// or table is unavailable) so a blocked-prod-apply never breaks a page.
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../db";
import { darkwebExposureSnapshots, type DarkwebExposureSnapshot, type StoredBreachRef } from "../../drizzle/darkwebSchema";
import { ensureDarkwebTables } from "./ensure";
import type { NormalizedExposure } from "./types";

export const ORG_SCOPE = "org";
export const targetScope = (targetId: number) => `target:${targetId}`;

/** Upsert one snapshot row (keyed by orgId+scope). Stores only counts + breach metadata. */
export async function writeSnapshot(orgId: number, scope: string, exposure: NormalizedExposure): Promise<void> {
  try {
    await ensureDarkwebTables();
    const db = await getDb();
    if (!db) return;
    const breaches: StoredBreachRef[] = exposure.breaches.map((b) => ({ name: b.name, date: b.date, dataClasses: b.dataClasses }));
    await db
      .insert(darkwebExposureSnapshots)
      .values({
        orgId, scope, count: exposure.count, breaches, source: exposure.source,
        status: exposure.status, note: exposure.note ?? null, checkedAt: new Date(exposure.checkedAt),
      })
      .onConflictDoUpdate({
        target: [darkwebExposureSnapshots.orgId, darkwebExposureSnapshots.scope],
        set: {
          count: exposure.count, breaches, source: exposure.source, status: exposure.status,
          note: exposure.note ?? null, checkedAt: new Date(exposure.checkedAt), updatedAt: new Date(),
        },
      });
  } catch (e) {
    console.warn("[darkweb] writeSnapshot:", e instanceof Error ? e.message : e);
  }
}

/** Read one snapshot row by scope (default the org rollup). */
export async function readSnapshot(orgId: number, scope = ORG_SCOPE): Promise<DarkwebExposureSnapshot | null> {
  try {
    await ensureDarkwebTables();
    const db = await getDb();
    if (!db) return null;
    const [row] = await db
      .select()
      .from(darkwebExposureSnapshots)
      .where(and(eq(darkwebExposureSnapshots.orgId, orgId), eq(darkwebExposureSnapshots.scope, scope)))
      .limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/** All per-target exposure rows for an org (scope LIKE 'target:%'), highest count first. */
export async function readTargetSnapshots(orgId: number): Promise<DarkwebExposureSnapshot[]> {
  try {
    await ensureDarkwebTables();
    const db = await getDb();
    if (!db) return [];
    const rows = await db
      .select()
      .from(darkwebExposureSnapshots)
      .where(eq(darkwebExposureSnapshots.orgId, orgId))
      .orderBy(desc(darkwebExposureSnapshots.count));
    return rows.filter((r) => r.scope.startsWith("target:"));
  } catch {
    return [];
  }
}

/** The breach-exposure component for ONE target, for the Human Risk Score. 0 when none/unknown. */
export async function targetBreachCount(orgId: number, targetId: number): Promise<number> {
  const row = await readSnapshot(orgId, targetScope(targetId));
  if (!row || row.status !== "checked") return 0;
  return row.count > 0 ? row.count : 0;
}
