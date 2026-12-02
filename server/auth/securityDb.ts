// PS-TIER3 PR-A — data access for account-security features. Every read self-heals the tables
// first (ensureSecurityTables) and tolerates a missing DB, returning safe defaults so the app never
// breaks pre-apply. No secret is returned to the client from here except a freshly-minted token/
// recovery set, which the caller surfaces exactly once.
import { and, eq } from "drizzle-orm";
import { getDb } from "../db";
import { ensureSecurityTables } from "./ensureSecurity";
import {
  apiTokens,
  orgSecuritySettings,
  userTwofa,
  type ApiToken,
  type OrgSecuritySettings,
  type UserTwofa,
} from "../../drizzle/schema";
import {
  DEFAULT_PASSWORD_POLICY,
  type PasswordPolicy,
} from "./passwordPolicy";
import { hashOpaqueToken } from "./secretBox";

export type TwoFactorMode = "disabled" | "optional" | "required";

export interface ResolvedOrgSecurity {
  twoFactorMode: TwoFactorMode;
  passwordPolicy: PasswordPolicy;
}

/** Resolve an org's security settings to concrete values, falling back to product defaults. */
export async function getOrgSecurity(orgId: number): Promise<ResolvedOrgSecurity> {
  const fallback: ResolvedOrgSecurity = { twoFactorMode: "optional", passwordPolicy: { ...DEFAULT_PASSWORD_POLICY } };
  try {
    const db = await getDb();
    if (!db) return fallback;
    await ensureSecurityTables();
    const [row] = await db.select().from(orgSecuritySettings).where(eq(orgSecuritySettings.orgId, orgId)).limit(1);
    if (!row) return fallback;
    return {
      twoFactorMode: (["disabled", "optional", "required"].includes(row.twoFactorMode) ? row.twoFactorMode : "optional") as TwoFactorMode,
      passwordPolicy: {
        minLength: row.pwMinLength,
        requireUppercase: row.pwRequireUppercase,
        requireLowercase: row.pwRequireLowercase,
        requireNumber: row.pwRequireNumber,
        requireSymbol: row.pwRequireSymbol,
        expiryDays: row.pwExpiryDays,
      },
    };
  } catch {
    return fallback;
  }
}

export async function getOrgSecurityRow(orgId: number): Promise<OrgSecuritySettings | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    await ensureSecurityTables();
    const [row] = await db.select().from(orgSecuritySettings).where(eq(orgSecuritySettings.orgId, orgId)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

export async function upsertOrgSecurity(orgId: number, patch: Partial<Omit<OrgSecuritySettings, "id" | "orgId" | "createdAt" | "updatedAt">>, updatedByUserId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureSecurityTables();
  const existing = await getOrgSecurityRow(orgId);
  if (existing) {
    await db.update(orgSecuritySettings).set({ ...patch, updatedByUserId }).where(eq(orgSecuritySettings.orgId, orgId));
  } else {
    await db.insert(orgSecuritySettings).values({ orgId, updatedByUserId, ...patch });
  }
}

// ─── 2FA ───────────────────────────────────────────────────────────────────────
export async function getUserTwofa(userId: number): Promise<UserTwofa | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    await ensureSecurityTables();
    const [row] = await db.select().from(userTwofa).where(eq(userTwofa.userId, userId)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/** True iff the user has an ENABLED (proven) 2FA enrollment. Fail-safe: DB error → false (no lockout). */
export async function userHasActiveTwofa(userId: number): Promise<boolean> {
  const row = await getUserTwofa(userId);
  return !!row && row.enabled === true;
}

/** Create or replace the (un-proven) pending enrollment. Resets enabled to false until verified. */
export async function putTwofaEnrollment(userId: number, secretEnc: string, recoveryCodesHashed: string[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureSecurityTables();
  const existing = await getUserTwofa(userId);
  if (existing) {
    await db.update(userTwofa).set({ secretEnc, recoveryCodesHashed, usedRecoveryCodes: [], enabled: false, enrolledAt: null }).where(eq(userTwofa.userId, userId));
  } else {
    await db.insert(userTwofa).values({ userId, secretEnc, recoveryCodesHashed, usedRecoveryCodes: [], enabled: false });
  }
}

export async function enableTwofa(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.update(userTwofa).set({ enabled: true, enrolledAt: new Date(), lastUsedAt: new Date() }).where(eq(userTwofa.userId, userId));
}

export async function disableTwofa(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await ensureSecurityTables();
  await db.delete(userTwofa).where(eq(userTwofa.userId, userId));
}

export async function touchTwofaUsed(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.update(userTwofa).set({ lastUsedAt: new Date() }).where(eq(userTwofa.userId, userId));
}

/** Mark a recovery-code hash as spent (single-use). Returns false if already used/absent. */
export async function spendRecoveryCode(userId: number, codeHash: string): Promise<boolean> {
  const row = await getUserTwofa(userId);
  if (!row) return false;
  if (!row.recoveryCodesHashed.includes(codeHash)) return false;
  if (row.usedRecoveryCodes.includes(codeHash)) return false;
  const db = await getDb();
  if (!db) return false;
  await db.update(userTwofa).set({ usedRecoveryCodes: [...row.usedRecoveryCodes, codeHash], lastUsedAt: new Date() }).where(eq(userTwofa.userId, userId));
  return true;
}

export async function setRecoveryCodes(userId: number, recoveryCodesHashed: string[]): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.update(userTwofa).set({ recoveryCodesHashed, usedRecoveryCodes: [] }).where(eq(userTwofa.userId, userId));
}

// ─── API tokens ──────────────────────────────────────────────────────────────
export type ApiTokenPublic = Omit<ApiToken, "tokenHash">;

export async function listApiTokens(orgId: number): Promise<ApiTokenPublic[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    await ensureSecurityTables();
    const rows = await db.select().from(apiTokens).where(eq(apiTokens.orgId, orgId));
    return rows.map(({ tokenHash: _omit, ...rest }) => rest).sort((a, b) => b.id - a.id);
  } catch {
    return [];
  }
}

export async function createApiTokenRow(input: { orgId: number; name: string; tokenHash: string; prefix: string; scopes: string[]; createdByUserId: number }): Promise<ApiTokenPublic> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureSecurityTables();
  const [row] = await db.insert(apiTokens).values(input).returning();
  const { tokenHash: _omit, ...rest } = row;
  return rest;
}

export async function revokeApiTokenRow(orgId: number, id: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await ensureSecurityTables();
  await db.update(apiTokens).set({ revokedAt: new Date() }).where(and(eq(apiTokens.orgId, orgId), eq(apiTokens.id, id)));
}

/** Resolve a presented plaintext bearer token to its (non-revoked) row, or null. Touches lastUsedAt. */
export async function resolveApiToken(plaintext: string): Promise<ApiToken | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    await ensureSecurityTables();
    const tokenHash = hashOpaqueToken(plaintext);
    const [row] = await db.select().from(apiTokens).where(eq(apiTokens.tokenHash, tokenHash)).limit(1);
    if (!row || row.revokedAt) return null;
    db.update(apiTokens).set({ lastUsedAt: new Date() }).where(eq(apiTokens.id, row.id)).catch(() => {});
    return row;
  } catch {
    return null;
  }
}
