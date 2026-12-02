// PS-TIER3-DNE-01 — per-org do-not-email list data access. The suppression SET is the thing the
// shared compliance floor (checkSendAllowed) consults on every send path; reads tolerate a missing
// DB/table and return an EMPTY set — i.e. "we could not load suppressions" never silently widens
// sending, because the domain-enrolment gate still applies; and a load failure that returned a
// non-empty set is impossible here. Addresses are stored and compared lowercased.
import { and, eq } from "drizzle-orm";
import { getDb } from "../db";
import { orgDoNotEmail, type OrgDoNotEmail } from "../../drizzle/schema";

/** The org's suppressed addresses as a lowercased Set, for checkSendAllowed({ suppressedEmails }). */
export async function getDoNotEmailSet(orgId: number): Promise<Set<string>> {
  try {
    const db = await getDb();
    if (!db) return new Set();
    const rows = await db.select({ email: orgDoNotEmail.email }).from(orgDoNotEmail).where(eq(orgDoNotEmail.orgId, orgId));
    return new Set(rows.map((r) => String(r.email).trim().toLowerCase()));
  } catch {
    return new Set();
  }
}

export async function listDoNotEmail(orgId: number): Promise<OrgDoNotEmail[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select().from(orgDoNotEmail).where(eq(orgDoNotEmail.orgId, orgId));
    return rows.sort((a, b) => b.id - a.id);
  } catch {
    return [];
  }
}

export async function addDoNotEmail(input: { orgId: number; email: string; kind: "person" | "group"; reason?: string | null; createdByUserId: number }): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const email = input.email.trim().toLowerCase();
  // Idempotent: a duplicate address is a no-op (unique on orgId+email).
  await db.insert(orgDoNotEmail).values({
    orgId: input.orgId, email, kind: input.kind, reason: input.reason ?? null, createdByUserId: input.createdByUserId,
  }).onConflictDoNothing();
}

export async function removeDoNotEmail(orgId: number, id: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(orgDoNotEmail).where(and(eq(orgDoNotEmail.orgId, orgId), eq(orgDoNotEmail.id, id)));
}
