// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-CERT-01 — training/exam completion certificate.
//
//  Rendered as a self-contained, print-ready HTML document (UTF-8), exactly like the human-risk
//  evidence export (server/ai/risk/evidenceExport.ts) — so Turkish renders natively (İ ş ğ ç ö ü)
//  and "Save as PDF" from the browser/print dialog produces the PDF. We deliberately do NOT use a
//  binary-PDF library: pdfkit's standard fonts break ş/ğ/İ, which is unacceptable for a Turkish
//  government deliverable. The İdare name/logo are optional.
//
//  The A–F grade comes from the single grading source (server/lib/grading.ts).
// ─────────────────────────────────────────────────────────────────────────────
import { randomBytes } from "node:crypto";
import { eq, desc, and } from "drizzle-orm";
import { getDb, getTrainingModuleById, getOrgById } from "../db";
import { trainingCertificates, type TrainingCertificate } from "../../drizzle/schema";
import { gradeFromScore, gradeAccent, gradeLabel, type Grade } from "../lib/grading";

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export interface IssueCertInput {
  orgId: number; moduleId: number; score: number;
  targetId: number | null; userId: number | null;
  recipientName: string; language: "en" | "tr"; issuedByUserId: number;
}

export async function issueCertificate(input: IssueCertInput): Promise<{ certId: string; grade: Grade }> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const module = await getTrainingModuleById(input.moduleId);
  const moduleTitle = module?.title ?? (input.language === "tr" ? "Eğitim modülü" : "Training module");
  const grade = gradeFromScore(input.score);
  const certId = `PS-CERT-${randomBytes(5).toString("hex").toUpperCase()}`;
  await db.insert(trainingCertificates).values({
    orgId: input.orgId, certId, targetId: input.targetId, userId: input.userId,
    recipientName: input.recipientName, moduleId: input.moduleId, moduleTitle,
    score: Math.round(input.score), grade, language: input.language, issuedByUserId: input.issuedByUserId,
  });
  return { certId, grade };
}

export async function listCertificates(orgId: number): Promise<TrainingCertificate[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    return db.select().from(trainingCertificates).where(eq(trainingCertificates.orgId, orgId)).orderBy(desc(trainingCertificates.issuedAt));
  } catch {
    return [];
  }
}

export async function getCertificate(orgId: number, certId: string): Promise<TrainingCertificate | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const [row] = await db.select().from(trainingCertificates).where(and(eq(trainingCertificates.orgId, orgId), eq(trainingCertificates.certId, certId))).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/** Turkish-safe, print-ready certificate HTML. Save-as-PDF from the print dialog produces the PDF. */
export function buildCertificateHtml(cert: TrainingCertificate, opts: { orgName: string; idareName?: string | null; logoUrl?: string | null }): string {
  const tr = cert.language === "tr";
  const grade = cert.grade as Grade;
  const accent = gradeAccent(grade);
  const issuer = (opts.idareName || "").trim() || opts.orgName;
  const d = new Date(cert.issuedAt);
  const dateStr = d.toLocaleDateString(tr ? "tr-TR" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  const t = tr
    ? {
        title: "Katılım ve Başarı Sertifikası", subtitle: "Güvenlik Farkındalığı Eğitimi",
        awardedTo: "Bu sertifika", completedBy: "adlı kişiye",
        completedText: "aşağıdaki eğitimi başarıyla tamamladığı için verilmiştir:",
        scoreLabel: "Puan", gradeLabel: "Not", dateLabel: "Tarih", certLabel: "Sertifika No",
        issuedBy: "Düzenleyen", verify: "Bu sertifika PhishSim AI tarafından otomatik olarak üretilmiştir ve sertifika numarasıyla doğrulanabilir.",
      }
    : {
        title: "Certificate of Completion", subtitle: "Security Awareness Training",
        awardedTo: "This certifies that", completedBy: "",
        completedText: "has successfully completed the following training:",
        scoreLabel: "Score", gradeLabel: "Grade", dateLabel: "Date", certLabel: "Certificate ID",
        issuedBy: "Issued by", verify: "Generated automatically by PhishSim AI; verifiable by its certificate ID.",
      };
  const logo = opts.logoUrl && /^https?:\/\//i.test(opts.logoUrl)
    ? `<img src="${esc(opts.logoUrl)}" alt="" style="max-height:64px;max-width:200px;margin-bottom:12px" />` : "";
  return `<!DOCTYPE html>
<html lang="${tr ? "tr" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(t.title)} — ${esc(cert.recipientName)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", -apple-system, Roboto, Helvetica, Arial, sans-serif; color: #0f172a; background: #eef2f7; margin: 0; padding: 32px; }
  .cert { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 56px 64px; position: relative; }
  .frame { border: 3px double ${accent}; border-radius: 12px; padding: 40px 44px; text-align: center; }
  .logo { }
  h1 { font-size: 30px; margin: 4px 0 2px; letter-spacing: 0.5px; }
  .sub { color: #64748b; font-size: 14px; margin-bottom: 26px; text-transform: uppercase; letter-spacing: 2px; }
  .lead { font-size: 15px; color: #475569; margin: 10px 0 4px; }
  .name { font-size: 30px; font-weight: 800; color: #0f172a; margin: 8px 0; }
  .module { font-size: 19px; font-weight: 600; color: #1e293b; margin: 6px 0 24px; }
  .stats { display: flex; justify-content: center; gap: 36px; margin: 22px 0 10px; }
  .stat { text-align: center; }
  .sv { font-size: 26px; font-weight: 800; }
  .sl { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; }
  .grade { color: ${accent}; }
  .badge { display:inline-block; min-width: 64px; padding: 10px 18px; border-radius: 12px; background: ${accent}1a; color: ${accent}; font-size: 30px; font-weight: 900; }
  .meta { margin-top: 26px; display: flex; justify-content: space-between; font-size: 13px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  .verify { margin-top: 18px; font-size: 11px; color: #94a3b8; text-align: center; }
  @media print { body { background: #fff; padding: 0; } .cert { border: none; } }
</style>
</head>
<body>
  <div class="cert">
    <div class="frame">
      <div class="logo">${logo}</div>
      <h1>${esc(t.title)}</h1>
      <div class="sub">${esc(t.subtitle)}</div>
      <div class="lead">${esc(t.awardedTo)}</div>
      <div class="name">${esc(cert.recipientName)}</div>
      <div class="lead">${esc(t.completedBy)} ${esc(t.completedText)}</div>
      <div class="module">${esc(cert.moduleTitle)}</div>
      <div class="stats">
        <div class="stat"><div class="sv">${esc(cert.score)}<span style="font-size:15px">/100</span></div><div class="sl">${esc(t.scoreLabel)}</div></div>
        <div class="stat"><div class="badge">${esc(cert.grade)}</div><div class="sl">${esc(t.gradeLabel)} · ${esc(gradeLabel(grade, tr ? "tr" : "en"))}</div></div>
      </div>
      <div class="meta">
        <span>${esc(t.issuedBy)}: <b>${esc(issuer)}</b></span>
        <span>${esc(t.dateLabel)}: ${esc(dateStr)}</span>
        <span>${esc(t.certLabel)}: <b>${esc(cert.certId)}</b></span>
      </div>
      <div class="verify">${esc(t.verify)}</div>
    </div>
  </div>
</body>
</html>`;
}
