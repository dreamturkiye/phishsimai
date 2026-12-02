// PS-POLICY-ACK-01 — policy-acknowledgment flow. Send an HTML notice to targets; the user clicks
// "Okudum, anladım" (read & understood); the acknowledgment is recorded with a timestamp. Supports
// repeat scheduling (once / every 3 / 6 / 12 months) via a DB-driven cron (same pattern as
// scheduled campaigns), an optional attached training module (before/after) and an optional document
// link. COMPLIANCE FLOOR per recipient, identical to campaigns. Reporting: who acknowledged / who not.
import { sql } from "drizzle-orm";
import { getDb, getTargets, getVerifiedDomains, getOrgById } from "../db";
import { ensureTier2Tables } from "./ensure";
import { checkSendAllowed } from "../lib/complianceGuard";
import { sendNoticeEmail, noticeSender } from "./notify";
import type { PolicyAcknowledgment, PolicyAckRecord } from "../../drizzle/schema";

export class PolicyError extends Error {
  readonly code: "NOT_FOUND" | "BAD_REQUEST";
  constructor(code: "NOT_FOUND" | "BAD_REQUEST", message: string) { super(message); this.name = "PolicyError"; this.code = code; }
}

export type RepeatInterval = "once" | "3m" | "6m" | "12m";
export const REPEAT_INTERVALS: readonly RepeatInterval[] = ["once", "3m", "6m", "12m"];

/** Months per interval. 'once' has no repeat. Pure/testable. */
export function monthsForInterval(i: RepeatInterval): number | null {
  return i === "3m" ? 3 : i === "6m" ? 6 : i === "12m" ? 12 : null;
}

/** Next run instant for a repeat interval, from a base date. null for 'once'. Pure/testable. */
export function nextRunAfter(base: Date, i: RepeatInterval): Date | null {
  const m = monthsForInterval(i);
  if (m === null) return null;
  const d = new Date(base.getTime());
  d.setUTCMonth(d.getUTCMonth() + m);
  return d;
}

function rows<T>(res: any): T[] { return (res.rows ?? res) as T[]; }

export async function createPolicy(input: {
  orgId: number; createdByUserId: number; title: string; bodyHtml: string;
  documentUrl?: string | null; trainingModuleId?: number | null; trainingWhen?: "before" | "after" | null;
  repeatInterval: RepeatInterval; language: "en" | "tr";
}): Promise<PolicyAcknowledgment> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureTier2Tables();
  const res: any = await db.execute(sql`
    INSERT INTO policy_acknowledgments
      ("orgId","createdByUserId","title","bodyHtml","documentUrl","trainingModuleId","trainingWhen","repeatInterval","language")
    VALUES (${input.orgId}, ${input.createdByUserId}, ${input.title}, ${input.bodyHtml}, ${input.documentUrl ?? null},
            ${input.trainingModuleId ?? null}, ${input.trainingWhen ?? null}, ${input.repeatInterval}, ${input.language})
    RETURNING *
  `);
  return rows<PolicyAcknowledgment>(res)[0];
}

export async function getPolicies(orgId: number): Promise<PolicyAcknowledgment[]> {
  try {
    const db = await getDb(); if (!db) return [];
    await ensureTier2Tables();
    return rows<PolicyAcknowledgment>(await db.execute(sql`SELECT * FROM policy_acknowledgments WHERE "orgId" = ${orgId} ORDER BY id DESC`));
  } catch { return []; }
}

export async function getPolicyById(id: number, orgId: number): Promise<PolicyAcknowledgment | null> {
  try {
    const db = await getDb(); if (!db) return null;
    await ensureTier2Tables();
    return rows<PolicyAcknowledgment>(await db.execute(sql`SELECT * FROM policy_acknowledgments WHERE id = ${id} AND "orgId" = ${orgId} LIMIT 1`))[0] ?? null;
  } catch { return null; }
}

export async function getPolicyByToken(token: string): Promise<{ policy: PolicyAcknowledgment; record: PolicyAckRecord } | null> {
  try {
    const db = await getDb(); if (!db) return null;
    await ensureTier2Tables();
    const rec = rows<PolicyAckRecord>(await db.execute(sql`SELECT * FROM policy_ack_records WHERE "token" = ${token} LIMIT 1`))[0];
    if (!rec) return null;
    const policy = rows<PolicyAcknowledgment>(await db.execute(sql`SELECT * FROM policy_acknowledgments WHERE id = ${rec.policyId} LIMIT 1`))[0];
    if (!policy) return null;
    return { policy, record: rec };
  } catch { return null; }
}

