// PS-SURVEY-01 — security-awareness surveys (Anket). Create with your own questions or a ready
// Turkish template, send by email to enrolled targets, collect responses, report a PERCENTAGE
// distribution per question. Optional anonymization severs the person↔answer link in the data model
// itself (see schema). SMS delivery is supported via the per-org SMS gateway (PS-SMS-01): see
// sendSurveyBySms below — the tender's "anket + SMS".
import { sql } from "drizzle-orm";
import { getDb, getTargets, getVerifiedDomains, getOrgById } from "../db";
import { ensureTier2Tables } from "./ensure";
import { checkSendAllowed } from "../lib/complianceGuard";
import { sendNoticeEmail, noticeSender } from "./notify";
import type { Survey, SurveyQuestion, SurveyRecipient } from "../../drizzle/schema";

export class SurveyError extends Error {
  readonly code: "NOT_FOUND" | "BAD_REQUEST";
  constructor(code: "NOT_FOUND" | "BAD_REQUEST", message: string) { super(message); this.name = "SurveyError"; this.code = code; }
}

// ── Ready Turkish templates (invented, generic awareness questions; no real brand) ──────────────
export const TR_SURVEY_TEMPLATES: { key: string; title: string; description: string; questions: SurveyQuestion[] }[] = [
  {
    key: "guvenlik-farkindaligi",
    title: "Güvenlik Farkındalığı Anketi",
    description: "Çalışanların temel güvenlik farkındalığı düzeyini ölçen kısa anket.",
    questions: [
      { id: "q1", type: "single", text: "Tanımadığınız bir gönderenden gelen ekteki dosyayı açar mısınız?", options: ["Asla", "Bazen", "Genellikle açarım"] },
      { id: "q2", type: "single", text: "Parolanızı ne sıklıkla değiştiriyorsunuz?", options: ["3 ayda bir veya daha sık", "Yılda bir", "Hiç"] },
      { id: "q3", type: "single", text: "Şüpheli bir e-postayı nasıl bildirirsiniz?", options: ["Eklentiyle bildiririm", "BT ekibine iletirim", "Bildirmem"] },
      { id: "q4", type: "scale", text: "Kimlik avı (phishing) konusunda kendinizi ne kadar bilgili hissediyorsunuz? (1-5)" },
      { id: "q5", type: "multi", text: "Bir e-postanın sahte olduğunu gösteren işaretler hangileridir?", options: ["Acele ettiren dil", "Tanıdık olmayan gönderen adresi", "Beklenmeyen ek", "Dil bilgisi hataları"] },
    ],
  },
  {
    key: "parola-hijyeni",
    title: "Parola Hijyeni Anketi",
    description: "Parola alışkanlıklarını değerlendiren anket.",
    questions: [
      { id: "q1", type: "single", text: "Aynı parolayı birden fazla hesapta kullanıyor musunuz?", options: ["Hayır, her hesapta farklı", "Birkaç hesapta aynı", "Çoğu hesapta aynı"] },
      { id: "q2", type: "single", text: "Çok adımlı doğrulama (MFA) kullanıyor musunuz?", options: ["Tüm hesaplarda", "Bazı hesaplarda", "Hiç kullanmıyorum"] },
      { id: "q3", type: "single", text: "Parola yöneticisi kullanıyor musunuz?", options: ["Evet", "Hayır ama düşünüyorum", "Hayır"] },
      { id: "q4", type: "scale", text: "Parola güvenliğiniz konusunda ne kadar güvendesiniz? (1-5)" },
    ],
  },
  {
    key: "uzaktan-calisma",
    title: "Uzaktan Çalışma Güvenliği Anketi",
    description: "Uzaktan/hibrit çalışma güvenlik alışkanlıklarını ölçer.",
    questions: [
      { id: "q1", type: "single", text: "Halka açık Wi-Fi ağlarında kurumsal hesaplara bağlanırken VPN kullanıyor musunuz?", options: ["Her zaman", "Bazen", "Hiç"] },
      { id: "q2", type: "single", text: "Cihazınızın ekran kilidi otomatik devreye giriyor mu?", options: ["Evet, kısa sürede", "Evet ama uzun sürede", "Hayır"] },
      { id: "q3", type: "multi", text: "Evden çalışırken hangi güvenlik önlemlerini alıyorsunuz?", options: ["Güncel antivirüs", "Ayrı iş cihazı", "Düzenli yedekleme", "Güçlü Wi-Fi parolası"] },
      { id: "q4", type: "text", text: "Uzaktan çalışırken karşılaştığınız bir güvenlik endişenizi kısaca yazın (isteğe bağlı)." },
    ],
  },
];

