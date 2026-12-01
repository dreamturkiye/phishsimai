// PS-AI-CORE-01 — insurance-ready EVIDENCE export.
//
// IMPORTANT WORDING RULE: this is an EVIDENCE record of simulation activity and
// measured human-risk, for an insurer or auditor to review. It is NOT a
// certification and must NEVER claim the organization is "certified", "compliant",
// or "insured". We state only what we measured. (Compliance CERTIFICATES are a
// separate, explicitly-scoped product surface; this is not that.)
//
// Output is a self-contained, print-ready HTML document (UTF-8), so Turkish renders
// natively (İ ş ğ ç ö ü). Save-as-PDF from the browser/print dialog produces the
// PDF artifact. A native binary-PDF renderer with an embedded Turkish-capable font
// is tracked as a follow-up in docs/OPEN-COMMITMENTS.md (PS-AI-CORE).
import type { UserRiskProfile } from "../../../drizzle/aiSchema";
import type { AiLanguage } from "../_core/context";

export interface EvidenceOrgAnalytics {
  total: number; sent: number; opened: number; clicked: number; submitted: number; reported: number;
}

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

interface EvidenceInput {
  orgName: string;
  language: AiLanguage;
  analytics: EvidenceOrgAnalytics;
  profiles: Array<Pick<UserRiskProfile, "targetId" | "riskScore" | "predictedClickProbability" | "rationale">>;
  targetNames?: Record<number, string>; // optional targetId -> display name
  generatedAt?: Date;
}

