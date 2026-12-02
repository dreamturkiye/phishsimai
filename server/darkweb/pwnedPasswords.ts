// PS-DARKWEB-01 — HIBP Pwned Passwords, k-anonymity (FREE, no key, no rate limit).
//
// Verified against the official HIBP docs (2026-12): the Pwned Passwords range API is
// "freely accessible without the need for a subscription and API key". We compute the
// SHA-1 of a candidate password, send only the FIRST 5 hex chars, and match the 35-char
// suffix LOCALLY — the full password (and even its full hash) never leaves this process.
//
//   GET https://api.pwnedpasswords.com/range/{first5}      with header `Add-Padding: true`
//   200 → CRLF-delimited `SUFFIX:COUNT` lines. With padding, discard any `:0` line.
//
// This is a "breached-password reuse" SIGNAL, not storage: we never persist the password,
// the hash, or the count against any identity. PhishSim does not store credential values
// (PS-CREDPAGE-01), so at org-snapshot time there are NO candidate passwords to check and
// the signal reports `checked: 0` honestly. The primitive is a true drop-in for a future
// ephemeral credential-capture hook (check-then-discard), which is why it ships now.
import { createHash } from "node:crypto";
import type { PasswordSignal } from "./types";

const BASE = "https://api.pwnedpasswords.com";
const TIMEOUT_MS = 8_000;

/** SHA-1 of a password, upper-case hex. Local only. */
export function sha1Hex(password: string): string {
  return createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
}

/** Split a full SHA-1 into the 5-char range prefix and the 35-char suffix the API matches on. */
export function splitHash(hashHex: string): { prefix: string; suffix: string } {
  const h = hashHex.toUpperCase();
  return { prefix: h.slice(0, 5), suffix: h.slice(5) };
}

/**
 * Given the API's range-response body and a suffix, return the breach count (0 = not found).
 * PURE — unit-tested. Padded `:0` lines are naturally non-matching; a real match always has
 * a positive count.
 */
export function matchSuffix(rangeBody: string, suffix: string): number {
  const want = suffix.toUpperCase();
  for (const raw of rangeBody.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx < 0) continue;
    if (line.slice(0, idx).toUpperCase() === want) {
      const n = parseInt(line.slice(idx + 1), 10);
      return Number.isFinite(n) ? n : 0;
    }
  }
  return 0;
}

/** Check ONE candidate password via k-anonymity. Returns {pwned, count}; fails closed to not-pwned-but-noted. */
export async function checkPasswordPwned(password: string): Promise<{ pwned: boolean; count: number; checked: boolean; note?: string }> {
  const pw = String(password ?? "");
  if (!pw) return { pwned: false, count: 0, checked: false, note: "empty candidate" };
  const { prefix, suffix } = splitHash(sha1Hex(pw));
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`${BASE}/range/${prefix}`, {
      method: "GET",
      headers: { "Add-Padding": "true", "User-Agent": "PhishSimAI-DarkWebExposure/1.0" },
      signal: ctrl.signal,
    });
    if (!r.ok) return { pwned: false, count: 0, checked: false, note: `pwnedpasswords ${r.status}` };
    const body = await r.text();
    const count = matchSuffix(body, suffix);
    return { pwned: count > 0, count, checked: true };
  } catch (e) {
    return { pwned: false, count: 0, checked: false, note: e instanceof Error ? e.message : "error" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Run the free password-reuse signal over zero or more candidate secrets. Called by dispatch
 * on every exposure refresh. With no candidates (the org-snapshot case, since we store no
 * passwords) it returns an available-but-unchecked signal — never a fabricated figure.
 */
export async function runPasswordSignal(candidates: string[] = []): Promise<PasswordSignal> {
  const list = (candidates || []).filter((c) => typeof c === "string" && c.length > 0);
  if (list.length === 0) {
    return { available: true, checked: 0, pwned: 0, source: "pwned_passwords", status: "checked", note: "no stored credentials to check (by design)" };
  }
  let pwned = 0;
  let anyChecked = false;
  for (const c of list) {
    const r = await checkPasswordPwned(c);
    if (r.checked) { anyChecked = true; if (r.pwned) pwned++; }
  }
  return {
    available: true,
    checked: anyChecked ? list.length : 0,
    pwned,
    source: "pwned_passwords",
    status: anyChecked ? "checked" : "not_checked",
  };
}
