// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — per-org SMS gateway credential encryption at rest.
//
//  An org's SMS credentials (Netgsm usercode/password, or İleti Merkezi key/hash) are long-lived
//  secrets: with them, the server can send SMS billed to that customer's account. They are stored
//  AES-256-GCM encrypted (authenticated, so tampering is detected on decrypt), reusing the EXACT
//  construction of server/google/crypto.ts and server/auth/secretBox.ts — read, not reinvented.
//
//  KEY: PS_SMS_TOKEN_KEY if set, otherwise JWT_SECRET (always configured in prod — it signs the
//  session cookie). Falling back to JWT_SECRET means the operator does not have to set a new secret
//  for the feature to be safe; they MAY set a dedicated PS_SMS_TOKEN_KEY to rotate it independently.
//  We NEVER fall back to plaintext: if neither key is usable, encrypt throws and the save flow fails
//  loudly rather than storing credentials in the clear.
//
//  The whole SmsCredentials object is encrypted as ONE JSON blob (the fields differ per provider),
//  so the DB holds a single opaque ciphertext column, never a plaintext credential field.
// ─────────────────────────────────────────────────────────────────────────────
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import type { SmsCredentials } from "./types";

const ALGO = "aes-256-gcm";
const KDF_SALT = "phishsim-sms-v1";

function secretMaterial(): string | null {
  const dedicated = process.env.PS_SMS_TOKEN_KEY?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;
  const fallback = process.env.JWT_SECRET?.trim();
  if (fallback && fallback.length >= 16) return fallback;
  return null;
}

function keyFromEnv(): Buffer {
  const secret = secretMaterial();
  if (!secret) {
    throw new Error(
      "No SMS-credential encryption key available (set PS_SMS_TOKEN_KEY, or a JWT_SECRET of >=16 chars) — the server will not store SMS gateway credentials in the clear.",
    );
  }
  return scryptSync(secret, KDF_SALT, 32);
}

/** Whether a usable encryption key is configured, WITHOUT throwing — for an honest UI/API state. */
export function smsTokenKeyConfigured(): boolean {
  return secretMaterial() !== null;
}

/** Encrypt a plaintext string. Output format: v1.<iv>.<tag>.<ciphertext> (all base64url). */
export function encryptString(plaintext: string): string {
  const key = keyFromEnv();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

/** Decrypt a blob produced by encryptString. Throws on a bad key, tampering, or malformed input. */
export function decryptString(blob: string): string {
  const parts = blob.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") throw new Error("Malformed SMS credential blob");
  const key = keyFromEnv();
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const ct = Buffer.from(parts[3], "base64url");
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

/** Encrypt a credential object to a single opaque ciphertext for the DB. */
export function encryptCredentials(creds: SmsCredentials): string {
  return encryptString(JSON.stringify(creds));
}

/** Decrypt the DB ciphertext back to a credential object. Throws on tampering/bad key. */
export function decryptCredentials(blob: string): SmsCredentials {
  const obj = JSON.parse(decryptString(blob));
  return obj && typeof obj === "object" ? (obj as SmsCredentials) : {};
}
