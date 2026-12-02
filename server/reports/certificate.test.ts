import { describe, expect, it } from "vitest";
import { buildCertificateHtml } from "./certificate";
import type { TrainingCertificate } from "../../drizzle/schema";

function cert(overrides: Partial<TrainingCertificate> = {}): TrainingCertificate {
  return {
    id: 1, orgId: 1, certId: "PS-CERT-ABC12345", targetId: 7, userId: null,
    recipientName: "Ayşe Yıldırım", moduleId: 3, moduleTitle: "Oltalama Farkındalığı",
    score: 92, grade: "A", language: "tr", issuedByUserId: 2, issuedAt: new Date("2026-12-02T10:00:00Z"),
    ...overrides,
  } as TrainingCertificate;
}

describe("PS-TIER3-CERT-01 — certificate HTML (Turkish-safe print-to-PDF)", () => {
  it("renders Turkish characters natively (İ ş ğ ç ö ü), not broken glyphs", () => {
    const html = buildCertificateHtml(cert(), { orgName: "Örnek Şirketi" });
    expect(html).toContain('<meta charset="utf-8" />');
    expect(html).toContain('lang="tr"');
    expect(html).toContain("Ayşe Yıldırım");
    expect(html).toContain("Oltalama Farkındalığı");
    expect(html).toContain("Katılım ve Başarı Sertifikası");
    // No mojibake / HTML-entity-encoded Turkish letters.
    expect(html).not.toMatch(/Ã|Ä|â€/);
  });
  it("shows the score, A–F grade badge and certificate id", () => {
    const html = buildCertificateHtml(cert({ score: 73, grade: "C" }), { orgName: "Acme" });
    expect(html).toContain("73");
    expect(html).toContain(">C<");
    expect(html).toContain("PS-CERT-ABC12345");
  });
  it("uses the İdare name when provided, else the org name", () => {
    expect(buildCertificateHtml(cert(), { orgName: "Acme", idareName: "T.C. Örnek Bakanlığı" })).toContain("T.C. Örnek Bakanlığı");
    expect(buildCertificateHtml(cert(), { orgName: "Acme" })).toContain("Acme");
  });
  it("renders an English certificate when language=en", () => {
    const html = buildCertificateHtml(cert({ language: "en", recipientName: "Jane Doe", moduleTitle: "Phishing Awareness" }), { orgName: "Acme" });
    expect(html).toContain("Certificate of Completion");
    expect(html).toContain("Jane Doe");
  });
  it("has a print stylesheet", () => {
    expect(buildCertificateHtml(cert(), { orgName: "Acme" })).toContain("@media print");
  });
});
