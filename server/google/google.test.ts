/**
 * PS-GOOGLE-DIRSYNC-01 — unit tests for the Google Workspace directory integration.
 * No live network and no DB: the Directory API is mocked, config/crypto/state are driven by env we set here.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { googleConfigured, getGoogleConfig, buildAuthorizeUrl, DEFAULT_SCOPES } from "./config";
import { signState, verifyState } from "./state";
import { encryptToken, decryptToken, googleTokenKeyConfigured } from "./crypto";
import {
  mapDirectoryUsersToTargets,
  planLeavers,
  directoryEmail,
  directoryDepartment,
  type DirectoryUser,
  type ExistingTarget,
} from "./map";
import { exchangeCodeForTokens, refreshAccessToken, fetchAllUsers, NotWorkspaceAdminError } from "./directory";
import { syncOrgDirectory } from "./sync";
import { EN, TR } from "../../client/src/i18n/catalog";

const ORIG = { ...process.env };
function clearGoogleEnv() {
  for (const k of ["GOOGLE_WS_CLIENT_ID", "GOOGLE_WS_CLIENT_SECRET", "GOOGLE_WS_REDIRECT_URI", "GOOGLE_WS_SCOPES", "GOOGLE_WS_TOKEN_KEY"]) {
    delete process.env[k];
  }
}
function setConfigured() {
  process.env.GOOGLE_WS_CLIENT_ID = "client-abc.apps.googleusercontent.com";
  process.env.GOOGLE_WS_CLIENT_SECRET = "secret-xyz";
  process.env.GOOGLE_WS_REDIRECT_URI = "https://phishsimai.com/api/integrations/google/callback";
  process.env.JWT_SECRET = "a-sufficiently-long-test-secret-value";
  process.env.GOOGLE_WS_TOKEN_KEY = "another-long-token-encryption-key";
}

beforeEach(() => { clearGoogleEnv(); process.env.JWT_SECRET = "a-sufficiently-long-test-secret-value"; });
afterEach(() => { process.env = { ...ORIG }; vi.restoreAllMocks(); });

describe("config / connection state machine", () => {
  it("googleConfigured is false until all three app credentials are set", () => {
    expect(googleConfigured()).toBe(false);
    process.env.GOOGLE_WS_CLIENT_ID = "x";
    process.env.GOOGLE_WS_CLIENT_SECRET = "y";
    expect(googleConfigured()).toBe(false); // redirect uri still missing
    process.env.GOOGLE_WS_REDIRECT_URI = "https://h/cb";
    expect(googleConfigured()).toBe(true);
  });

  it("getGoogleConfig defaults to the directory read-only scopes", () => {
    setConfigured();
    const cfg = getGoogleConfig()!;
    expect(cfg.scopes).toEqual(DEFAULT_SCOPES);
    expect(cfg.scopes).toContain("https://www.googleapis.com/auth/admin.directory.user.readonly");
    expect(cfg.scopes).toContain("https://www.googleapis.com/auth/admin.directory.group.readonly");
    expect(cfg.scopes).toContain("openid");
  });

  it("buildAuthorizeUrl carries code flow, offline access, consent prompt, scope and state", () => {
    setConfigured();
    const url = new URL(buildAuthorizeUrl(getGoogleConfig()!, "STATE123"));
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("redirect_uri")).toBe("https://phishsimai.com/api/integrations/google/callback");
    expect(url.searchParams.get("state")).toBe("STATE123");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("prompt")).toBe("consent");
    expect(url.searchParams.get("scope")).toContain("admin.directory.user.readonly");
  });
});

describe("OAuth state signing (CSRF + org/user binding)", () => {
  it("round-trips orgId and uid", async () => {
    const token = await signState(7, 42);
    expect(await verifyState(token)).toEqual({ orgId: 7, uid: 42 });
  });
  it("rejects a tampered token and junk", async () => {
    const token = await signState(7, 42);
    expect(await verifyState(token + "x")).toBeNull();
    expect(await verifyState("not.a.jwt")).toBeNull();
    expect(await verifyState(undefined)).toBeNull();
  });
  it("rejects a token signed with a different secret", async () => {
    const token = await signState(7, 42);
    process.env.JWT_SECRET = "a-totally-different-secret-value-here";
    expect(await verifyState(token)).toBeNull();
  });
  it("does not share an audience with the Entra state token", async () => {
    // A Google state token must not validate as an Entra one and vice versa (distinct AUD).
    const { verifyState: verifyEntra } = await import("../entra/state");
    const token = await signState(7, 42);
    expect(await verifyEntra(token)).toBeNull();
  });
});

describe("refresh-token encryption at rest", () => {
  it("encrypts and decrypts with the dedicated key", () => {
    process.env.GOOGLE_WS_TOKEN_KEY = "another-long-token-encryption-key";
    expect(googleTokenKeyConfigured()).toBe(true);
    const blob = encryptToken("refresh-token-secret");
    expect(blob).not.toContain("refresh-token-secret");
    expect(blob.startsWith("v1.")).toBe(true);
    expect(decryptToken(blob)).toBe("refresh-token-secret");
  });
  it("falls back to JWT_SECRET when no dedicated key is set, but never to plaintext", () => {
    delete process.env.GOOGLE_WS_TOKEN_KEY;
    process.env.JWT_SECRET = "a-sufficiently-long-test-secret-value";
    expect(googleTokenKeyConfigured()).toBe(true);
    expect(decryptToken(encryptToken("tok"))).toBe("tok");
    delete process.env.JWT_SECRET;
    expect(googleTokenKeyConfigured()).toBe(false);
    expect(() => encryptToken("tok")).toThrow();
  });
  it("detects tampering (auth tag)", () => {
    process.env.GOOGLE_WS_TOKEN_KEY = "another-long-token-encryption-key";
    const blob = encryptToken("tok");
    const parts = blob.split(".");
    parts[3] = Buffer.from("evil").toString("base64url");
    expect(() => decryptToken(parts.join("."))).toThrow();
  });
});

describe("Directory user → target mapping with the verified-domain compliance floor", () => {
  const verifiedDomains = ["acme.com"];
  const users: DirectoryUser[] = [
    { id: "1", primaryEmail: "Jane.Doe@acme.com", name: { fullName: "Jane Doe" }, organizations: [{ title: "Analyst", department: "Finance", primary: true }], suspended: false },
    { id: "2", primaryEmail: "ext@gmail.com", name: { fullName: "Ext Person" } },                 // unverified domain → skip
    { id: "3", primaryEmail: "bob@sub.acme.com", name: { givenName: "Bob", familyName: "Lee" } }, // subdomain OK
    { id: "4", primaryEmail: "suspended@acme.com", name: { fullName: "Gone User" }, suspended: true }, // suspended → skip
    { id: "5", primaryEmail: "jane.doe@acme.com", name: { fullName: "Jane Dup" } },                 // duplicate email → dedupe
    { id: "6", name: { fullName: "No Email" } },                                                    // no primaryEmail → no_email
    { id: "7", primaryEmail: "arch@acme.com", name: { fullName: "Archived" }, archived: true },     // archived → skip
  ];

  it("imports only active, verified-domain, deduped users and records skips with reasons", () => {
    const r = mapDirectoryUsersToTargets(users, { verifiedDomains, remainingCap: null });
    const emails = r.importable.map((m) => m.email).sort();
    expect(emails).toEqual(["bob@sub.acme.com", "jane.doe@acme.com"]);
    const jane = r.importable.find((m) => m.email === "jane.doe@acme.com")!;
    expect(jane.firstName).toBe("Jane"); expect(jane.lastName).toBe("Doe");
    expect(jane.title).toBe("Analyst"); expect(jane.department).toBe("Finance");
    const reasons = r.skipped.map((s) => s.reason).sort();
    expect(reasons).toEqual(["disabled", "disabled", "no_email", "unverified_domain"]);
    expect(r.skippedDomains).toEqual(["gmail.com"]);
  });

  it("fails CLOSED when the org has no verified domains (nothing importable)", () => {
    const r = mapDirectoryUsersToTargets(users, { verifiedDomains: [], remainingCap: null });
    expect(r.importable).toHaveLength(0);
    expect(r.skipped.length).toBeGreaterThan(0);
  });

  it("enforces the PS-GATE-01 cap: overflow is skipped:over_cap, never imported", () => {
    const r = mapDirectoryUsersToTargets(users, { verifiedDomains, remainingCap: 1 });
    expect(r.importable).toHaveLength(1);
    expect(r.skipped.some((s) => s.reason === "over_cap")).toBe(true);
  });

  it("directoryEmail uses primaryEmail (lowercased), directoryDepartment prefers the primary org", () => {
    expect(directoryEmail({ id: "a", primaryEmail: "A@B.com" })).toBe("a@b.com");
    expect(directoryEmail({ id: "a" })).toBeNull();
    expect(directoryDepartment({ id: "a", organizations: [{ department: "Sales", primary: true }, { department: "Ops" }] })).toBe("Sales");
    expect(directoryDepartment({ id: "a", orgUnitPath: "/Istanbul/Finance" })).toBe("Finance");
  });
});

describe("leaver handling (planLeavers)", () => {
  const existing: ExistingTarget[] = [
    { id: 10, email: "a@acme.com", source: "google", externalId: "g-a", isActive: true },   // still active → keep
    { id: 11, email: "b@acme.com", source: "google", externalId: "g-b", isActive: true },   // gone → deactivate
    { id: 12, email: "c@acme.com", source: "google", externalId: "g-c", isActive: false },  // already inactive → skip
    { id: 13, email: "m@acme.com", source: "manual", externalId: null, isActive: true },    // manual → never touched
    { id: 14, email: "e@acme.com", source: "entra", externalId: "e-x", isActive: true },    // entra → never touched by Google sync
    { id: 15, email: "n@acme.com", source: "google", externalId: null, isActive: true },    // google w/o id → deactivate
  ];
  it("deactivates only active, google-sourced rows no longer active in the directory", () => {
    const active = new Set(["g-a"]);
    const plan = planLeavers(existing, active);
    expect(plan.deactivateIds.sort((a, b) => a - b)).toEqual([11, 15]);
  });
  it("never touches manual/CSV or Entra rows even when absent from the directory", () => {
    const plan = planLeavers(existing, new Set());
    expect(plan.deactivateIds).not.toContain(13);
    expect(plan.deactivateIds).not.toContain(14);
  });
});

describe("Directory IO (mocked fetch — no live calls)", () => {
  function idToken(hd: string, email: string): string {
    const payload = Buffer.from(JSON.stringify({ hd, email })).toString("base64url");
    return `h.${payload}.s`;
  }
  it("exchangeCodeForTokens parses tokens and the hosted domain + admin email from id_token", async () => {
    setConfigured();
    const fakeFetch = vi.fn(async () =>
      new Response(JSON.stringify({ access_token: "AT", refresh_token: "RT", expires_in: 3600, scope: "openid", id_token: idToken("acme.com", "admin@acme.com") }), { status: 200 }),
    );
    const t = await exchangeCodeForTokens(getGoogleConfig()!, "code", fakeFetch as any);
    expect(t.accessToken).toBe("AT");
    expect(t.refreshToken).toBe("RT");
    expect(t.hostedDomain).toBe("acme.com");
    expect(t.adminEmail).toBe("admin@acme.com");
  });
  it("surfaces a token-endpoint error with Google's code, no secret echoed", async () => {
    setConfigured();
    const fakeFetch = vi.fn(async () => new Response(JSON.stringify({ error: "invalid_grant", error_description: "Token has been expired or revoked." }), { status: 400 }));
    await expect(refreshAccessToken(getGoogleConfig()!, "stale", fakeFetch as any)).rejects.toThrow(/invalid_grant/);
  });
  it("fetchAllUsers follows nextPageToken across pages", async () => {
    const page1 = { users: [{ id: "1", primaryEmail: "a@acme.com" }], nextPageToken: "tok-2" };
    const page2 = { users: [{ id: "2", primaryEmail: "b@acme.com" }] };
    const fakeFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(page1), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(page2), { status: 200 }));
    const users = await fetchAllUsers("AT", fakeFetch as any);
    expect(users.map((u) => u.id)).toEqual(["1", "2"]);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });
  it("fetchAllUsers throws NotWorkspaceAdminError when the directory refuses a non-admin (403)", async () => {
    const body = { error: { code: 403, message: "Not Authorized to access this resource/api", errors: [{ reason: "notAuthorized" }] } };
    const fakeFetch = vi.fn(async () => new Response(JSON.stringify(body), { status: 403 }));
    await expect(fetchAllUsers("AT", fakeFetch as any)).rejects.toBeInstanceOf(NotWorkspaceAdminError);
  });
});

describe("catalog EN/TR parity for the new gdir.* keys", () => {
  const gdirKeys = Object.keys(EN).filter((k) => k.startsWith("gdir."));
  it("has the Google directory-integration namespace", () => {
    expect(gdirKeys.length).toBeGreaterThanOrEqual(20);
    expect(gdirKeys).toContain("gdir.title");
    expect(gdirKeys).toContain("gdir.notConfigured");
    expect(gdirKeys).toContain("gdir.adminNote");
  });
  for (const k of ["gdir.title", "gdir.connect", "gdir.complianceNote", "gdir.syncNow", "gdir.disconnectConfirm", "gdir.toastNotAdmin"]) {
    it(`${k} exists in EN and TR and TR is real Turkish (differs from EN)`, () => {
      expect(typeof EN[k]).toBe("string");
      expect(typeof TR[k]).toBe("string");
      expect(TR[k].length).toBeGreaterThan(0);
      expect(TR[k]).not.toBe(EN[k]);
    });
  }
  it("TR interpolation placeholders never exceed EN's for gdir.* keys", () => {
    const ph = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).sort();
    for (const k of gdirKeys) {
      const en = new Set(ph(EN[k]));
      for (const p of ph(TR[k])) expect(en.has(p), `TR ${k} adds ${p}`).toBe(true);
    }
  });
});

describe("syncOrgDirectory guards", () => {
  it("does nothing (ranSync:false) when the integration is not configured", async () => {
    clearGoogleEnv();
    const out = await syncOrgDirectory(1, "manual");
    expect(out.ranSync).toBe(false);
    expect(out.reason).toBe("not_configured");
  });
});
