// PS-SMS-01 — per-org do-not-sms (ret) suppression list. Mirrors server/lib/doNotEmailDb.ts. The
// suppression SET is what the shared SMS floor (checkSmsSendAllowed) consults on every SMS path;
// reads tolerate a missing DB/table and return an EMPTY set — "could not load suppressions" never
// widens sending, because the enrolment gate still applies. Numbers are stored NORMALISED (MSISDN).
import { and, eq } from "drizzle-orm";
import { getDb } from "../db";
import { orgDoNotSms, type OrgDoNotSms } from "../../drizzle/schema";
import { normalizePhone } from "./phone";

/** The org's suppressed numbers as a normalised-MSISDN Set, for checkSmsSendAllowed. */
export async function getDoNotSmsSet(orgId: number): Promise<Set<string>> {
  try {
    const db = await getDb();
    if (!db) return new Set();
    const rows = await db.select({ phone: orgDoNotSms.phone }).from(orgDoNotSms).where(eq(orgDoNotSms.orgId, orgId));
    return new Set(rows.map((r) => String(normalizePhone(r.phone) ?? r.phone)));
  } catch {
    return new Set();
  }
}

export async function listDoNotSms(orgId: number): Promise<OrgDoNotSms[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    const rows = await db.select().from(orgDoNotSms).where(eq(orgDoNotSms.orgId, orgId));
    return rows.sort((a, b) => b.id - a.id);
  } catch {
    return [];
  }
}

/** Add a number to the suppression list. Idempotent (unique on orgId+phone). `source` records how
 *  it got there — manual vs an inbound opt-out keyword (RET/İPTAL). */
export async function addDoNotSms(input: {
  orgId: number;
  phone: string;
  reason?: string | null;
  source?: "manual" | "optout";
  createdByUserId?: number | null;
}): Promise<{ added: boolean }> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const phone = normalizePhone(input.phone);
  if (!phone) throw new Error("Invalid phone number");
  await db.insert(orgDoNotSms).values({
    orgId: input.orgId,
    phone,
    reason: input.reason ?? null,
    source: input.source ?? "manual",
    createdByUserId: input.createdByUserId ?? null,
  }).onConflictDoNothing();
  return { added: true };
}

export async function removeDoNotSms(orgId: number, id: number): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(orgDoNotSms).where(and(eq(orgDoNotSms.orgId, orgId), eq(orgDoNotSms.id, id)));
}

// ─── Inbound opt-out (ret) keyword handling ──────────────────────────────────
// Turkish carriers/İYS require a standard opt-out: an inbound SMS of RET / İPTAL / DUR / IPTAL /
// STOP suppresses the sender. Both vendors can post inbound messages to a webhook; this classifies
// the body and, when it is an opt-out, adds the sender to the org's do-not-sms list.
const OPT_OUT_KEYWORDS = ["ret", "iptal", "i̇ptal", "iptal et", "dur", "stop", "unsubscribe", "cikis", "çıkış"];

export function isOptOutKeyword(body: string | null | undefined): boolean {
  if (!body) return false;
  const norm = String(body).trim().toLowerCase().replace(/\s+/g, " ");
  return OPT_OUT_KEYWORDS.some((k) => norm === k || norm.startsWith(k + " ") || norm === k.replace(/\s/g, ""));
}

/** Process one inbound message. If it is an opt-out, suppress the sender for the org. */
export async function handleInboundSms(input: { orgId: number; from: string; body: string }): Promise<{ optedOut: boolean }> {
  if (!isOptOutKeyword(input.body)) return { optedOut: false };
  try {
    await addDoNotSms({ orgId: input.orgId, phone: input.from, reason: "Inbound opt-out keyword", source: "optout" });
  } catch {
    /* best-effort: a failed suppression write must not 500 the inbound webhook */
  }
  return { optedOut: true };
}
