import { describe, it, expect } from "vitest";
import { buildRiskEvidenceHtml } from "./evidenceExport";

const analytics = { total: 20, sent: 20, opened: 12, clicked: 6, submitted: 2, reported: 4 };
const profiles = [
  { targetId: 1, riskScore: 88, predictedClickProbability: 0.7, rationale: ["Elevated credential-submit rate."] },
  { targetId: 2, riskScore: 30, predictedClickProbability: 0.2, rationale: ["Low-risk behavior."] },
];

describe("buildRiskEvidenceHtml (PS-AI-CORE-01 — evidence, NOT certification)", () => {
  it("EN: calls itself EVIDENCE and explicitly disclaims certification", () => {
    const html = buildRiskEvidenceHtml({ orgName: "Acme Co", language: "en", analytics, profiles });
    expect(html).toMatch(/Evidence Report/);
    expect(html).toMatch(/NOT a certification/i);
    // It must never assert the org IS certified/compliant/insured.
    expect(html).not.toMatch(/\bis certified\b/i);
    expect(html).not.toMatch(/\bcertificate of compliance\b/i);
  });

  it("TR: native Turkish, says it is NOT a certificate (SERTİFİKA değildir)", () => {
    const html = buildRiskEvidenceHtml({ orgName: "Acme A.Ş.", language: "tr", analytics, profiles });
    expect(html).toMatch(/Kanıt/);
    expect(html).toMatch(/SERTİFİKA değildir/);
    expect(html).toMatch(/[çğıöşü]/);
  });

  it("escapes HTML in untrusted org/target names", () => {
    const html = buildRiskEvidenceHtml({
      orgName: "<script>x</script>",
      language: "en",
      analytics,
      profiles,
      targetNames: { 1: "<b>Bad</b>" },
    });
    expect(html).not.toContain("<script>x</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("ranks highest-risk targets first and shows a predicted click probability", () => {
    const html = buildRiskEvidenceHtml({ orgName: "Acme", language: "en", analytics, profiles });
    // Highest-risk target's rationale appears before the low-risk one's (unique marker strings).
    expect(html.indexOf("Elevated credential-submit rate.")).toBeGreaterThanOrEqual(0);
    expect(html.indexOf("Elevated credential-submit rate.")).toBeLessThan(html.indexOf("Low-risk behavior."));
    expect(html).toMatch(/70%/);
  });
});
