// PS-AI-AUTOPILOT — per-org daily LLM budget.
//
// The cost backstop that makes zero-touch autonomy safe to leave on: every AI capability charges
// its LLM call here BEFORE calling the provider. A per-org UTC-day cap (AI_ORG_DAILY_CALL_CAP,
// default 300 calls) bounds spend and is the hard stop against any runaway loop — an event storm
// cannot turn into an LLM bill. Degrades OPEN only when the DB is unreachable (the request would
// fail later anyway) and CLOSED (refuses) when the cap is hit.
import { sql } from "drizzle-orm";
import { getDb } from "../../db";
import { ensureAiCoreTables } from "./ensure";

export class AiBudgetExceeded extends Error {
  readonly status = 429;
  constructor(orgId: number, cap: number) {
    super(`AI daily budget reached for this workspace (${cap} calls). It resets at 00:00 UTC.`);
    this.name = "AiBudgetExceeded";
    void orgId;
  }
}

export function dailyCallCap(): number {
  const n = Number(process.env.AI_ORG_DAILY_CALL_CAP);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 300;
}

export function utcDay(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** Atomically increment the org's counter for today; throw AiBudgetExceeded past the cap. */
export async function chargeAiCall(orgId: number, tokensEstimate = 0): Promise<void> {
  const cap = dailyCallCap();
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return; // no DB → the call will fail downstream anyway; don't double-fail here
    const day = utcDay();
    const res = (await db.execute(sql`
      INSERT INTO ai_usage_daily ("orgId", "day", "calls", "tokensEstimate")
      VALUES (${orgId}, ${day}, 1, ${tokensEstimate})
      ON CONFLICT ("orgId", "day") DO UPDATE
        SET "calls" = ai_usage_daily."calls" + 1,
            "tokensEstimate" = ai_usage_daily."tokensEstimate" + EXCLUDED."tokensEstimate"
      RETURNING "calls"
    `)) as any;
    const calls = Number(res?.rows?.[0]?.calls ?? res?.[0]?.calls ?? 0);
    if (calls > cap) throw new AiBudgetExceeded(orgId, cap);
  } catch (e) {
    if (e instanceof AiBudgetExceeded) throw e;
    console.warn("[ai-budget] charge failed (non-fatal):", e instanceof Error ? e.message : e);
  }
}

export async function getAiUsageToday(orgId: number): Promise<{ calls: number; cap: number; day: string }> {
  const cap = dailyCallCap();
  const day = utcDay();
  try {
    const db = await getDb();
    if (!db) return { calls: 0, cap, day };
    const res = (await db.execute(sql`SELECT "calls" FROM ai_usage_daily WHERE "orgId" = ${orgId} AND "day" = ${day} LIMIT 1`)) as any;
    const calls = Number(res?.rows?.[0]?.calls ?? res?.[0]?.calls ?? 0);
    return { calls, cap, day };
  } catch {
    return { calls: 0, cap, day };
  }
}