export async function updatePolicy(id: number, orgId: number, patch: Partial<Pick<PolicyAcknowledgment, "title" | "bodyHtml" | "documentUrl" | "trainingModuleId" | "trainingWhen" | "repeatInterval" | "status">>): Promise<void> {
  const db = await getDb(); if (!db) return;
  await ensureTier2Tables();
  const sets: ReturnType<typeof sql>[] = [];
  if (patch.title !== undefined) sets.push(sql`"title" = ${patch.title}`);
  if (patch.bodyHtml !== undefined) sets.push(sql`"bodyHtml" = ${patch.bodyHtml}`);
  if (patch.documentUrl !== undefined) sets.push(sql`"documentUrl" = ${patch.documentUrl}`);
  if (patch.trainingModuleId !== undefined) sets.push(sql`"trainingModuleId" = ${patch.trainingModuleId}`);
  if (patch.trainingWhen !== undefined) sets.push(sql`"trainingWhen" = ${patch.trainingWhen}`);
  if (patch.repeatInterval !== undefined) sets.push(sql`"repeatInterval" = ${patch.repeatInterval}`);
  if (patch.status !== undefined) sets.push(sql`"status" = ${patch.status}`);
  if (!sets.length) return;
  await db.execute(sql`UPDATE policy_acknowledgments SET ${sql.join(sets, sql`, `)}, "updatedAt" = now() WHERE id = ${id} AND "orgId" = ${orgId}`);
}

export interface PolicySendResult { sent: number; rejected: number; rejectedDetail: string[]; cycle: number; message: string; }

/**
 * Send (or re-send on a repeat) the policy to the assigned targets. Creates a fresh set of
 * policy_ack_records for this cycle (acknowledgedAt null), emails each enrolled recipient the notice
 * with the "Okudum, anladım" link. COMPLIANCE FLOOR per recipient. Advances currentCycle and, for a
 * repeating policy, sets nextRunAt to now + interval.
 */
export async function sendPolicy(opts: { orgId: number; policyId: number; targetIds: number[] }): Promise<PolicySendResult> {
  const policy = await getPolicyById(opts.policyId, opts.orgId);
  if (!policy) throw new PolicyError("NOT_FOUND", "Policy not found");
  const allTargets = await getTargets(opts.orgId);
  const targets = allTargets.filter((t) => opts.targetIds.includes(t.id));
  if (targets.length === 0) throw new PolicyError("BAD_REQUEST", "No recipients selected.");
  const verifiedDomains = await getVerifiedDomains(opts.orgId);
  const { getDoNotEmailSet } = await import("../lib/doNotEmailDb");
  const suppressedEmails = await getDoNotEmailSet(opts.orgId); // PS-TIER3-DNE-01
  const org = await getOrgById(opts.orgId);
  const base = (process.env.VITE_APP_URL ?? "https://phishsimai.com").replace(/\/+$/, "");
  const { nanoid } = await import("nanoid");
  const { fromName, fromEmail } = noticeSender();
  const db = await getDb();
  if (db) await ensureTier2Tables();
  const cycle = (policy.currentCycle ?? 0) + 1;
  let sent = 0; const rejected: string[] = [];
  for (const target of targets) {
    const verdict = checkSendAllowed(opts.orgId, target.email, verifiedDomains, { targetActive: target.isActive, suppressedEmails });
    if (!verdict.allowed) { rejected.push(`${target.email} (${verdict.reason})`); continue; }
    const token = nanoid(32);
    if (db) await db.execute(sql`INSERT INTO policy_ack_records ("policyId","orgId","targetId","token","cycle","sentAt") VALUES (${opts.policyId}, ${opts.orgId}, ${target.id}, ${token}, ${cycle}, now())`);
    const link = `${base}/ack/${token}`;
    const html = policyNoticeEmailHtml({ orgName: org?.name ?? "", title: policy.title, link, language: policy.language as "en" | "tr", documentUrl: policy.documentUrl });
    const subject = policy.language === "tr" ? `Politika onayı gerekli: ${policy.title}` : `Policy acknowledgment required: ${policy.title}`;
    const res = await sendNoticeEmail({ to: target.email, fromName, fromEmail, subject, html });
    if (res.ok) sent++; else rejected.push(`${target.email} (${res.error})`);
  }
  if (db) {
    const next = nextRunAfter(new Date(), (policy.repeatInterval as RepeatInterval) ?? "once");
    await db.execute(sql`
      UPDATE policy_acknowledgments
         SET "status" = 'active', "currentCycle" = ${cycle}, "lastSentAt" = now(),
             "nextRunAt" = ${next ? next.toISOString() : null}
       WHERE id = ${opts.policyId} AND "orgId" = ${opts.orgId}`);
  }
  return { sent, rejected: rejected.length, rejectedDetail: rejected.slice(0, 10), cycle, message: `Cycle ${cycle}: ${sent} sent${rejected.length ? `, ${rejected.length} blocked/failed` : ""}.` };
}

