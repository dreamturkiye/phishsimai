import { afterAll, beforeAll, describe, expect, it } from "vitest";

// secretBox reads the key from env at call time, so set a test key before importing/using it.
const PREV = process.env.JWT_SECRET;
beforeAll(() => { process.env.JWT_SECRET = "test-secret-key-at-least-16-chars-long"; });
afterAll(() => { process.env.JWT_SECRET = PREV; });

describe("PS-TIER3-2FA-01 — secretBox (AES-256-GCM at rest)", () => {
  it("round-trips a secret", async () => {
    const { encryptSecret, decryptSecret } = await import("./secretBox");
    const plain = "JBSWY3DPEHPK3PXP";
    const blob = encryptSecret(plain);
    expect(blob.startsWith("v1.")).toBe(true);
    expect(blob).not.toContain(plain); // never stored in the clear
    expect(decryptSecret(blob)).toBe(plain);
  });
  it("produces a different ciphertext each time (random IV) but decrypts identically", async () => {
    const { encryptSecret, decryptSecret } = await import("./secretBox");
    const a = encryptSecret("same");
    const b = encryptSecret("same");
    expect(a).not.toBe(b);
    expect(decryptSecret(a)).toBe("same");
    expect(decryptSecret(b)).toBe("same");
  });
  it("detects tampering (GCM auth tag)", async () => {
    const { encryptSecret, decryptSecret } = await import("./secretBox");
    const blob = encryptSecret("secret");
    const parts = blob.split(".");
    // Flip a byte in the ciphertext.
    const ct = Buffer.from(parts[3], "base64url");
    ct[0] ^= 0xff;
    parts[3] = ct.toString("base64url");
    expect(() => decryptSecret(parts.join("."))).toThrow();
  });
  it("reports key configured when JWT_SECRET is set", async () => {
    const { twoFactorKeyConfigured } = await import("./secretBox");
    expect(twoFactorKeyConfigured()).toBe(true);
  });
});

describe("PS-TIER3 — opaque token hashing (recovery codes + API tokens)", () => {
  it("hash is deterministic and matches via constant-time compare", async () => {
    const { hashOpaqueToken, opaqueTokenMatches } = await import("./secretBox");
    const h = hashOpaqueToken("psk_abc123");
    expect(h).toBe(hashOpaqueToken("psk_abc123"));
    expect(h).not.toContain("psk_abc123");
    expect(opaqueTokenMatches("psk_abc123", h)).toBe(true);
    expect(opaqueTokenMatches("psk_wrong", h)).toBe(false);
  });
});
