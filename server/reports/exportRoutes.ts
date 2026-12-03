// PS-TIER3 — HTTP routes for the training certificate (print-to-PDF HTML) and report exports
// (CSV / XLSX / PDF) on the customer-facing reports. Session-authed (same cookie as the app) and
// org-scoped via getOrgMember, so a token/link can only read the caller's own org.
import type { Express, Request, Response } from "express";
import { sdk } from "../_core/sdk";
import { getOrgMember, getOrgById, getCampaigns, getCampaignById, getCampaignResults, getTargets } from "../db";
import { getCertificate, buildCertificateHtml } from "./certificate";
import { toCsv, toXlsx, buildTableReportHtml } from "./exporters";
import { gradeFromRisk } from "../lib/grading";

async function requireMember(req: Request, res: Response, orgId: number): Promise<boolean> {
  try {
    const user = await sdk.authenticateRequest(req);
    const member = await getOrgMember(orgId, user.id);
    if (!member) { res.status(403).send("Forbidden"); return false; }
    return true;
  } catch {
    res.status(401).send("Please sign in again.");
    return false;
  }
}

function lang(req: Request): "en" | "tr" { return String(req.query.lang) === "en" ? "en" : "tr"; }

function sendExport(res: Response, format: string, filename: string, headers: string[], rows: (string | number | null | undefined)[][], htmlOpts: { title: string; orgName: string; language: "en" | "tr" }) {
  if (format === "csv") {
    res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}.csv"`, "Cache-Control": "no-store" }).send(toCsv(headers, rows));
  } else if (format === "xlsx") {
    const buf = toXlsx(htmlOpts.title.slice(0, 31), headers, rows);
    res.set({ "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${filename}.xlsx"`, "Cache-Control": "no-store" }).send(buf);
  } else {
    // pdf → print-ready HTML (browser Save-as-PDF). Turkish-safe.
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).send(buildTableReportHtml({ ...htmlOpts, headers, rows }));
  }
}

export function registerExportRoutes(app: Express): void {
  // ── Certificate (print-to-PDF HTML) ──
  app.get("/api/cert/:certId", async (req, res) => {
    const orgId = Number(req.query.orgId);
    if (!Number.isInteger(orgId)) { res.status(400).send("orgId required"); return; }
    if (!(await requireMember(req, res, orgId))) return;
    const cert = await getCertificate(orgId, req.params.certId);
    if (!cert) { res.status(404).send("Certificate not found"); return; }
    const org = await getOrgById(orgId);
    // PS-MSP-WL-01: white-label the cert under this client's brand (per-client → MSP → vendor).
    // An explicit ?idare= still overrides the issuer name (the İdare/institution on the cert).
    const { resolveOrgBrand } = await import("./brand");
    const brand = await resolveOrgBrand(orgId);
    res.set({ "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" })
      .send(buildCertificateHtml(cert, {
        orgName: org?.name ?? "",
        idareName: typeof req.query.idare === "string" ? req.query.idare : null,
        logoUrl: brand.logoUrl ?? org?.logoUrl ?? null,
        brandName: brand.isDefault ? null : brand.brandName,
      }));
  });

  // ── Campaign report export (one campaign, per-target outcomes) ──
  app.get("/api/reports/campaign/:campaignId", async (req, res) => {
    const orgId = Number(req.query.orgId);
    const campaignId = Number(req.params.campaignId);
    const format = String(req.query.format || "csv");
    if (!Number.isInteger(orgId) || !Number.isInteger(campaignId)) { res.status(400).send("orgId + campaignId required"); return; }
    if (!(await requireMember(req, res, orgId))) return;
    const l = lang(req);
    const campaign = await getCampaignById(campaignId, orgId);
    const org = await getOrgById(orgId);
    const results = await getCampaignResults(campaignId, orgId);
    const targets = await getTargets(orgId);
    const nameById = new Map(targets.map((t) => [t.id, `${t.firstName} ${t.lastName}`.trim()]));
    const emailById = new Map(targets.map((t) => [t.id, t.email]));
    const fmtTs = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 16).replace("T", " ") : "");
    const headers = l === "tr"
      ? ["Çalışan", "E-posta", "Gönderildi", "Açıldı", "Tıklandı", "Gönderim", "Raporlandı", "Eğitim"]
      : ["Employee", "Email", "Sent", "Opened", "Clicked", "Submitted", "Reported", "Training"];
    const rows = results.map((r) => [
      nameById.get(r.targetId) ?? `#${r.targetId}`, emailById.get(r.targetId) ?? "",
      fmtTs(r.emailSentAt), fmtTs(r.emailOpenedAt), fmtTs(r.linkClickedAt),
      fmtTs(r.credentialSubmittedAt), fmtTs(r.reportedAt), fmtTs(r.trainingCompletedAt),
    ]);
    const title = (l === "tr" ? "Kampanya Raporu: " : "Campaign Report: ") + (campaign?.name ?? `#${campaignId}`);
    sendExport(res, format, `campaign-${campaignId}`, headers, rows, { title, orgName: org?.name ?? "", language: l });
  });

  // ── Analytics report export (per-campaign summary + A–F grade) ──
  app.get("/api/reports/analytics", async (req, res) => {
    const orgId = Number(req.query.orgId);
    const format = String(req.query.format || "csv");
    if (!Number.isInteger(orgId)) { res.status(400).send("orgId required"); return; }
    if (!(await requireMember(req, res, orgId))) return;
    const l = lang(req);
    const org = await getOrgById(orgId);
    const campaigns = await getCampaigns(orgId);
    const headers = l === "tr"
      ? ["Kampanya", "Tarih", "Alıcı", "Açılma %", "Tıklama %", "Gönderim %", "Rapor %", "Not"]
      : ["Campaign", "Date", "Recipients", "Open %", "Click %", "Submit %", "Report %", "Grade"];
    const rows = await Promise.all(campaigns.map(async (c) => {
      const results = await getCampaignResults(c.id, orgId);
      const sent = results.filter((r) => r.emailSentAt).length || results.length;
      const pct = (n: number) => (sent > 0 ? Math.round((n / sent) * 100) : 0);
      const clickRate = pct(results.filter((r) => r.linkClickedAt).length);
      return [
        c.name, c.createdAt ? new Date(c.createdAt).toISOString().slice(0, 10) : "", results.length,
        pct(results.filter((r) => r.emailOpenedAt).length), clickRate,
        pct(results.filter((r) => r.credentialSubmittedAt).length), pct(results.filter((r) => r.reportedAt).length),
        gradeFromRisk(clickRate), // program grade: lower click rate → better grade
      ];
    }));
    const title = l === "tr" ? "Analitik Raporu" : "Analytics Report";
    sendExport(res, format, `analytics-org-${orgId}`, headers, rows, { title, orgName: org?.name ?? "", language: l });
  });
}
