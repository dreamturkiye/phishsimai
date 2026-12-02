// Standalone auth SDK — JWT-only, no Manus OAuth server dependency.
// Session tokens are HS256 JWTs signed with JWT_SECRET.

import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { ForbiddenError } from "@shared/_core/errors";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";

export type SessionPayload = {
  openId: string;
  name: string;
};

export type AuthenticatedUser = User & {
  isCron?: boolean;
};

class AuthService {
  private getSecret() {
    return new TextEncoder().encode(ENV.cookieSecret);
  }

  async createSessionToken(
    openId: string,
    options: { expiresInMs?: number; name?: string } = {}
  ): Promise<string> {
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((Date.now() + expiresInMs) / 1000);
    return new SignJWT({ openId, name: options.name ?? "" })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setExpirationTime(expirationSeconds)
      .sign(this.getSecret());
  }

  // ─── PS-TIER3-2FA-01: short-lived two-factor challenge token ─────────────────────────────
  // Minted when a password is correct but the user has active 2FA. It is NOT a session — it only
  // authorizes the /api/auth/2fa/verify step, carries a distinct `twofa` claim so it can never be
  // mistaken for a session cookie, and expires in 10 minutes.
  async createTwofaChallenge(userId: number): Promise<string> {
    return new SignJWT({ twofa: userId })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setExpirationTime(Math.floor((Date.now() + 10 * 60 * 1000) / 1000))
      .sign(this.getSecret());
  }

  async verifyTwofaChallenge(token: string | undefined | null): Promise<number | null> {
    if (!token) return null;
    try {
      const { payload } = await jwtVerify(token, this.getSecret(), { algorithms: ["HS256"] });
      const uid = (payload as Record<string, unknown>).twofa;
      return typeof uid === "number" && Number.isInteger(uid) ? uid : null;
    } catch {
      return null;
    }
  }

  async verifySession(
    cookieValue: string | undefined | null
  ): Promise<SessionPayload | null> {
    if (!cookieValue) return null;
    try {
      const { payload } = await jwtVerify(cookieValue, this.getSecret(), {
        algorithms: ["HS256"],
      });
      const { openId, name } = payload as Record<string, unknown>;
      if (typeof openId !== "string" || !openId) return null;
      return { openId, name: typeof name === "string" ? name : "" };
    } catch {
      return null;
    }
  }

  private parseCookies(cookieHeader: string | undefined): Map<string, string> {
    if (!cookieHeader) return new Map();
    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }

  async authenticateRequest(req: any): Promise<AuthenticatedUser> {
    const cookieHeader = (req.headers?.cookie ?? req.headers?.Cookie) as string | undefined;
    const cookies = this.parseCookies(cookieHeader);
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySession(sessionCookie);
    if (!session) throw ForbiddenError("Invalid session");

    const user = await db.getUserByOpenId(session.openId);
    if (!user) throw ForbiddenError("User not found");

    // Update last signed in (fire-and-forget)
    db.upsertUser({ openId: user.openId, lastSignedIn: new Date() }).catch(() => {});

    return user;
  }
}

export const sdk = new AuthService();
