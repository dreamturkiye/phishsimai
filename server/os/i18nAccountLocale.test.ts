import { describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { getTableColumns } from "drizzle-orm";
import { users } from "../../drizzle/schema";
import { resolveLocale, accountLocaleOf } from "../../client/src/i18n";
import type { TrpcContext } from "../_core/context";

// PS-I18N-APP (2026-12-01): account-level locale persistence. The prod column users.locale was
// applied + verified 2026-12-01 (udt `language`, NOT NULL, default 'en'); this pass wires it into
// the Drizzle schema, a tRPC setter, auth.me, and the AppLayout EN/TR toggle.

vi.mock("../db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
  setUserLocale: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../seed", () => ({ BUILT_IN_TEMPLATES: [], BUILT_IN_TRAINING_MODULES: [] }));
vi.mock("../os/crmLink", () => ({
  markLeadTrial: vi.fn().mockResolvedValue(false),
  linkStripeCustomerToLead: vi.fn().mockResolvedValue(false),
}));
vi.mock("../_core/heartbeat", () => ({
  createHeartbeatJob: vi.fn(),
  deleteHeartbeatJob: vi.fn(),
  listHeartbeatJobs: vi.fn().mockResolvedValue({ total: 0, actorUserId: "", jobs: [] }),
  updateHeartbeatJob: vi.fn(),
}));

const clientDir = join(__dirname, "../../client/src");
const read = (f: string) => readFileSync(join(clientDir, f), "utf8");

function ctxFor(user: TrpcContext["user"]): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}
const sampleUser = (locale: "en" | "es" | "tr" = "en"): NonNullable<TrpcContext["user"]> => ({
  id: 7,
  openId: "u-7",
  email: "u7@example.com",
  name: "U Seven",
  loginMethod: "manus",
  role: "user",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
  passwordHash: null,
  locale,
});

describe("PS-I18N-APP — users.locale schema field", () => {
  it("drizzle users schema has `locale` matching the applied prod column (enum language, NOT NULL, default 'en')", () => {
    const cols = getTableColumns(users);
    const col = cols.locale;
    expect(col).toBeDefined();
    expect(col.name).toBe("locale");
    expect(col.notNull).toBe(true);
    expect(col.default).toBe("en");
    expect(col.enumValues).toEqual(["en", "es", "tr"]);
  });

  it("no new drizzle/pg migration was generated for the hand-applied column", () => {
    const dir = join(__dirname, "../../drizzle/pg");
    const hits = readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .filter((f) => /ALTER TABLE "users"[^;]*"locale"/.test(readFileSync(join(dir, f), "utf8")));
    expect(hits).toEqual([]);
  });
});

describe("PS-I18N-APP — users.setLocale tRPC setter", () => {
  it("persists the locale for the signed-in user and echoes it", async () => {
    const db = await import("../db");
    const { appRouter } = await import("../routers");
    const caller = appRouter.createCaller(ctxFor(sampleUser("en")));
    const out = await caller.users.setLocale({ locale: "tr" });
    expect(out).toEqual({ locale: "tr" });
    expect(db.setUserLocale).toHaveBeenCalledWith(7, "tr");
  });

  it("rejects non-UI locales and anonymous callers", async () => {
    const { appRouter } = await import("../routers");
    const caller = appRouter.createCaller(ctxFor(sampleUser("en")));
    // 'es' exists in the DB enum but is not a UI locale — the app only ever writes en|tr.
    await expect(caller.users.setLocale({ locale: "es" as unknown as "en" })).rejects.toThrow();
    const anon = appRouter.createCaller(ctxFor(null));
    await expect(anon.users.setLocale({ locale: "tr" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("auth.me exposes the saved locale (raw user row)", async () => {
    const { appRouter } = await import("../routers");
    const me = await appRouter.createCaller(ctxFor(sampleUser("tr"))).auth.me();
    expect(me?.locale).toBe("tr");
  });
});

describe("PS-I18N-APP — initialization prefers the account locale", () => {
  it("account locale wins over the browser cache and the /tr arrival", () => {
    expect(resolveLocale({ account: "tr", saved: "en", pathname: "/" })).toBe("tr");
    expect(resolveLocale({ account: "en", saved: "tr", pathname: "/tr" })).toBe("en");
  });

  it("without an account locale the PS-I18N-02 rules are unchanged (saved → /tr → en)", () => {
    expect(resolveLocale({ account: null, saved: "tr", pathname: "/" })).toBe("tr");
    expect(resolveLocale({ account: undefined, saved: null, pathname: "/tr" })).toBe("tr");
    expect(resolveLocale({ account: "es", saved: null, pathname: "/tr/fiyat" })).toBe("tr");
    expect(resolveLocale({ saved: null, pathname: "/" })).toBe("en");
    expect(resolveLocale({ saved: "garbage", pathname: "/" })).toBe("en");
  });

  it("accountLocaleOf narrows to en|tr only", () => {
    expect(accountLocaleOf("tr")).toBe("tr");
    expect(accountLocaleOf("en")).toBe("en");
    expect(accountLocaleOf("es")).toBeNull();
    expect(accountLocaleOf(null)).toBeNull();
    expect(accountLocaleOf(undefined)).toBeNull();
  });

  it("LocaleProvider adopts the account locale into state + the ps_locale cache without a server write", () => {
    const src = read("i18n/index.tsx");
    expect(src).toContain("adoptAccountLocale");
    const body = src.slice(src.indexOf("const adoptAccountLocale = useCallback"), src.indexOf("const t = useCallback"));
    expect(body).toContain("accountLocaleOf(accountLocale)");
    expect(body).toContain("window.localStorage.setItem(LOCALE_KEY, l)");
    expect(body).not.toContain("mutate");
  });
});

describe("PS-I18N-APP — AppLayout EN/TR toggle persists to the account", () => {
  const src = read("components/AppLayout.tsx");

  it("the toggle calls the setter (via persistLocale) instead of only the local setLocale", () => {
    expect(src).toContain("trpc.users.setLocale.useMutation(");
    expect(src).toMatch(/onClick=\{\(\) => persistLocale\(lc\)\}/);
    expect(src).not.toMatch(/onClick=\{\(\) => setLocale\(lc\)\}/);
    const persist = src.slice(src.indexOf("const persistLocale = "), src.indexOf("};", src.indexOf("const persistLocale = ")));
    expect(persist).toContain("setLocale(lc)"); // instant local cache first
    expect(persist).toContain("setLocaleMutation.mutate({ locale: lc })");
    expect(persist).toContain("if (isAuthenticated)"); // never fires for an anonymous visitor
  });

  it("adopts the signed-in account's locale once per user when `me` resolves", () => {
    expect(src).toContain("adoptAccountLocale(user.locale)");
    expect(src).toContain("adoptedForUserId.current === user.id");
  });

  it("PS-I18N-02 stays intact: the landing you arrive on still writes ps_locale", () => {
    const home = read("pages/Home.tsx");
    expect(home).toContain('window.localStorage.setItem("ps_locale", t.lang === "tr" ? "tr" : "en")');
  });
});