// ── Pure, testable: percentage distribution per question ────────────────────────────────────────
export type QuestionDistribution = {
  questionId: string;
  text: string;
  type: SurveyQuestion["type"];
  responseCount: number;
  // For single/multi/scale: option label (or scale value) → { count, pct }. For text: sample answers.
  options: { label: string; count: number; pct: number }[];
  textAnswers?: string[];
};

/** Compute per-question percentage distribution from raw response rows. Pure — no DB, no I/O. */
export function computeDistribution(
  questions: SurveyQuestion[],
  responses: { answers: Record<string, string | string[] | number> }[],
): QuestionDistribution[] {
  return questions.map((q) => {
    const relevant = responses.filter((r) => q.id in r.answers && r.answers[q.id] !== undefined && r.answers[q.id] !== "");
    const responseCount = relevant.length;
    if (q.type === "text") {
      const textAnswers = relevant.map((r) => String(r.answers[q.id])).filter((s) => s.trim().length > 0).slice(0, 200);
      return { questionId: q.id, text: q.text, type: q.type, responseCount, options: [], textAnswers };
    }
    // Build the label universe: declared options, or 1..5 for a scale.
    const labels = q.type === "scale" ? ["1", "2", "3", "4", "5"] : (q.options ?? []);
    const counts = new Map<string, number>();
    for (const l of labels) counts.set(l, 0);
    for (const r of relevant) {
      const v = r.answers[q.id];
      const picks = Array.isArray(v) ? v.map(String) : [String(v)];
      for (const p of picks) counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    // multi divides pct by respondents (a respondent may pick several); single/scale divide the same.
    const denom = responseCount || 1;
    const options = [...counts.entries()].map(([label, count]) => ({
      label, count, pct: Math.round((count / denom) * 100),
    }));
    return { questionId: q.id, text: q.text, type: q.type, responseCount, options };
  });
}

// ── Store ───────────────────────────────────────────────────────────────────
function rows<T>(res: any): T[] { return (res.rows ?? res) as T[]; }

export async function createSurvey(input: {
  orgId: number; createdByUserId: number; title: string; description?: string | null;
  questions: SurveyQuestion[]; anonymous: boolean; language: "en" | "tr";
}): Promise<Survey> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureTier2Tables();
  const res: any = await db.execute(sql`
    INSERT INTO surveys ("orgId","createdByUserId","title","description","questions","anonymous","language")
    VALUES (${input.orgId}, ${input.createdByUserId}, ${input.title}, ${input.description ?? null},
            ${JSON.stringify(input.questions)}::jsonb, ${input.anonymous}, ${input.language})
    RETURNING *
  `);
  return rows<Survey>(res)[0];
}

export async function getSurveys(orgId: number): Promise<Survey[]> {
  try {
    const db = await getDb(); if (!db) return [];
    await ensureTier2Tables();
    return rows<Survey>(await db.execute(sql`SELECT * FROM surveys WHERE "orgId" = ${orgId} ORDER BY id DESC`));
  } catch { return []; }
}

export async function getSurveyById(id: number, orgId: number): Promise<Survey | null> {
  try {
    const db = await getDb(); if (!db) return null;
    await ensureTier2Tables();
    return rows<Survey>(await db.execute(sql`SELECT * FROM surveys WHERE id = ${id} AND "orgId" = ${orgId} LIMIT 1`))[0] ?? null;
  } catch { return null; }
}