/**
 * PS-SMS-01 — send the policy-acknowledgment notice by SMS instead of email. Reuses the same
 * policy_ack_records row/cycle/token/link as sendPolicy; the SMS goes through the gated dispatcher
 * (sendOrgSms), which enforces enrolment + do-not-sms + İYS and routes to the org's chosen provider.
 * A policy notice to an enrolled employee is 'bilgilendirme' (informational), not commercial.
 */
export async function sendPolicyBySms(opts: { orgId: number; policyId: number; targetIds: number[] }): Promise<PolicySendResult> {
  const policy = await getPolicyById(opts.policyId, opts.orgId);
  if (!policy) throw new PolicyError("NOT_FOUND", "Policy not found");
  const allTargets = await getTargets(opts.orgId);
  const targets = allTargets.filter((t) => opts.targetIds.includes(t.id));
  if (targets.length === 0) throw new PolicyError("BAD_REQUEST", "No recipients selected.");
  const org = await getOrgById(opts.orgId);
  const base = (process.env.VITE_APP_URL ?? "https://phishsimai.com").replace(/\/+$/, "");
  const { nanoid } = await import("nanoid");
  const { sendOrgSms } = await import("../sms/dispatch");
  const db = await getDb();
  if (db) await ensureTier2Tables();
  const cycle = (policy.currentCycle ?? 0) + 1;
  const tr = policy.language === "tr";
  let sent = 0; const rejected: string[] = [];
  for (const target of targets) {
    if (!target.phone) { rejected.push(`${target.email} (no_phone)`); continue; }
    const token = nanoid(32);
    const link = `${base}/ack/${token}`;
    const message = tr
      ? `${org?.name ?? ""} güvenlik politikası onayınızı bekliyor: ${policy.title}. Okuyup onaylamak için: ${link}`
      : `${org?.name ?? ""} needs you to acknowledge a security policy: ${policy.title}. Read and acknowledge: ${link}`;
    const res = await sendOrgSms({
      orgId: opts.orgId, recipientEmail: target.email, phone: target.phone, message,
      targetActive: target.isActive, context: `policy_sms:policy:${opts.policyId} target:${target.id}`,
      opts: { messageType: "bilgilendirme" },
    });
    if (!res.ok) { rejected.push(`${target.email} (${res.errorKind ?? "send_failed"})`); continue; }
    if (db) await db.execute(sql`INSERT INTO policy_ack_records ("policyId","orgId","targetId","token","cycle","sentAt") VALUES (${opts.policyId}, ${opts.orgId}, ${target.id}, ${token}, ${cycle}, now())`);
    sent++;
  }
  if (db && sent > 0) {
    const next = nextRunAfter(new Date(), (policy.repeatInterval as RepeatInterval) ?? "once");
    await db.execute(sql`
      UPDATE policy_acknowledgments
         SET "status" = 'active', "currentCycle" = ${cycle}, "lastSentAt" = now(),
             "nextRunAt" = ${next ? next.toISOString() : null}
       WHERE id = ${opts.policyId} AND "orgId" = ${opts.orgId}`);
  }
  return { sent, rejected: rejected.length, rejectedDetail: rejected.slice(0, 10), cycle, message: `Cycle ${cycle}: ${sent} SMS sent${rejected.length ? `, ${rejected.length} blocked/failed` : ""}.` };
}

