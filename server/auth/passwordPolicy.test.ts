import { describe, expect, it } from "vitest";
import {
  validatePassword,
  passwordExpired,
  describeReasons,
  DEFAULT_PASSWORD_POLICY,
  type PasswordPolicy,
} from "./passwordPolicy";

const strict: PasswordPolicy = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSymbol: true,
  expiryDays: 90,
};

describe("PS-TIER3-PWPOLICY-01 — validatePassword", () => {
  it("baseline accepts an 8-char password", () => {
    expect(validatePassword("hunter22", DEFAULT_PASSWORD_POLICY).ok).toBe(true);
    expect(validatePassword("short", DEFAULT_PASSWORD_POLICY)).toEqual({ ok: false, reasons: ["too_short"] });
  });
  it("strict policy enforces every rule and reports every miss", () => {
    const v = validatePassword("abc", strict);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.reasons.sort()).toEqual(["need_number", "need_symbol", "need_uppercase", "too_short"].sort());
  });
  it("strict policy accepts a compliant password", () => {
    expect(validatePassword("Abcdef123!xyz", strict).ok).toBe(true);
  });
  it("Turkish uppercase/lowercase count toward complexity", () => {
    // 'Ş' is uppercase, 'ş' lowercase, '2' number, '!' symbol, length ≥ 12.
    expect(validatePassword("Şifreşifre2!", strict).ok).toBe(true);
  });
});

describe("PS-TIER3-PWPOLICY-01 — expiry", () => {
  it("never expires when expiryDays = 0", () => {
    const old = new Date(Date.now() - 1000 * 24 * 60 * 60 * 1000);
    expect(passwordExpired(old, DEFAULT_PASSWORD_POLICY)).toBe(false);
  });
  it("expires after the window", () => {
    const old = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000);
    const fresh = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    expect(passwordExpired(old, strict)).toBe(true);
    expect(passwordExpired(fresh, strict)).toBe(false);
  });
  it("unknown change time never forces a lockout", () => {
    expect(passwordExpired(null, strict)).toBe(false);
  });
});

describe("PS-TIER3-PWPOLICY-01 — bilingual messages", () => {
  it("renders EN and TR reason sentences with the min length", () => {
    const en = describeReasons(["too_short", "need_symbol"], strict, "en");
    const tr = describeReasons(["too_short", "need_symbol"], strict, "tr");
    expect(en).toContain("12");
    expect(en).toMatch(/Password must/);
    expect(tr).toContain("12");
    expect(tr).toMatch(/Parola/);
    // Turkish characters correct.
    expect(tr).toContain("simge");
  });
});