export function buildRiskEvidenceHtml(input: EvidenceInput): string {
  const tr = input.language === "tr";
  const now = input.generatedAt ?? new Date();
  const a = input.analytics;
  const top = [...input.profiles].sort((x, y) => y.riskScore - x.riskScore).slice(0, 25);
  const avg = input.profiles.length
    ? Math.round(input.profiles.reduce((s, p) => s + p.riskScore, 0) / input.profiles.length)
    : null;

  const t = tr
    ? {
        docTitle: "Güvenlik Farkındalığı — Kanıt Raporu",
        heading: "İnsan Riski Kanıt Raporu",
        org: "Kurum",
        generated: "Oluşturulma",
        disclaimerTitle: "Önemli Not",
        disclaimer:
          "Bu belge, yürütülen phishing simülasyonlarının ve ölçülen insan-riski verilerinin bir KANIT kaydıdır. " +
          "Bir SERTİFİKA değildir; kurumun 'sertifikalı', 'uyumlu' veya 'sigortalanmış' olduğunu iddia etmez. " +
          "Yalnızca ölçülen veriler raporlanır.",
        summary: "Program Özeti",
        metricSent: "Gönderilen simülasyon", metricOpened: "Açılma", metricClicked: "Tıklama",
        metricSubmitted: "Kimlik gönderimi", metricReported: "Raporlanan", metricAvg: "Ortalama risk skoru",
        topTitle: "En Yüksek Riskli Çalışanlar (ilk 25)",
        colTarget: "Çalışan", colScore: "Risk Skoru (0–100)", colProb: "Tahmini Tıklama Olasılığı", colWhy: "Gerekçe",
        noData: "Henüz simülasyon verisi yok.",
        footer: "PhishSim AI tarafından otomatik olarak üretilmiştir. Yalnızca ölçülen aktivite verilerini içerir.",
      }
    : {
        docTitle: "Security Awareness — Evidence Report",
        heading: "Human Risk Evidence Report",
        org: "Organization",
        generated: "Generated",
        disclaimerTitle: "Important Notice",
        disclaimer:
          "This document is an EVIDENCE record of the phishing simulations run and the human-risk data measured. " +
          "It is NOT a certification and does not claim the organization is 'certified', 'compliant', or 'insured'. " +
          "Only measured data is reported.",
        summary: "Program Summary",
        metricSent: "Simulations sent", metricOpened: "Opened", metricClicked: "Clicked",
        metricSubmitted: "Credential submits", metricReported: "Reported", metricAvg: "Average risk score",
        topTitle: "Highest-Risk Employees (top 25)",
        colTarget: "Employee", colScore: "Risk Score (0–100)", colProb: "Predicted Click Probability", colWhy: "Rationale",
        noData: "No simulation data yet.",
        footer: "Generated automatically by PhishSim AI. Contains only measured activity data.",
      };

  const rows = top.length
    ? top
        .map((p) => {
          const name = input.targetNames?.[p.targetId] ?? `#${p.targetId}`;
          const why = Array.isArray(p.rationale) ? p.rationale.join(" ") : "";
          return `<tr>
            <td>${esc(name)}</td>
            <td class="num">${esc(Math.round(p.riskScore))}</td>
            <td class="num">${esc(Math.round((p.predictedClickProbability ?? 0) * 100))}%</td>
            <td>${esc(why)}</td>
          </tr>`;
        })
        .join("\n")
    : `<tr><td colspan="4">${t.noData}</td></tr>`;

  const metric = (label: string, value: string) =>
    `<div class="metric"><div class="mv">${esc(value)}</div><div class="ml">${esc(label)}</div></div>`;

  return `<!DOCTYPE html>
<html lang="${tr ? "tr" : "en"}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(t.docTitle)} — ${esc(input.orgName)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a;
         background: #f8fafc; margin: 0; padding: 32px; }
  .doc { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px;
         padding: 40px; }
  h1 { font-size: 24px; margin: 0 0 4px; }
  .meta { color: #475569; font-size: 13px; margin-bottom: 20px; }
  .notice { background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 16px; margin: 18px 0; }
  .notice b { display: block; margin-bottom: 4px; color: #92400e; }
  .notice p { margin: 0; font-size: 13px; color: #78350f; }
  h2 { font-size: 16px; margin: 26px 0 12px; border-bottom: 2px solid #0ea5e9; padding-bottom: 6px; }
  .metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .metric { background: #f1f5f9; border-radius: 10px; padding: 14px; text-align: center; }
  .mv { font-size: 22px; font-weight: 700; color: #0f172a; }
  .ml { font-size: 12px; color: #64748b; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { background: #f8fafc; color: #334155; font-weight: 600; }
  td.num, th.num { text-align: right; }
  .footer { margin-top: 28px; font-size: 11px; color: #94a3b8; }
  @media print { body { background: #fff; padding: 0; } .doc { border: none; } }
</style>
</head>
<body>
  <div class="doc">
    <h1>${esc(t.heading)}</h1>
    <div class="meta">${esc(t.org)}: <b>${esc(input.orgName)}</b> &nbsp;·&nbsp; ${esc(t.generated)}: ${esc(now.toISOString().slice(0, 10))}</div>

    <div class="notice">
      <b>${esc(t.disclaimerTitle)}</b>
      <p>${esc(t.disclaimer)}</p>
    </div>

    <h2>${esc(t.summary)}</h2>
    <div class="metrics">
      ${metric(t.metricSent, String(a.sent))}
      ${metric(t.metricOpened, `${a.opened} (${pct(a.opened, a.sent)}%)`)}
      ${metric(t.metricClicked, `${a.clicked} (${pct(a.clicked, a.sent)}%)`)}
      ${metric(t.metricSubmitted, `${a.submitted} (${pct(a.submitted, a.sent)}%)`)}
      ${metric(t.metricReported, `${a.reported} (${pct(a.reported, a.sent)}%)`)}
      ${metric(t.metricAvg, avg == null ? "—" : String(avg))}
    </div>

    <h2>${esc(t.topTitle)}</h2>
    <table>
      <thead>
        <tr><th>${esc(t.colTarget)}</th><th class="num">${esc(t.colScore)}</th><th class="num">${esc(t.colProb)}</th><th>${esc(t.colWhy)}</th></tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>

    <div class="footer">${esc(t.footer)}</div>
  </div>
</body>
</html>`;
}
