// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-2FA-01 — AES-256-GCM encryption for 2FA secrets + recovery codes at rest.
//
//  Mirrors server/entra/crypto.ts. KEY: PS_2FA_TOKEN_KEY if set, else JWT_SECRET (always configured
//  in prod). We NEVER fall back to plaintext — if no usable key exists, encrypt() throws and the
//  enroll flow fails loudly rather than storing a TOTP secret in the clear. Authenticated (GCM tag)
//  so tampering is detected on decrypt.
// ─────────────────────────────────────────────────────────────────────────────
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const ALGO = "aes-256-gcm";
const KDF_SALT = "phishsim-2fa-v1";

function secretMaterial(): string | null {
  const dedicated = process.env.PS_2FA_TOKEN_KEY?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;
  const fallback = process.env.JWT_SECRET?.trim();
  if (fallback && fallback.length >= 16) return fallback;
  return null;
}

function keyFromEnv(): Buffer {
  const secret = secretMaterial();
  if (!secret) {
    throw new Error(
      "No 2FA-encryption key available (set PS_2FA_TOKEN_KEY, or a JWT_SECRET of >=16 chars) — the server will not store a TOTP secret in the clear.",
    );
  }
  return scryptSync(secret, KDF_SALT, 32);
}

/** Whether a usable encryption key is configured, WITHOUT throwing — for an honest UI/API state. */
export function twoFactorKeyConfigured(): boolean {
  return secretMaterial() !== null;
}

/** Encrypt a plaintext string. Output format: v1.<iv>.<tag>.<ciphertext> (base64url). */
export function encryptSecret(plaintext: string): string {
  const key = keyFromEnv();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

/** Decrypt a blob produced by encryptSecret. Throws on a bad key, tampering, or malformed input. */
export function decryptSecret(blob: string): string {
  const parts = blob.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("Malformed 2FA secret blob");
  const key = keyFromEnv();
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const ct = Buffer.from(parts[3], "base64url");
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

// ─── Recovery-code & API-token hashing (one-way, never decrypted) ──────────────
// Recovery codes and API tokens are secrets we only ever COMPARE, never read back, so they are
// SHA-256 hashed (with a fixed app pepper) rather than reversibly encrypted. A leaked DB row does
// not reveal a usable code/token.

const PEPPER = "phishsim-secret-pepper-v1";

export function hashOpaqueToken(value: string): string {
  return createHash("sha256").update(PEPPER).update(value).digest("hex");
}

export function opaqueTokenMatches(value: string, storedHash: string): boolean {
  const a = Buffer.from(hashOpaqueToken(value));
  const b = Buffer.from(String(storedHash || ""));
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