export async function getSurveyByToken(token: string): Promise<{ survey: Survey; recipient: SurveyRecipient } | null> {
  try {
    const db = await getDb(); if (!db) return null;
    await ensureTier2Tables();
    const rec = rows<SurveyRecipient>(await db.execute(sql`SELECT * FROM survey_recipients WHERE "token" = ${token} LIMIT 1`))[0];
    if (!rec) return null;
    const survey = rows<Survey>(await db.execute(sql`SELECT * FROM surveys WHERE id = ${rec.surveyId} LIMIT 1`))[0];
    if (!survey) return null;
    return { survey, recipient: rec };
  } catch { return null; }
}

export async function updateSurvey(id: number, orgId: number, patch: Partial<Pick<Survey, "title" | "description" | "questions" | "anonymous" | "status">>): Promise<void> {
  const db = await getDb(); if (!db) return;
  await ensureTier2Tables();
  if (patch.title !== undefined) await db.execute(sql`UPDATE surveys SET "title" = ${patch.title}, "updatedAt" = now() WHERE id = ${id} AND "orgId" = ${orgId}`);
  if (patch.description !== undefined) await db.execute(sql`UPDATE surveys SET "description" = ${patch.description}, "updatedAt" = now() WHERE id = ${id} AND "orgId" = ${orgId}`);
  if (patch.questions !== undefined) await db.execute(sql`UPDATE surveys SET "questions" = ${JSON.stringify(patch.questions)}::jsonb, "updatedAt" = now() WHERE id = ${id} AND "orgId" = ${orgId}`);
  if (patch.anonymous !== undefined) await db.execute(sql`UPDATE surveys SET "anonymous" = ${patch.anonymous}, "updatedAt" = now() WHERE id = ${id} AND "orgId" = ${orgId}`);
  if (patch.status !== undefined) await db.execute(sql`UPDATE surveys SET "status" = ${patch.status}, "updatedAt" = now()${patch.status === "closed" ? sql`, "closedAt" = now()` : sql``} WHERE id = ${id} AND "orgId" = ${orgId}`);
}

export interface SurveySendResult { sent: number; rejected: number; rejectedDetail: string[]; message: string; }

/** Send the survey by email to the assigned targets. COMPLIANCE FLOOR per recipient, identical to
 *  campaigns: a target on an unverified/unenrolled domain is refused and never emailed. */
export async function sendSurvey(opts: { orgId: number; surveyId: number; targetIds: number[] }): Promise<SurveySendResult> {
  const survey = await getSurveyById(opts.surveyId, opts.orgId);
  if (!survey) throw new SurveyError("NOT_FOUND", "Survey not found");
  const allTargets = await getTargets(opts.orgId);
  const targets = allTargets.filter((t) => opts.targetIds.includes(t.id));
  if (targets.length === 0) throw new SurveyError("BAD_REQUEST", "No recipients selected.");
  const verifiedDomains = await getVerifiedDomains(opts.orgId);
  const { getDoNotEmailSet } = await import("../lib/doNotEmailDb");
  const suppressedEmails = await getDoNotEmailSet(opts.orgId); // PS-TIER3-DNE-01
  const org = await getOrgById(opts.orgId);
  const base = (process.env.VITE_APP_URL ?? "https://phishsimai.com").replace(/\/+$/, "");
  const { nanoid } = await import("nanoid");
  const { fromName, fromEmail } = noticeSender();
  const db = await getDb();
  if (db) await ensureTier2Tables();
  let sent = 0; const rejected: string[] = [];
  for (const target of targets) {
    const verdict = checkSendAllowed(opts.orgId, target.email, verifiedDomains, { targetActive: target.isActive, suppressedEmails });
    if (!verdict.allowed) { rejected.push(`${target.email} (${verdict.reason})`); continue; }
    const token = nanoid(32);
    if (db) await db.execute(sql`INSERT INTO survey_recipients ("surveyId","orgId","targetId","token","sentAt") VALUES (${opts.surveyId}, ${opts.orgId}, ${target.id}, ${token}, now())`);
    const link = `${base}/survey/${token}`;
    const html = surveyInviteHtml({ orgName: org?.name ?? "", title: survey.title, link, language: survey.language as "en" | "tr", anonymous: survey.anonymous });
    const subject = survey.language === "tr" ? `Anket: ${survey.title}` : `Survey: ${survey.title}`;
    const res = await sendNoticeEmail({ to: target.email, fromName, fromEmail, subject, html });
    if (res.ok) sent++; else rejected.push(`${target.email} (${res.error})`);
  }
  if (sent > 0) await updateSurvey(opts.surveyId, opts.orgId, { status: "active" });
  return { sent, rejected: rejected.length, rejectedDetail: rejected.slice(0, 10), message: `${sent} sent${rejected.length ? `, ${rejected.length} blocked/failed` : ""}.` };
}

