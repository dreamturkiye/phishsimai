// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-2FA-01 — TOTP (RFC 6238) for admin login, dependency-free.
//
//  WHY NO LIBRARY
//    TOTP is a short, well-specified HMAC construction. Adding an npm dependency for ~60 lines of
//    standard crypto expands the trust surface of a SECURITY product and the install/lockfile. We
//    implement RFC 4648 base32 + RFC 6238 TOTP (SHA-1, 6 digits, 30s step) against Node's crypto,
//    and verify it against the RFC 6238 Appendix B test vectors (server/auth/totp.test.ts).
//
//  SECRET HANDLING
//    The shared secret is 20 random bytes, surfaced to the authenticator app as a base32 string and
//    an otpauth:// URI. At rest it is AES-256-GCM encrypted (server/auth/secretBox.ts) — never stored
//    or logged in plaintext. verifyTotp accepts a ±1 step window to tolerate clock skew.
// ─────────────────────────────────────────────────────────────────────────────
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** RFC 4648 base32 encode (no padding). */
export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

/** RFC 4648 base32 decode. Ignores spaces/padding and is case-insensitive. */
export function base32Decode(input: string): Buffer {
  const clean = input.replace(/=+$/u, "").replace(/\s+/gu, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32 character");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** A fresh 20-byte (160-bit) TOTP secret, base32-encoded for authenticator apps. */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

/** Compute the TOTP code for a given base32 secret at a given unix-ms time. SHA-1, 6 digits, 30s. */
export function totpCode(base32Secret: string, atMs: number = Date.now(), stepSeconds = 30, digits = 6): string {
  const counter = Math.floor(atMs / 1000 / stepSeconds);
  const key = base32Decode(base32Secret);
  const msg = Buffer.alloc(8);
  // 64-bit big-endian counter.
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac("sha1", key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const mod = binary % 10 ** digits;
  return mod.toString().padStart(digits, "0");
}

/**
 * Verify a user-entered code against the secret, accepting a ±`window` step drift (default 1 = ±30s).
 * Constant-time string compare. Returns true on the first matching step.
 */
export function verifyTotp(base32Secret: string, code: string, atMs: number = Date.now(), window = 1): boolean {
  const entered = String(code || "").replace(/\s+/gu, "");
  if (!/^\d{6}$/u.test(entered)) return false;
  for (let w = -window; w <= window; w++) {
    const expected = totpCode(base32Secret, atMs + w * 30_000);
    try {
      if (timingSafeEqual(Buffer.from(expected), Buffer.from(entered))) return true;
    } catch {
      /* length mismatch — not equal */
    }
  }
  return false;
}

/** Build the otpauth:// URI an authenticator app reads (issuer + account label). */
export function otpauthUri(params: { secret: string; account: string; issuer?: string }): string {
  const issuer = params.issuer ?? "PhishSim AI";
  const label = encodeURIComponent(`${issuer}:${params.account}`);
  const q = new URLSearchParams({
    secret: params.secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${q.toString()}`;
}

/** Generate N single-use recovery codes (human-friendly, base32 groups). Returned ONCE in plaintext. */
export function generateRecoveryCodes(n = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < n; i++) {
    const raw = base32Encode(randomBytes(10)).slice(0, 10); // 10 base32 chars
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}

/** Normalize a recovery code for hashing/compare (strip dashes/space, upper). */
export function normalizeRecoveryCode(code: string): string {
  return String(code || "").replace(/[\s-]+/gu, "").toUpperCase();
}