export function policyNoticeEmailHtml(opts: { orgName: string; title: string; link: string; language: "en" | "tr"; documentUrl?: string | null }): string {
  const tr = opts.language === "tr";
  const doc = opts.documentUrl ? (tr ? `<p style="margin:0 0 20px"><a href="${opts.documentUrl}" style="color:#818cf8">İlgili belgeyi görüntüle</a></p>` : `<p style="margin:0 0 20px"><a href="${opts.documentUrl}" style="color:#818cf8">View the attached document</a></p>`) : "";
  const body = tr
    ? `Merhaba,<br><br><strong>${escapeHtml(opts.orgName)}</strong> güvenlik politikası onayınızı bekliyor: <strong>${escapeHtml(opts.title)}</strong>.<br><br>Lütfen politikayı okuyup onaylayın.`
    : `Hello,<br><br><strong>${escapeHtml(opts.orgName)}</strong> requires your acknowledgment of a security policy: <strong>${escapeHtml(opts.title)}</strong>.<br><br>Please read and acknowledge it.`;
  const cta = tr ? "Politikayı aç ve onayla" : "Open and acknowledge";
  return `<div style="font-family:-apple-system,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#e2e8f0;border-radius:12px;overflow:hidden"><div style="padding:28px 32px;border-bottom:1px solid #1e293b"><h1 style="margin:0;font-size:20px;color:#fff;font-weight:700">${escapeHtml(opts.title)}</h1></div><div style="padding:32px;font-size:15px;line-height:1.7"><p style="margin:0 0 20px">${body}</p>${doc}<a href="${opts.link}" style="display:inline-block;background:#6366f1;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">${cta}</a></div></div>`;
}

function escapeHtml(s: string): string { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/** Record an acknowledgment. Idempotent: a second click keeps the first acknowledgedAt. */
export async function recordAck(token: string, ip: string | null, ua: string | null): Promise<{ ok: boolean; already?: boolean }> {
  const bundle = await getPolicyByToken(token);
  if (!bundle) return { ok: false };
  const db = await getDb(); if (!db) return { ok: false };
  await ensureTier2Tables();
  if (bundle.record.acknowledgedAt) return { ok: true, already: true };
  await db.execute(sql`
    UPDATE policy_ack_records
       SET "acknowledgedAt" = now(), "ip" = COALESCE("ip", ${ip}), "ua" = COALESCE("ua", ${ua})
     WHERE "token" = ${token} AND "acknowledgedAt" IS NULL`);
  return { ok: true };
}

export type PolicyReport = {
  policy: PolicyAcknowledgment;
  cycle: number;
  invited: number;
  acknowledged: number;
  records: { targetId: number; acknowledgedAt: string | null }[];
};

/** Who acknowledged / who hasn't, for the LATEST cycle. */
export async function getPolicyReport(policyId: number, orgId: number): Promise<PolicyReport | null> {
  const policy = await getPolicyById(policyId, orgId);
  if (!policy) return null;
  const db = await getDb();
  const cycle = policy.currentCycle ?? 0;
  if (!db || cycle === 0) return { policy, cycle, invited: 0, acknowledged: 0, records: [] };
  await ensureTier2Tables();
  const recs = rows<PolicyAckRecord>(await db.execute(sql`SELECT * FROM policy_ack_records WHERE "policyId" = ${policyId} AND "orgId" = ${orgId} AND "cycle" = ${cycle}`));
  return {
    policy, cycle, invited: recs.length,
    acknowledged: recs.filter((r) => r.acknowledgedAt).length,
    records: recs.map((r) => ({ targetId: r.targetId, acknowledgedAt: r.acknowledgedAt as any })),
  };
}

/** DB-driven repeat cron: policies whose nextRunAt has passed and are still active + repeating. */
export async function dueRepeatPolicies(): Promise<{ id: number; orgId: number }[]> {
  try {
    const db = await getDb(); if (!db) return [];
    await ensureTier2Tables();
    return rows<{ id: number; orgId: number }>(await db.execute(sql`
      SELECT id, "orgId" FROM policy_acknowledgments
       WHERE "status" = 'active' AND "repeatInterval" <> 'once'
         AND "nextRunAt" IS NOT NULL AND "nextRunAt" <= now()`));
  } catch { return []; }
}

/** Re-send a repeating policy to the SAME targets as its latest cycle (a new cycle). */
export async function runPolicyRepeat(policyId: number, orgId: number): Promise<PolicySendResult | null> {
  const policy = await getPolicyById(policyId, orgId);
  if (!policy) return null;
  const db = await getDb(); if (!db) return null;
  await ensureTier2Tables();
  const cycle = policy.currentCycle ?? 0;
  const prior = rows<{ targetId: number }>(await db.execute(sql`SELECT DISTINCT "targetId" FROM policy_ack_records WHERE "policyId" = ${policyId} AND "orgId" = ${orgId} AND "cycle" = ${cycle}`));
  const targetIds = prior.map((p) => p.targetId);
  if (targetIds.length === 0) return null;
  return sendPolicy({ orgId, policyId, targetIds });
}
