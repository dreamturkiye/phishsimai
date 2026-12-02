// PS-TIER3-SIEM-01 — SIEM export config data access. The webhook auth-header VALUE is a secret:
// stored AES-256-GCM encrypted (secretBox) and never returned to the client. Reads tolerate a
// missing DB/table and return null (feature simply off).
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { siemConfigs, type SiemConfig } from "../../drizzle/schema";

export type SiemConfigPublic = Omit<SiemConfig, "authHeaderEnc"> & { hasAuthHeader: boolean };

export async function getSiemConfig(orgId: number): Promise<SiemConfig | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const [row] = await db.select().from(siemConfigs).where(eq(siemConfigs.orgId, orgId)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/** Client-safe view: drops the encrypted auth header, exposes only whether one is set. */
export function toPublic(row: SiemConfig | null): SiemConfigPublic | null {
  if (!row) return null;
  const { authHeaderEnc, ...rest } = row;
  return { ...rest, authHeaderEnc: null as any, hasAuthHeader: !!authHeaderEnc } as SiemConfigPublic;
}

export async function upsertSiemConfig(orgId: number, patch: Partial<Omit<SiemConfig, "id" | "orgId" | "createdAt" | "updatedAt">>, updatedByUserId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const existing = await getSiemConfig(orgId);
  if (existing) {
    await db.update(siemConfigs).set({ ...patch, updatedByUserId }).where(eq(siemConfigs.orgId, orgId));
  } else {
    await db.insert(siemConfigs).values({ orgId, updatedByUserId, ...patch });
  }
}

export async function recordSiemDelivery(orgId: number, status: number | null, error: string | null): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(siemConfigs).set({ lastStatus: status, lastError: error, lastDeliveryAt: new Date() }).where(eq(siemConfigs.orgId, orgId));
}
