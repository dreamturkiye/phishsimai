// Self-contained email/password authentication routes.
// Replaces Manus OAuth — no external OAuth server required.
// POST /api/auth/register  — create account
// POST /api/auth/login     — sign in, sets session cookie
// GET  /api/auth/logout    — clears session cookie (also handled via tRPC)
import { COOKIE_NAME } from "@shared/const";
import * as db from "../db";
import { sdk } from "./sdk";
import { startProductTrial } from "../os/startProductTrial";
import { parseSignupAttribution } from "../os/trialCta";
import { isDatabaseUnavailable, registerResponseBody } from "./registerResult";

// Simple password hashing using Node.js built-in crypto (no bcrypt dependency)
import { createHash, randomBytes, timingSafeEqual } from "crypto";
// PS-TIER3 PR-A: 2FA on login + per-org password policy on password set/change.
import { getOrgSecurity, userHasActiveTwofa, getUserTwofa, touchTwofaUsed, spendRecoveryCode } from "../auth/securityDb";
import { validatePassword, describeReasons, DEFAULT_PASSWORD_POLICY } from "../auth/passwordPolicy";
import { verifyTotp, normalizeRecoveryCode } from "../auth/totp";
import { decryptSecret, hashOpaqueToken } from "../auth/secretBox";
import { getUserById, getOrgMember } from "../db";

function hashPassword(password: string, salt: string): string {
  return createHash("sha256").update(salt + password + salt).digest("hex");
}
function generateSalt(): string {
  return randomBytes(16).toString("hex");
}
function verifyPassword(password: string, salt: string, hash: string): boolean {
  const computed = hashPassword(password, salt);
  try {
    return timingSafeEqual(Buffer.from(computed), Buffer.from(hash));
  } catch {
    return false;
  }
}

function getSessionCookieOptions(req: any) {
  const isSecure = req.protocol === "https" || (req.headers?.["x-forwarded-proto"] as string) === "https";
  return {
    httpOnly: true,
    path: "/",
    sameSite: "lax" as const,
    secure: isSecure,
    maxAge: 365 * 24 * 60 * 60 * 1000, // 1 year
  };
}

