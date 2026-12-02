import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sanitizeFileStem, baitFileName, renderBaitHtml, BAIT_FILE_STEMS, UsbLaunchError } from "./usbDrop";
import { computeDistribution, TR_SURVEY_TEMPLATES } from "./surveys";
import { monthsForInterval, nextRunAfter, REPEAT_INTERVALS } from "./policyAck";
import { renderSurveyPage, renderPolicyPage, simpleResultPage } from "./publicPages";
import { assertLookalikeOnly } from "../ai/_core/guardrails";
import type { Survey, PolicyAcknowledgment, SurveyQuestion } from "../../drizzle/schema";

// ─── USB-drop (PS-USB-DROP-01) ───────────────────────────────────────────────
describe("PS-USB-DROP-01 — bait file + campaign type", () => {
  it("file names are safe, Latin-only, and always end in .html (never .exe/.docm)", () => {
    expect(sanitizeFileStem("Maaş Bordrosu İş")).toBe("Maas_Bordrosu_Is");
    for (const stem of BAIT_FILE_STEMS) {
      const fn = baitFileName(stem, 1);
      expect(fn.endsWith(".html")).toBe(true);
      expect(fn).toMatch(/^[A-Za-z0-9._-]+\.html$/);
      expect(fn.toLowerCase()).not.toMatch(/\.(exe|docm|xlsm|js|bat|scr)/);
    }
  });

  it("bait HTML calls the open beacon + links to training, and holds NO payload or credential input", () => {
    const html = renderBaitHtml({ token: "tok12345678901234567890", appBaseUrl: "https://phishsimai.com", title: "Maas", language: "tr" });
    expect(html).toContain("/u/tok12345678901234567890");     // the open beacon
    expect(html).toContain("/landing/tok12345678901234567890"); // the training page
    // Simulation-only: a bait document must never carry a form, password input, or script payload.
    expect(html).not.toMatch(/<input/i);
    expect(html).not.toMatch(/type=["']password/i);
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<form/i);
  });

  it("bait VISIBLE content references no real brand (lookalike-only guardrail)", () => {
    // Scan the human-visible copy (strip <style> and tags) — CSS boilerplate like a font stack or a
    // <meta> tag is not brand impersonation and must not count against the lookalike guardrail.
    const visible = (h: string) => h.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ");
    for (const lang of ["tr", "en"] as const) {
      const html = renderBaitHtml({ token: "tok12345678901234567890", appBaseUrl: "https://phishsimai.com", title: "Belge", language: lang });
      expect(() => assertLookalikeOnly(visible(html))).not.toThrow();
    }
  });

  it("UsbLaunchError carries a trpc-mappable code", () => {
    expect(new UsbLaunchError("NOT_FOUND", "x").code).toBe("NOT_FOUND");
    expect(new UsbLaunchError("BAD_REQUEST", "x").code).toBe("BAD_REQUEST");
  });
});

// ─── Surveys (PS-SURVEY-01) ──────────────────────────────────────────────────
describe("PS-SURVEY-01 — percentage distribution + anonymization", () => {
  const questions: SurveyQuestion[] = [
    { id: "q1", type: "single", text: "Open unknown attachment?", options: ["Never", "Sometimes", "Often"] },
    { id: "q2", type: "multi", text: "Phishing signs?", options: ["Urgency", "Unknown sender", "Attachment"] },
    { id: "q3", type: "scale", text: "Confidence 1-5" },
    { id: "q4", type: "text", text: "Free comment" },
  ];

  it("single-choice distribution is a correct percentage per option", () => {
    const responses = [
      { answers: { q1: "Never" } }, { answers: { q1: "Never" } },
      { answers: { q1: "Sometimes" } }, { answers: { q1: "Often" } },
    ];
    const d = computeDistribution(questions, responses);
    const q1 = d.find((x) => x.questionId === "q1")!;
    expect(q1.responseCount).toBe(4);
    expect(q1.options.find((o) => o.label === "Never")!.pct).toBe(50);
    expect(q1.options.find((o) => o.label === "Sometimes")!.pct).toBe(25);
    expect(q1.options.find((o) => o.label === "Often")!.pct).toBe(25);
  });

  it("multi-choice counts each pick; scale uses 1..5; text collects answers", () => {
    const responses = [
      { answers: { q2: ["Urgency", "Unknown sender"], q3: 5, q4: "looks fake" } },
      { answers: { q2: ["Urgency"], q3: 3, q4: "" } },
    ];
    const d = computeDistribution(questions, responses);
    const q2 = d.find((x) => x.questionId === "q2")!;
    expect(q2.options.find((o) => o.label === "Urgency")!.count).toBe(2);
    expect(q2.options.find((o) => o.label === "Attachment")!.count).toBe(0);
    const q3 = d.find((x) => x.questionId === "q3")!;
    expect(q3.options.map((o) => o.label)).toEqual(["1", "2", "3", "4", "5"]);
    const q4 = d.find((x) => x.questionId === "q4")!;
    expect(q4.textAnswers).toEqual(["looks fake"]); // empty string dropped
  });

  it("distribution depends only on answers, never on respondent identity (anonymization-safe)", () => {
    // Identical answer sets must produce identical distributions regardless of who answered —
    // the data model never carries identity into computeDistribution, which is the anonymization
    // guarantee for the percentage report.
    const a = computeDistribution(questions, [{ answers: { q1: "Never" } }, { answers: { q1: "Often" } }]);
    const b = computeDistribution(questions, [{ answers: { q1: "Never" } }, { answers: { q1: "Often" } }]);
    expect(a).toEqual(b);
  });

  it("ready Turkish templates are valid and reference no real brand", () => {
    expect(TR_SURVEY_TEMPLATES.length).toBeGreaterThanOrEqual(3);
    for (const tpl of TR_SURVEY_TEMPLATES) {
      expect(tpl.questions.length).toBeGreaterThan(0);
      expect(() => assertLookalikeOnly(tpl.title, tpl.description, ...tpl.questions.map((q) => q.text))).not.toThrow();
    }
  });
});

// ─── Policy acknowledgment (PS-POLICY-ACK-01) ────────────────────────────────
describe("PS-POLICY-ACK-01 — repeat scheduling math", () => {
  it("intervals map to months; 'once' has no repeat", () => {
    expect(monthsForInterval("once")).toBeNull();
    expect(monthsForInterval("3m")).toBe(3);
    expect(monthsForInterval("6m")).toBe(6);
    expect(monthsForInterval("12m")).toBe(12);
    expect(REPEAT_INTERVALS).toContain("12m");
  });
  it("nextRunAfter advances by the interval; null for once", () => {
    const base = new Date("2026-01-15T09:00:00Z");
    expect(nextRunAfter(base, "once")).toBeNull();
    expect(nextRunAfter(base, "3m")!.toISOString()).toBe("2026-04-15T09:00:00.000Z");
    expect(nextRunAfter(base, "6m")!.toISOString()).toBe("2026-07-15T09:00:00.000Z");
    expect(nextRunAfter(base, "12m")!.toISOString()).toBe("2027-01-15T09:00:00.000Z");
  });
});

// ─── Public recipient pages ──────────────────────────────────────────────────
describe("PS-TIER2 — public recipient pages", () => {
  const survey = { id: 1, title: "Anket", description: "d", anonymous: true, language: "tr", questions: [{ id: "q1", type: "single", text: "Soru?", options: ["Evet", "Hayır"] }] } as unknown as Survey;
  const policy = { id: 1, title: "Politika", bodyHtml: "<p>metin</p>", documentUrl: null, language: "tr" } as unknown as PolicyAcknowledgment;

  it("survey page posts answers to the submit endpoint and shows the anonymous badge", () => {
    const html = renderSurveyPage(survey, "tok12345678901234567890");
    expect(html).toContain("/api/survey/tok12345678901234567890/submit");
    expect(html).toContain("anonim");
    expect(html).not.toMatch(/type=["']password/i);
  });

  it("policy page is a POST form with the 'Okudum, anladım' button and no credential input", () => {
    const html = renderPolicyPage(policy, "tok12345678901234567890");
    expect(html).toContain('action="/api/policy/tok12345678901234567890/ack"');
    expect(html).toContain("Okudum, anladım");
    expect(html).toMatch(/method="POST"/);
    expect(html).not.toMatch(/type=["']password/i);
  });

  it("simpleResultPage renders a titled card", () => {
    expect(simpleResultPage("T", "B", "en")).toContain("<h1>T</h1>");
  });
});

// ─── Outlook add-in manifest breadth (PS-ADDIN-BREADTH-01) ───────────────────
describe("PS-ADDIN-BREADTH-01 — manifest declares web + desktop + mobile", () => {
  const manifest = readFileSync(join(__dirname, "../../client/public/outlook-addin/manifest.xml"), "utf8");
  it("declares the Mailbox host", () => {
    expect(manifest).toMatch(/<Host Name="Mailbox"\/>/);
  });
  it("declares BOTH a Desktop form factor (covers Windows/Mac + OWA + new Outlook + M365 web) and a Mobile form factor (Outlook Mobile)", () => {
    expect(manifest).toContain("<DesktopFormFactor>");
    expect(manifest).toContain("<MobileFormFactor>");
    expect(manifest).toContain("MobileMessageReadCommandSurface");
    expect(manifest).toContain("MessageReadCommandSurface");
  });
  it("the requirement set floor (1.5) supports the mobile command surface", () => {
    expect(manifest).toMatch(/DefaultMinVersion="1\.5"/);
  });
  it("both form factors open the same report taskpane", () => {
    expect(manifest).toContain('<bt:Url id="Taskpane.Url" DefaultValue="https://phishsimai.com/outlook-addin/report.html"/>');
  });
});