/**
 * PS-SMS-01 — send the survey invitation by SMS (the tender's "anket + SMS"). Reuses the same
 * survey_recipients row/token/link as sendSurvey; the SMS goes through the gated dispatcher
 * (sendOrgSms), which enforces enrolment + do-not-sms + İYS and routes to the org's chosen provider.
 */
export async function sendSurveyBySms(opts: { orgId: number; surveyId: number; targetIds: number[] }): Promise<SurveySendResult> {
  const survey = await getSurveyById(opts.surveyId, opts.orgId);
  if (!survey) throw new SurveyError("NOT_FOUND", "Survey not found");
  const allTargets = await getTargets(opts.orgId);
  const targets = allTargets.filter((t) => opts.targetIds.includes(t.id));
  if (targets.length === 0) throw new SurveyError("BAD_REQUEST", "No recipients selected.");
  const org = await getOrgById(opts.orgId);
  const base = (process.env.VITE_APP_URL ?? "https://phishsimai.com").replace(/\/+$/, "");
  const { nanoid } = await import("nanoid");
  const { sendOrgSms } = await import("../sms/dispatch");
  const db = await getDb();
  if (db) await ensureTier2Tables();
  const tr = survey.language === "tr";
  let sent = 0; const rejected: string[] = [];
  for (const target of targets) {
    if (!target.phone) { rejected.push(`${target.email} (no_phone)`); continue; }
    const token = nanoid(32);
    const link = `${base}/survey/${token}`;
    const message = tr
      ? `${org?.name ?? ""} güvenlik farkındalığı anketi: ${survey.title}. Katılmak için: ${link}`
      : `${org?.name ?? ""} security-awareness survey: ${survey.title}. Take part: ${link}`;
    const res = await sendOrgSms({
      orgId: opts.orgId, recipientEmail: target.email, phone: target.phone, message,
      targetActive: target.isActive, context: `survey_sms:survey:${opts.surveyId} target:${target.id}`,
      opts: { messageType: "bilgilendirme" },
    });
    if (!res.ok) { rejected.push(`${target.email} (${res.errorKind ?? "send_failed"})`); continue; }
    if (db) await db.execute(sql`INSERT INTO survey_recipients ("surveyId","orgId","targetId","token","sentAt") VALUES (${opts.surveyId}, ${opts.orgId}, ${target.id}, ${token}, now())`);
    sent++;
  }
  if (sent > 0) await updateSurvey(opts.surveyId, opts.orgId, { status: "active" });
  return { sent, rejected: rejected.length, rejectedDetail: rejected.slice(0, 10), message: `${sent} SMS sent${rejected.length ? `, ${rejected.length} blocked/failed` : ""}.` };
}

