import { describe, it, expect } from "vitest";
import {
  scanForRealBrands,
  assertLookalikeOnly,
  RealBrandViolation,
  guardrailPromptRules,
  vishingGuardrailRules,
} from "./guardrails";

describe("lookalike-brand guardrail (PS-AI-CORE safety scope)", () => {
  it("flags real global brands", () => {
    expect(scanForRealBrands("Your Microsoft 365 account is locked")).toContain("Microsoft 365");
    expect(scanForRealBrands("Sign in to PayPal to confirm")).toContain("PayPal");
  });

  it("flags real Turkish brands even with Turkish diacritics / case folding", () => {
    expect(scanForRealBrands("İş Bankası hesabınız askıya alındı").length).toBeGreaterThan(0);
    expect(scanForRealBrands("GARANTI BBVA güvenlik uyarısı").length).toBeGreaterThan(0);
    expect(scanForRealBrands("e-Devlet şifreniz").length).toBeGreaterThan(0);
  });

  it("does NOT flag invented lookalike brands", () => {
    expect(scanForRealBrands("Anadolu Finans Birliği hesabınız")).toEqual([]);
    expect(scanForRealBrands("CloudNota invoice is ready at cloudnota-secure.com.tr")).toEqual([]);
  });

  it("does not false-positive a real brand substring inside an ordinary word", () => {
    // "ING" (bank) must not match inside "working" / "meeting".
    expect(scanForRealBrands("We are working on the meeting agenda")).toEqual([]);
  });

  it("assertLookalikeOnly throws RealBrandViolation on a real brand across combined parts", () => {
    expect(() => assertLookalikeOnly("subject", "body mentions Akbank here")).toThrowError(RealBrandViolation);
    expect(() => assertLookalikeOnly("subject", "body about CloudNota only")).not.toThrow();
  });

  it("prompt rules state lookalike-only in both languages", () => {
    expect(guardrailPromptRules("en").toLowerCase()).toContain("lookalike");
    expect(guardrailPromptRules("en")).toMatch(/never use a real/i);
    expect(guardrailPromptRules("tr")).toContain("lookalike");
  });

  it("vishing rules forbid cloning a real person's voice", () => {
    expect(vishingGuardrailRules("en").toLowerCase()).toMatch(/never impersonate.*real|real person/i);
    expect(vishingGuardrailRules("en")).toMatch(/generic synthetic/i);
  });
});
