// ─────────────────────────────────────────────────────────────────────────────
//  PS-ENTRA-DIRSYNC-01 — Microsoft Graph refresh-token encryption at rest.
//
//  The per-org Graph refresh token is a long-lived secret: with it, the server can mint access
//  tokens that read the tenant's directory. It is stored AES-256-GCM encrypted (authenticated, so
//  tampering is detected on decrypt), mirroring server/psa/crypto.ts.
//
//  KEY: MS_ENTRA_TOKEN_KEY if set, otherwise JWT_SECRET (always configured in prod — it signs the
//  session cookie). Falling back to JWT_SECRET means the operator does NOT have to set a fourth
//  secret for the feature to be safe; they MAY set a dedicated MS_ENTRA_TOKEN_KEY to rotate it
//  independently. We NEVER fall back to plaintext: if neither key is usable, encryptToken throws and
//  the connect flow fails loudly rather than storing a token in the clear.
// ─────────────────────────────────────────────────────────────────────────────
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const ALGO = "aes-256-gcm";
const KDF_SALT = "phishsim-entra-v1";

function secretMaterial(): string | null {
  const dedicated = process.env.MS_ENTRA_TOKEN_KEY?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;
  const fallback = process.env.JWT_SECRET?.trim();
  if (fallback && fallback.length >= 16) return fallback;
  return null;
}

function keyFromEnv(): Buffer {
  const secret = secretMaterial();
  if (!secret) {
    throw new Error(
      "No token-encryption key available (set MS_ENTRA_TOKEN_KEY, or a JWT_SECRET of >=16 chars) — the server will not store the Microsoft Graph refresh token in the clear.",
    );
  }
  return scryptSync(secret, KDF_SALT, 32);
}

/** Whether a usable encryption key is configured, WITHOUT throwing — for an honest UI/API state. */
export function entraTokenKeyConfigured(): boolean {
  return secretMaterial() !== null;
}

/** Encrypt a plaintext token. Output format: v1.<iv>.<tag>.<ciphertext> (all base64url). */
export function encryptToken(plaintext: string): string {
  const key = keyFromEnv();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

/** Decrypt a blob produced by encryptToken. Throws on a bad key, tampering, or malformed input. */
export function decryptToken(blob: string): string {
  const parts = blob.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("Malformed Entra token blob");
  const key = keyFromEnv();
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const ct = Buffer.from(parts[3], "base64url");
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}