// Shared login completion: start the trial (best-effort) and set the session cookie. Used by the
// no-2FA path and by /2fa/verify, so both doors issue an identical session.
async function finishLogin(req: any, res: any, user: { id: number; openId: string; email: string | null; name: string | null }, email: string): Promise<void> {
  await db.upsertUser({ openId: user.openId, lastSignedIn: new Date() });
  // PS-T1-STARVE-01 / signup: a 409-then-signin dead-end left a USER with no trial org. Register
  // already stamps planExpiresAt via startProductTrial; login must too when the user has no org.
  await startProductTrial({
    userId: user.id,
    email: String(user.email || email),
    name: user.name ?? undefined,
  }).catch((err) => {
    console.error("[Auth] startProductTrial failed on login (session still ok, /setup remains):", err);
    return null;
  });
  const token = await sdk.createSessionToken(user.openId, { name: user.name ?? "" });
  res.cookie(COOKIE_NAME, token, getSessionCookieOptions(req));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function registerOAuthRoutes(app: any) {
  // POST /api/auth/register
  app.post("/api/auth/register", async (req: any, res: any) => {
    try {
      const { email, password, name, company } = req.body ?? {};
      const attribution = parseSignupAttribution(req.body ?? {});
      if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
      }
      // PS-TIER3-PWPOLICY-01: register is org-less, so the product BASELINE policy applies here
      // (8-char minimum — identical to the historical check). An org's stricter policy applies to
      // password CHANGES made inside that org (POST /api/auth/password).
      if (typeof password !== "string") {
        return res.status(400).json({ error: "password is required" });
      }
      const pwVerdict = validatePassword(password, DEFAULT_PASSWORD_POLICY);
      if (!pwVerdict.ok) {
        return res.status(400).json({ error: describeReasons(pwVerdict.reasons, DEFAULT_PASSWORD_POLICY, "en") });
      }
      const existing = await db.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ error: "An account with this email already exists. Sign in to continue your trial." });
      }
      const salt = generateSalt();
      const passwordHash = hashPassword(password, salt);
      const openId = `local_${randomBytes(16).toString("hex")}`;
      await db.upsertUser({
        openId,
        name: name ?? email.split("@")[0],
        email,
        loginMethod: "email",
        passwordHash: `${salt}:${passwordHash}`,
        lastSignedIn: new Date(),
        passwordChangedAt: new Date(),
      });
      const user = await db.getUserByOpenId(openId);
      if (!user) return res.status(500).json({ error: "Failed to create user" });
      // PS-TRIAL-AT-REGISTER-01: the 30-day trial is stamped on the org, not the user.
      // A register that only creates a login dumped prospects onto /setup after they
      // already believed they had started a trial. Best-effort: never fail the account
      // if org creation misses — /setup remains the fallback.
      const trial = await startProductTrial({
        userId: user.id,
        email: String(email),
        name: typeof name === "string" ? name : user.name ?? undefined,
        company: typeof company === "string" ? company : undefined,
        attribution,
      }).catch((err) => {
        console.error("[Auth] startProductTrial failed (account created, /setup remains):", err);
        return null;
      });
      const token = await sdk.createSessionToken(openId, { name: user.name ?? "" });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, token, cookieOptions);
      return res.json(registerResponseBody(user, trial));
    } catch (err: any) {
      console.error("[Auth] Register error:", err);
      if (isDatabaseUnavailable(err)) {
        return res.status(503).json({ error: "Registration unavailable — database unreachable" });
      }
      return res.status(500).json({ error: "Registration failed" });
    }
  });

  // POST /api/auth/login
  app.post("/api/auth/login", async (req: any, res: any) => {
    try {
      const { email, password } = req.body ?? {};
      if (!email || !password) {
        return res.status(400).json({ error: "email and password are required" });
      }
      const user = await db.getUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      const [salt, hash] = user.passwordHash.split(":");
      if (!salt || !hash || !verifyPassword(password, salt, hash)) {
        return res.status(401).json({ error: "Invalid email or password" });
      }
      await db.upsertUser({ openId: user.openId, lastSignedIn: new Date() });
      // PS-T1-STARVE-01 / signup: a 409-then-signin dead-end left a USER with no trial org.
      // Register already stamps planExpiresAt via startProductTrial; login must too when the user
      // has no org. Failures never fail the session. (Kept inline on the login path — a 2FA-gated
      // user already has an org, so this only matters for the no-2FA, no-org case.)
      await startProductTrial({
        userId: user.id,
        email: String(user.email || email),
        name: user.name ?? undefined,
      }).catch((err) => {
        console.error("[Auth] startProductTrial failed on login (session still ok, /setup remains):", err);
        return null;
      });
      // PS-TIER3-2FA-01: password is correct — if this user has active 2FA, do NOT issue a session
      // yet. Return a short-lived challenge; the real session is minted only after /2fa/verify.
      if (await userHasActiveTwofa(user.id)) {
        const challenge = await sdk.createTwofaChallenge(user.id);
        return res.json({ success: false, twoFactorRequired: true, challenge });
      }
      const token = await sdk.createSessionToken(user.openId, { name: user.name ?? "" });
      res.cookie(COOKIE_NAME, token, getSessionCookieOptions(req));
      return res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
    } catch (err: any) {
      console.error("[Auth] Login error:", err);
      if (isDatabaseUnavailable(err)) {
        return res.status(503).json({ error: "Login unavailable — database unreachable" });
      }
      return res.status(500).json({ error: "Login failed" });
    }
  });

  // POST /api/auth/2fa/verify — second factor after a password-verified login challenge.
  // Accepts either a 6-digit TOTP code or a single-use recovery code. On success, mints the session.
  app.post("/api/auth/2fa/verify", async (req: any, res: any) => {
    try {
      const { challenge, code, recoveryCode } = req.body ?? {};
      const userId = await sdk.verifyTwofaChallenge(typeof challenge === "string" ? challenge : null);
      if (!userId) return res.status(401).json({ error: "Challenge expired. Please sign in again." });
      const user = await getUserById(userId);
      const row = await getUserTwofa(userId);
      if (!user || !row || !row.enabled) return res.status(401).json({ error: "Two-factor is not active for this account." });

      let ok = false;
      if (typeof recoveryCode === "string" && recoveryCode.trim()) {
        ok = await spendRecoveryCode(userId, hashOpaqueToken(normalizeRecoveryCode(recoveryCode)));
      } else if (typeof code === "string" && code.trim()) {
        let secret = "";
        try { secret = decryptSecret(row.secretEnc); } catch { secret = ""; }
        ok = !!secret && verifyTotp(secret, code);
      }
      if (!ok) return res.status(401).json({ error: "Invalid code. Check your authenticator app or use a recovery code." });

      await touchTwofaUsed(userId).catch(() => {});
      await finishLogin(req, res, user, String(user.email || ""));
      return res.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
    } catch (err: any) {
      console.error("[Auth] 2FA verify error:", err);
      return res.status(500).json({ error: "Verification failed" });
    }
  });

  // POST /api/auth/password — change password (authenticated). Enforces the org's password policy.
  app.post("/api/auth/password", async (req: any, res: any) => {
    try {
      const user = await sdk.authenticateRequest(req).catch(() => null);
      if (!user) return res.status(401).json({ error: "Please sign in again." });
      const { currentPassword, newPassword, orgId } = req.body ?? {};
      if (typeof newPassword !== "string" || !newPassword) return res.status(400).json({ error: "newPassword is required" });
      // Verify the current password when one is set.
      if (user.passwordHash) {
        const [salt, hash] = user.passwordHash.split(":");
        if (!salt || !hash || !verifyPassword(String(currentPassword ?? ""), salt, hash)) {
          return res.status(401).json({ error: "Current password is incorrect." });
        }
      }
      // Resolve the applicable policy: the org's when a valid member orgId is supplied, else baseline.
      let policy = DEFAULT_PASSWORD_POLICY;
      if (orgId && Number.isInteger(Number(orgId))) {
        const member = await getOrgMember(Number(orgId), user.id);
        if (member) policy = (await getOrgSecurity(Number(orgId))).passwordPolicy;
      }
      const verdict = validatePassword(newPassword, policy);
      if (!verdict.ok) return res.status(400).json({ error: describeReasons(verdict.reasons, policy, (user.locale === "tr" ? "tr" : "en")) });
      const newSalt = generateSalt();
      const newHash = hashPassword(newPassword, newSalt);
      await db.upsertUser({ openId: user.openId, passwordHash: `${newSalt}:${newHash}`, passwordChangedAt: new Date() });
      return res.json({ success: true });
    } catch (err: any) {
      console.error("[Auth] Password change error:", err);
      return res.status(500).json({ error: "Password change failed" });
    }
  });

  // GET /api/auth/logout
  app.get("/api/auth/logout", (req: any, res: any) => {
    const cookieOptions = getSessionCookieOptions(req);
    res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return res.redirect("/");
  });
}
