// PS-SMS-01 — per-org SMS gateway config data access. The vendor credentials are a secret: stored
// AES-256-GCM encrypted (server/sms/crypto.ts) in `credentialsEnc` and NEVER returned to the client.
// Reads tolerate a missing DB/table and return null (feature simply off / not configured).
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { smsConfigs, type SmsConfig } from "../../drizzle/schema";
import { decryptCredentials } from "./crypto";
import type { SmsCredentials, SmsProviderName } from "./types";

export type SmsConfigPublic = Omit<SmsConfig, "credentialsEnc"> & { hasCredentials: boolean };

export async function getSmsConfig(orgId: number): Promise<SmsConfig | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const [row] = await db.select().from(smsConfigs).where(eq(smsConfigs.orgId, orgId)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/** Client-safe view: drops the encrypted credentials, exposes only whether any are set. */
export function toPublic(row: SmsConfig | null): SmsConfigPublic | null {
  if (!row) return null;
  const { credentialsEnc, ...rest } = row;
  return { ...rest, credentialsEnc: null as unknown as string, hasCredentials: !!credentialsEnc } as SmsConfigPublic;
}

/** Decrypt the stored credentials for a send. Returns null if none / undecryptable. SERVER-ONLY. */
export function configCredentials(row: SmsConfig | null): SmsCredentials | null {
  if (!row?.credentialsEnc) return null;
  try {
    const creds = decryptCredentials(row.credentialsEnc);
    // The configured senderId travels with the credentials for convenience.
    if (!creds.senderId && row.senderId) creds.senderId = row.senderId;
    return creds;
  } catch {
    return null;
  }
}

export async function upsertSmsConfig(
  orgId: number,
  patch: Partial<Omit<SmsConfig, "id" | "orgId" | "createdAt" | "updatedAt">>,
  updatedByUserId: number,
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const existing = await getSmsConfig(orgId);
  if (existing) {
    await db.update(smsConfigs).set({ ...patch, updatedByUserId }).where(eq(smsConfigs.orgId, orgId));
  } else {
    await db.insert(smsConfigs).values({ orgId, updatedByUserId, provider: (patch.provider as SmsProviderName) ?? "netgsm", ...patch });
  }
}

export async function recordSmsDelivery(orgId: number, status: string | null, error: string | null): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(smsConfigs).set({ lastStatus: status, lastError: error, lastSendAt: new Date() }).where(eq(smsConfigs.orgId, orgId));
}
