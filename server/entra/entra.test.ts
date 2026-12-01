/**
 * PS-ENTRA-DIRSYNC-01 — unit tests for the Microsoft 365 / Entra ID directory integration.
 * No live network and no DB: Graph is mocked, config/crypto/state are driven by env we set here.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { entraConfigured, getEntraConfig, buildAuthorizeUrl, DEFAULT_SCOPES } from "./config";
import { signState, verifyState } from "./state";
import { encryptToken, decryptToken, entraTokenKeyConfigured } from "./crypto";
import { mapGraphUsersToTargets, planLeavers, graphEmail, type GraphUser, type ExistingTarget } from "./map";
import { exchangeCodeForTokens, refreshAccessToken, fetchAllUsers } from "./graph";
import { syncOrgDirectory } from "./sync";
import { EN, TR } from "../../client/src/i18n/catalog";

const ORIG = { ...process.env };
function clearEntraEnv() {
  for (const k of ["MS_ENTRA_CLIENT_ID", "MS_ENTRA_CLIENT_SECRET", "MS_ENTRA_REDIRECT_URI", "MS_ENTRA_AUTHORITY", "MS_ENTRA_SCOPES", "MS_ENTRA_TOKEN_KEY"]) {
    delete process.env[k];
  }
}
function setConfigured() {
  process.env.MS_ENTRA_CLIENT_ID = "client-abc";
  process.env.MS_ENTRA_CLIENT_SECRET = "secret-xyz";
  process.env.MS_ENTRA_REDIRECT_URI = "https://phishsimai.com/api/integrations/microsoft/callback";
  process.env.JWT_SECRET = "a-sufficiently-long-test-secret-value";
  process.env.MS_ENTRA_TOKEN_KEY = "another-long-token-encryption-key";
}

beforeEach(() => { clearEntraEnv(); process.env.JWT_SECRET = "a-sufficiently-long-test-secret-value"; });
afterEach(() => { process.env = { ...ORIG }; vi.restoreAllMocks(); });

describe("config / connection state machine", () => {
  it("entraConfigured is false until all three app credentials are set", () => {
    expect(entraConfigured()).toBe(false);
    process.env.MS_ENTRA_CLIENT_ID = "x";
    process.env.MS_ENTRA_CLIENT_SECRET = "y";
    expect(entraConfigured()).toBe(false); // redirect uri still missing
    process.env.MS_ENTRA_REDIRECT_URI = "https://h/cb";
    expect(entraConfigured()).toBe(true);
  });

  it("getEntraConfig defaults to the multi-tenant authority and the Graph read scopes", () => {
    setConfigured();
    const cfg = getEntraConfig()!;
    expect(cfg.authority).toBe("https://login.microsoftonline.com/organizations");
    expect(cfg.scopes).toEqual(DEFAULT_SCOPES);
    expect(cfg.scopes).toContain("https://graph.microsoft.com/User.Read.All");
    expect(cfg.scopes).toContain("offline_access");
  });

  it("buildAuthorizeUrl carries code flow, redirect, scope, state and admin consent", () => {
    setConfigured();
    const url = new URL(buildAuthorizeUrl(getEntraConfig()!, "STATE123"));
    expect(url.pathname).toContain("/oauth2/v2.0/authorize");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("redirect_uri")).toBe("https://phishsimai.com/api/integrations/microsoft/callback");
    expect(url.searchParams.get("state")).toBe("STATE123");
    expect(url.searchParams.get("prompt")).toBe("consent");
    expect(url.searchParams.get("scope")).toContain("User.Read.All");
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
});

describe("refresh-token encryption at rest", () => {
  it("encrypts and decrypts with the dedicated key", () => {
    process.env.MS_ENTRA_TOKEN_KEY = "another-long-token-encryption-key";
    expect(entraTokenKeyConfigured()).toBe(true);
    const blob = encryptToken("refresh-token-secret");
    expect(blob).not.toContain("refresh-token-secret");
    expect(blob.startsWith("v1.")).toBe(true);
    expect(decryptToken(blob)).toBe("refresh-token-secret");
  });
  it("falls back to JWT_SECRET when no dedicated key is set, but never to plaintext", () => {
    delete process.env.MS_ENTRA_TOKEN_KEY;
    process.env.JWT_SECRET = "a-sufficiently-long-test-secret-value";
    expect(entraTokenKeyConfigured()).toBe(true);
    expect(decryptToken(encryptToken("tok"))).toBe("tok");
    delete process.env.JWT_SECRET;
    expect(entraTokenKeyConfigured()).toBe(false);
    expect(() => encryptToken("tok")).toThrow();
  });
  it("detects tampering (auth tag)", () => {
    process.env.MS_ENTRA_TOKEN_KEY = "another-long-token-encryption-key";
    const blob = encryptToken("tok");
    const parts = blob.split(".");
    parts[3] = Buffer.from("evil").toString("base64url");
    expect(() => decryptToken(parts.join("."))).toThrow();
  });
});

describe("Graph user → target mapping with the verified-domain compliance floor", () => {
  const verifiedDomains = ["acme.com"];
  const users: GraphUser[] = [
    { id: "1", mail: "Jane.Doe@acme.com", displayName: "Jane Doe", jobTitle: "Analyst", department: "Finance", accountEnabled: true },
    { id: "2", mail: "ext@gmail.com", displayName: "Ext Person", accountEnabled: true },        // unverified domain → skip
    { id: "3", userPrincipalName: "bob@sub.acme.com", givenName: "Bob", surname: "Lee", accountEnabled: true }, // subdomain OK
    { id: "4", mail: "disabled@acme.com", displayName: "Gone User", accountEnabled: false },      // disabled → skip
    { id: "5", mail: "jane.doe@acme.com", displayName: "Jane Dup", accountEnabled: true },         // duplicate email → dedupe
    { id: "6", userPrincipalName: "guest#ext#@acme.com", accountEnabled: true },                   // non-routable UPN → no_email
  ];

  it("imports only enabled, verified-domain, deduped users and records skips with reasons", () => {
    const r = mapGraphUsersToTargets(users, { verifiedDomains, remainingCap: null });
    const emails = r.importable.map((m) => m.email).sort();
    expect(emails).toEqual(["bob@sub.acme.com", "jane.doe@acme.com"]);
    // Jane split from mail/displayName; Bob from given/surname
    const jane = r.importable.find((m) => m.email === "jane.doe@acme.com")!;
    expect(jane.firstName).toBe("Jane"); expect(jane.lastName).toBe("Doe");
    expect(jane.title).toBe("Analyst"); expect(jane.department).toBe("Finance");
    const reasons = r.skipped.map((s) => s.reason).sort();
    expect(reasons).toEqual(["disabled", "no_email", "unverified_domain"]);
    expect(r.skippedDomains).toEqual(["gmail.com"]);
  });

  it("fails CLOSED when the org has no verified domains (nothing importable)", () => {
    const r = mapGraphUsersToTargets(users, { verifiedDomains: [], remainingCap: null });
    expect(r.importable).toHaveLength(0);
    expect(r.skipped.length).toBeGreaterThan(0);
  });

  it("enforces the PS-GATE-01 cap: overflow is skipped:over_cap, never imported", () => {
    const r = mapGraphUsersToTargets(users, { verifiedDomains, remainingCap: 1 });
    expect(r.importable).toHaveLength(1);
    expect(r.skipped.some((s) => s.reason === "over_cap")).toBe(true);
  });

  it("graphEmail prefers mail, accepts a plain UPN, rejects non-routable UPNs", () => {
    expect(graphEmail({ id: "a", mail: "A@B.com" })).toBe("a@b.com");
    expect(graphEmail({ id: "a", userPrincipalName: "x@y.com" })).toBe("x@y.com");
    expect(graphEmail({ id: "a", userPrincipalName: "g#ext#@y.com" })).toBeNull();
    expect(graphEmail({ id: "a" })).toBeNull();
  });
});

describe("leaver handling (planLeavers)", () => {
  const existing: ExistingTarget[] = [
    { id: 10, email: "a@acme.com", source: "entra", externalId: "e-a", isActive: true },   // still enabled → keep
    { id: 11, email: "b@acme.com", source: "entra", externalId: "e-b", isActive: true },   // gone → deactivate
    { id: 12, email: "c@acme.com", source: "entra", externalId: "e-c", isActive: false },  // already inactive → skip
    { id: 13, email: "m@acme.com", source: "manual", externalId: null, isActive: true },   // manual → never touched
    { id: 14, email: "n@acme.com", source: "entra", externalId: null, isActive: true },    // entra w/o id → deactivate
  ];
  it("deactivates only active, entra-sourced rows no longer enabled in the directory", () => {
    const enabled = new Set(["e-a"]);
    const plan = planLeavers(existing, enabled);
    expect(plan.deactivateIds.sort()).toEqual([11, 14]);
  });
  it("never touches manual/CSV rows even when absent from the directory", () => {
    const plan = planLeavers(existing, new Set());
    expect(plan.deactivateIds).not.toContain(13);
  });
});

describe("Graph IO (mocked fetch — no live calls)", () => {
  function idToken(tid: string): string {
    const payload = Buffer.from(JSON.stringify({ tid })).toString("base64url");
    return `h.${payload}.s`;
  }
  it("exchangeCodeForTokens parses tokens and the tenant id from id_token", async () => {
    setConfigured();
    const fakeFetch = vi.fn(async () =>
      new Response(JSON.stringify({ access_token: "AT", refresh_token: "RT", expires_in: 3600, scope: "User.Read.All", id_token: idToken("tenant-123") }), { status: 200 }),
    );
    const t = await exchangeCodeForTokens(getEntraConfig()!, "code", fakeFetch as any);
    expect(t.accessToken).toBe("AT");
    expect(t.refreshToken).toBe("RT");
    expect(t.tenantId).toBe("tenant-123");
  });
  it("surfaces a token-endpoint error with Microsoft's code, no secret echoed", async () => {
    setConfigured();
    const fakeFetch = vi.fn(async () => new Response(JSON.stringify({ error: "invalid_grant", error_description: "AADSTS70000" }), { status: 400 }));
    await expect(refreshAccessToken(getEntraConfig()!, "stale", fakeFetch as any)).rejects.toThrow(/invalid_grant/);
  });
  it("fetchAllUsers follows @odata.nextLink across pages", async () => {
    const page1 = { value: [{ id: "1", mail: "a@acme.com" }], "@odata.nextLink": "https://graph.microsoft.com/v1.0/users?$skiptoken=abc" };
    const page2 = { value: [{ id: "2", mail: "b@acme.com" }] };
    const fakeFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(page1), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(page2), { status: 200 }));
    const users = await fetchAllUsers("AT", fakeFetch as any);
    expect(users.map((u) => u.id)).toEqual(["1", "2"]);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });
});

describe("catalog EN/TR parity for the new dir.* keys", () => {
  const dirKeys = Object.keys(EN).filter((k) => k.startsWith("dir."));
  it("has the directory-integration namespace", () => {
    expect(dirKeys.length).toBeGreaterThanOrEqual(20);
    expect(dirKeys).toContain("dir.title");
    expect(dirKeys).toContain("dir.notConfigured");
  });
  for (const k of ["dir.title", "dir.connect", "dir.complianceNote", "dir.syncNow", "dir.disconnectConfirm"]) {
    it(`${k} exists in EN and TR and TR is real Turkish (differs from EN)`, () => {
      expect(typeof EN[k]).toBe("string");
      expect(typeof TR[k]).toBe("string");
      expect(TR[k].length).toBeGreaterThan(0);
      expect(TR[k]).not.toBe(EN[k]);
    });
  }
  it("TR interpolation placeholders never exceed EN's for dir.* keys", () => {
    const ph = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).sort();
    for (const k of dirKeys) {
      const en = new Set(ph(EN[k]));
      for (const p of ph(TR[k])) expect(en.has(p), `TR ${k} adds ${p}`).toBe(true);
    }
  });
});

describe("syncOrgDirectory guards", () => {
  it("does nothing (ranSync:false) when the integration is not configured", async () => {
    clearEntraEnv();
    const out = await syncOrgDirectory(1, "manual");
    expect(out.ranSync).toBe(false);
    expect(out.reason).toBe("not_configured");
  });
});
