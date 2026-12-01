// PS-AI-AUTOPILOT — the explainable audit trail.
//
// Every autonomous decision or action (and every admin action on the AI screens) is written here
// with a plain-language reason in BOTH languages, so the admin UI can show "what the AI did, and
// why" in whichever locale is active. Reasons are deterministic templates (never LLM output), so
// they are always native in both languages and never leak generated phishing content.
//
// Also the structured-observability sink: every entry is echoed as one JSON line
// `[ai-audit] {...}` so Vercel logs / drains can index autonomous actions.
//
// Never throws. A failed audit write must never change the action's outcome.
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "../../db";
import { aiAuditLog, type AiAuditEntry } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "./ensure";

export type AiActor = "autopilot" | "admin" | "system";
export type AiCapability =
  | "autopilot" | "risk" | "builder" | "orchestrator" | "micro_training" | "report_to_sim" | "vishing";

export interface BilingualReason { en: string; tr: string }

export interface AuditInput {
  orgId: number;
  actor: AiActor;
  capability: AiCapability;
  action: string;
  reason: BilingualReason;
  subjectType?: string;
  subjectId?: number | null;
  /** ids / counts / enums only — NEVER credential values or generated phishing bodies. */
  payload?: Record<string, unknown>;
}

const FORBIDDEN_PAYLOAD_KEYS = /password|passwd|secret|credential|token|htmlBody|emailHtml|landingPageHtml|scriptText/i;

export function scrubPayload(p?: Record<string, unknown>): Record<string, unknown> {
  if (!p) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (FORBIDDEN_PAYLOAD_KEYS.test(k)) continue;
    if (typeof v === "string") out[k] = v.slice(0, 300);
    else if (typeof v === "number" || typeof v === "boolean" || v === null) out[k] = v;
    else if (Array.isArray(v)) out[k] = v.slice(0, 20).map((x) => (typeof x === "string" ? x.slice(0, 120) : x));
    else if (typeof v === "object") out[k] = JSON.parse(JSON.stringify(v).slice(0, 1000));
  }
  return out;
}

export async function aiAudit(input: AuditInput): Promise<void> {
  const payload = scrubPayload(input.payload);
  // Structured log line first — it must land even when the DB is unavailable.
  try {
    console.log("[ai-audit] " + JSON.stringify({
      ts: new Date().toISOString(),
      orgId: input.orgId, actor: input.actor, capability: input.capability, action: input.action,
      subjectType: input.subjectType ?? null, subjectId: input.subjectId ?? null,
      reason: input.reason.en, ...payload,
    }));
  } catch { /* never throw from logging */ }
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return;
    await db.insert(aiAuditLog).values({
      orgId: input.orgId,
      actor: input.actor,
      capability: input.capability,
      action: input.action.slice(0, 48),
      subjectType: input.subjectType?.slice(0, 24) ?? null,
      subjectId: input.subjectId ?? null,
      reason: { en: input.reason.en.slice(0, 600), tr: input.reason.tr.slice(0, 600) },
      payload,
    });
  } catch (e) {
    console.warn("[ai-audit] write failed (non-fatal):", e instanceof Error ? e.message : e);
  }
}

/** Newest first. `capability` narrows to one screen's feed. */
export async function getAiAuditLog(orgId: number, opts: { limit?: number; capability?: AiCapability } = {}): Promise<AiAuditEntry[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
    const where = opts.capability
      ? and(eq(aiAuditLog.orgId, orgId), eq(aiAuditLog.capability, opts.capability))
      : eq(aiAuditLog.orgId, orgId);
    return db.select().from(aiAuditLog).where(where).orderBy(desc(aiAuditLog.createdAt)).limit(limit);
  } catch {
    return [];
  }
}

/** Count of autonomous actions in the last N hours (the "what the AI did today" number). */
export async function countAutonomousActions(orgId: number, hours = 24): Promise<number> {
  try {
    const db = await getDb();
    if (!db) return 0;
    const since = new Date(Date.now() - hours * 3600_000);
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(aiAuditLog)
      .where(and(eq(aiAuditLog.orgId, orgId), eq(aiAuditLog.actor, "autopilot"), gte(aiAuditLog.createdAt, since)));
    return row?.n ?? 0;
  } catch {
    return 0;
  }
}
