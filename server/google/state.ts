// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — OAuth `state` is a short-lived signed token, not server session.
//
//  The state we hand Google must survive a full browser round-trip and come back provably ours and
//  provably for this org+admin. We encode it as an HS256 JWT signed with JWT_SECRET (the same secret
//  the session cookie uses — always present in prod), carrying the orgId and the initiating userId
//  with a 10-minute expiry. On callback we verify the signature and expiry AND re-check that the
//  authenticated session user matches `uid` and is still an admin of `orgId`. This defeats CSRF and
//  stops a connect flow started by one user/org from being completed against another.
// ─────────────────────────────────────────────────────────────────────────────
import { SignJWT, jwtVerify } from "jose";

const STATE_TTL_SECONDS = 600; // 10 minutes
const AUD = "ps-google-oauth-state";

function secret(): Uint8Array {
  const s = process.env.JWT_SECRET?.trim();
  if (!s) throw new Error("JWT_SECRET is not set — cannot sign the OAuth state token.");
  return new TextEncoder().encode(s);
}

export interface GoogleState {
  orgId: number;
  uid: number;
}

/** Sign a state token for (orgId, userId). Throws if JWT_SECRET is missing. */
export async function signState(orgId: number, uid: number): Promise<string> {
  return new SignJWT({ orgId, uid })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setAudience(AUD)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + STATE_TTL_SECONDS)
    .sign(secret());
}

/** Verify + decode a state token. Returns null on any failure (bad sig, expired, wrong audience). */
export async function verifyState(token: string | undefined | null): Promise<GoogleState | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: AUD });
    const orgId = Number((payload as any).orgId);
    const uid = Number((payload as any).uid);
    if (!Number.isInteger(orgId) || orgId <= 0 || !Number.isInteger(uid) || uid <= 0) return null;
    return { orgId, uid };
  } catch {
    return null;
  }
}