export function surveyInviteHtml(opts: { orgName: string; title: string; link: string; language: "en" | "tr"; anonymous: boolean }): string {
  const tr = opts.language === "tr";
  const anon = opts.anonymous ? (tr ? "Yanıtlarınız anonimdir." : "Your responses are anonymous.") : "";
  const body = tr
    ? `Merhaba,<br><br><strong>${escapeHtml(opts.orgName)}</strong> güvenlik farkındalığı anketine katılmanız rica olunur: <strong>${escapeHtml(opts.title)}</strong>. ${anon}<br><br>Anket birkaç dakika sürer.`
    : `Hello,<br><br>Please take the <strong>${escapeHtml(opts.orgName)}</strong> security-awareness survey: <strong>${escapeHtml(opts.title)}</strong>. ${anon}<br><br>It takes just a few minutes.`;
  const cta = tr ? "Anketi doldur" : "Take the survey";
  return `<div style="font-family:-apple-system,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#e2e8f0;border-radius:12px;overflow:hidden"><div style="padding:28px 32px;border-bottom:1px solid #1e293b"><h1 style="margin:0;font-size:20px;color:#fff;font-weight:700">${escapeHtml(opts.title)}</h1></div><div style="padding:32px;font-size:15px;line-height:1.7"><p style="margin:0 0 24px">${body}</p><a href="${opts.link}" style="display:inline-block;background:#6366f1;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">${cta}</a></div></div>`;
}

function escapeHtml(s: string): string { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

/** Record a response. For an anonymous survey the person↔answer link is NEVER written. */
export async function recordSurveyResponse(token: string, answers: Record<string, string | string[] | number>): Promise<{ ok: boolean; alreadyResponded?: boolean }> {
  const bundle = await getSurveyByToken(token);
  if (!bundle) return { ok: false };
  const { survey, recipient } = bundle;
  if (survey.status === "closed") return { ok: false };
  const db = await getDb(); if (!db) return { ok: false };
  await ensureTier2Tables();
  if (!survey.anonymous && recipient.respondedAt) return { ok: true, alreadyResponded: true };
  // Keep only answers to known questions; never store anything else.
  const known = new Set((survey.questions ?? []).map((q) => q.id));
  const clean: Record<string, string | string[] | number> = {};
  for (const [k, v] of Object.entries(answers)) if (known.has(k)) clean[k] = v;
  await db.execute(sql`
    INSERT INTO survey_responses ("surveyId","orgId","recipientId","answers")
    VALUES (${survey.id}, ${survey.orgId}, ${survey.anonymous ? null : recipient.id}, ${JSON.stringify(clean)}::jsonb)
  `);
  if (!survey.anonymous) await db.execute(sql`UPDATE survey_recipients SET "respondedAt" = now() WHERE id = ${recipient.id}`);
  return { ok: true };
}

export type SurveyReport = {
  survey: Survey;
  invited: number;
  responded: number;        // anonymous: total responses; non-anonymous: distinct recipients
  anonymous: boolean;
  distribution: QuestionDistribution[];
  // non-anonymous only: who responded / who hasn't (names resolved by caller)
  recipients: { targetId: number; respondedAt: string | null }[];
};

export async function getSurveyReport(surveyId: number, orgId: number): Promise<SurveyReport | null> {
  const survey = await getSurveyById(surveyId, orgId);
  if (!survey) return null;
  const db = await getDb();
  if (!db) return { survey, invited: 0, responded: 0, anonymous: survey.anonymous, distribution: computeDistribution(survey.questions ?? [], []), recipients: [] };
  await ensureTier2Tables();
  const recips = rows<SurveyRecipient>(await db.execute(sql`SELECT * FROM survey_recipients WHERE "surveyId" = ${surveyId} AND "orgId" = ${orgId}`));
  const resps = rows<{ answers: Record<string, string | string[] | number> }>(await db.execute(sql`SELECT answers FROM survey_responses WHERE "surveyId" = ${surveyId} AND "orgId" = ${orgId}`));
  const distribution = computeDistribution(survey.questions ?? [], resps);
  const responded = survey.anonymous ? resps.length : recips.filter((r) => r.respondedAt).length;
  return {
    survey, invited: recips.length, responded, anonymous: survey.anonymous, distribution,
    recipients: survey.anonymous ? [] : recips.map((r) => ({ targetId: r.targetId, respondedAt: r.respondedAt as any })),
  };
}
