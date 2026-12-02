import { describe, expect, it } from "vitest";
import {
  base32Encode,
  base32Decode,
  generateTotpSecret,
  totpCode,
  verifyTotp,
  otpauthUri,
  generateRecoveryCodes,
  normalizeRecoveryCode,
} from "./totp";

describe("PS-TIER3-2FA-01 — base32 (RFC 4648)", () => {
  it("round-trips arbitrary bytes", () => {
    for (const s of ["", "f", "fo", "foo", "foob", "fooba", "foobar"]) {
      const buf = Buffer.from(s, "utf8");
      expect(base32Decode(base32Encode(buf)).toString("utf8")).toBe(s);
    }
  });
  it("matches known RFC 4648 vectors", () => {
    expect(base32Encode(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
    expect(base32Encode(Buffer.from("foo"))).toBe("MZXW6");
  });
  it("decode ignores spaces, padding and case", () => {
    expect(base32Decode("mz xw6 ===").toString("utf8")).toBe(base32Decode("MZXW6").toString("utf8"));
  });
});

describe("PS-TIER3-2FA-01 — TOTP (RFC 6238 vectors, SHA-1)", () => {
  // RFC 6238 Appendix B uses the ASCII seed "12345678901234567890" (20 bytes).
  const seed = base32Encode(Buffer.from("12345678901234567890", "ascii"));
  // The RFC's 8-digit vectors; we validate the low 6 digits our implementation returns.
  const cases: Array<[number, string]> = [
    [59, "94287082"],
    [1111111109, "07081804"],
    [1111111111, "14050471"],
    [1234567890, "89005924"],
    [2000000000, "69279037"],
  ];
  for (const [unixSec, eightDigits] of cases) {
    it(`t=${unixSec} → ${eightDigits.slice(-6)}`, () => {
      expect(totpCode(seed, unixSec * 1000)).toBe(eightDigits.slice(-6));
    });
  }
});

describe("PS-TIER3-2FA-01 — verifyTotp", () => {
  const secret = generateTotpSecret();
  it("accepts the current code", () => {
    const now = Date.now();
    expect(verifyTotp(secret, totpCode(secret, now), now)).toBe(true);
  });
  it("accepts a code from the previous step (±1 window)", () => {
    const now = Date.now();
    const prev = totpCode(secret, now - 30_000);
    expect(verifyTotp(secret, prev, now, 1)).toBe(true);
  });
  it("rejects a code two steps away", () => {
    const now = Date.now();
    const old = totpCode(secret, now - 90_000);
    expect(verifyTotp(secret, old, now, 1)).toBe(false);
  });
  it("rejects malformed input", () => {
    expect(verifyTotp(secret, "12345")).toBe(false);
    expect(verifyTotp(secret, "abcdef")).toBe(false);
    expect(verifyTotp(secret, "")).toBe(false);
  });
});

describe("PS-TIER3-2FA-01 — otpauth + recovery codes", () => {
  it("builds a valid otpauth URI with issuer and secret", () => {
    const uri = otpauthUri({ secret: "ABC234", account: "kaan@example.com", issuer: "PhishSim AI" });
    expect(uri.startsWith("otpauth://totp/")).toBe(true);
    expect(uri).toContain("secret=ABC234");
    expect(uri).toContain("issuer=PhishSim+AI");
  });
  it("generates unique, formatted recovery codes", () => {
    const codes = generateRecoveryCodes(10);
    expect(codes.length).toBe(10);
    expect(new Set(codes).size).toBe(10);
    for (const c of codes) expect(c).toMatch(/^[A-Z2-7]{5}-[A-Z2-7]{5}$/);
  });
  it("normalizes recovery codes (strip dashes/space, upper)", () => {
    expect(normalizeRecoveryCode("ab cd-e")).toBe("ABCDE");
  });
});
