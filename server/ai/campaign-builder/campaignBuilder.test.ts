import { describe, it, expect, vi, beforeEach } from "vitest";

// Control the LLM reply per test without a live provider.
const h = vi.hoisted(() => ({ reply: "" }));
vi.mock("../../os/llmChat", () => ({
  llmComplete: vi.fn(async () => ({ text: h.reply, provider: "cerebras", model: "zai-glm-4.7" })),
}));

import { buildCampaign } from "./campaignBuilder";
import { RealBrandViolation } from "../_core/guardrails";
import type { CoreAiContext } from "../_core/context";

const ctxEn: CoreAiContext = { language: "en", orgName: "Acme Co" };
const ctxTr: CoreAiContext = { language: "tr", orgName: "Acme A.Ş." };

const cleanLookalike = JSON.stringify({
  name: "Payroll Update Drill",
  lookalikeBrand: "CloudNota",
  lookalikeDomain: "cloudnota-secure.com",
  attackType: "credential_harvest",
  difficulty: "medium",
  emailSenderName: "CloudNota IT",
  emailSubject: "Action required: verify your CloudNota account",
  emailHtml: "<html><body><a href='#'>Verify now</a></body></html>",
  landingPageHtml: "<html><body><form>login</form></body></html>",
});

beforeEach(() => { h.reply = ""; });

describe("buildCampaign (PS-AI-CORE-02)", () => {
  it("returns a complete bilingual-capable campaign from a clean lookalike reply", async () => {
    h.reply = cleanLookalike;
    const built = await buildCampaign({ sentence: "payroll phishing drill", context: ctxEn });
    expect(built.emailSubject).toContain("CloudNota");
    expect(built.landingPageHtml).toContain("form");
    expect(built.difficulty).toBe("medium");
    expect(built.meta.language).toBe("en");
  });

  it("REJECTS a reply that slips in a real brand (guardrail)", async () => {
    h.reply = JSON.stringify({
      ...JSON.parse(cleanLookalike),
      emailSubject: "Your Microsoft 365 account is locked",
    });
    await expect(buildCampaign({ sentence: "drill", context: ctxEn })).rejects.toBeInstanceOf(RealBrandViolation);
  });

  it("throws on an incomplete template (missing landing page)", async () => {
    const partial = JSON.parse(cleanLookalike);
    delete partial.landingPageHtml;
    h.reply = JSON.stringify(partial);
    await expect(buildCampaign({ sentence: "drill", context: ctxEn })).rejects.toThrow(/incomplete/i);
  });

  it("includes SMS only when requested", async () => {
    h.reply = JSON.stringify({ ...JSON.parse(cleanLookalike), sms: "CloudNota: verify at cloudnota-secure.com" });
    const withSms = await buildCampaign({ sentence: "drill", context: ctxTr, includeSms: true });
    expect(withSms.sms).toBeTruthy();
    const withoutSms = await buildCampaign({ sentence: "drill", context: ctxTr });
    expect(withoutSms.sms).toBeUndefined();
  });

  it("tolerates markdown-fenced JSON", async () => {
    h.reply = "```json\n" + cleanLookalike + "\n```";
    const built = await buildCampaign({ sentence: "drill", context: ctxEn });
    expect(built.lookalikeBrand).toBe("CloudNota");
  });
});
