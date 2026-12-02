// PS-DARKWEB-01 — unit + contract tests. All PURE / offline (no live DNS): the provider
// parsers, the k-anonymity matcher, the dispatch selection, the feature flag, the risk-score
// component, and EN/TR catalog parity for the darkweb namespace.
import { describe, it, expect, afterEach } from "vitest";
import { parseXonAnalytics } from "./xposedornot";
import { parseHibpDomain } from "./hibp";
import { sha1Hex, splitHash, matchSuffix, runPasswordSignal } from "./pwnedPasswords";
import { selectProvider, passwordSignal } from "./dispatch";
import { isDarkwebEnabled } from "./flag";
import { mergeExposures, EMPTY_NOT_CHECKED, type NormalizedExposure } from "./types";
import { computeRiskScore, type RiskSignals } from "../ai/risk/riskEngine";
import { EN, TR } from "../../client/src/i18n/catalog";

const baseSignals: RiskSignals = { sent: 0, opened: 0, clicked: 0, submitted: 0, reported: 0, trainingCompleted: 0, daysSinceLastClick: null };

afterEach(() => { delete process.env.HIBP_API_KEY; delete process.env.DARKWEB_EXPOSURE_ENABLED; });

describe("XposedOrNot parser", () => {
  it("parses breaches_details into normalized metadata (name/date/dataClasses)", () => {
    const r = parseXonAnalytics({ ExposedBreaches: { breaches_details: [
      { breach: "Tesco", xposed_date: "2015", xposed_data: "Email addresses;Passwords" },
      { breach: "LinkedIn", xposed_date: 2012, xposed_data: "Email addresses" },
    ] } });
    expect(r.status).toBe("checked");
    expect(r.count).toBe(1); // per-email: 1 if exposed
    expect(r.breaches.map((b) => b.name).sort()).toEqual(["LinkedIn", "Tesco"]);
    const tesco = r.breaches.find((b) => b.name === "Tesco")!;
    expect(tesco.date).toBe("2015");
    expect(tesco.dataClasses).toEqual(["Email addresses", "Passwords"]);
  });
  it("treats a not-found response (null sections) as CHECKED and clean, not an error", () => {
    const r = parseXonAnalytics({ ExposedBreaches: null });
    expect(r.status).toBe("checked");
    expect(r.count).toBe(0);
    expect(r.breaches).toEqual([]);
  });
});

describe("HIBP domain parser", () => {
  it("counts breached aliases and unions breach names", () => {
    const r = parseHibpDomain({ alice: ["Adobe"], bob: ["Adobe", "Gawker"], carol: ["AshleyMadison"] });
    expect(r.status).toBe("checked");
    expect(r.count).toBe(3); // 3 breached aliases = 3 exposed credentials
    expect(r.breaches.map((b) => b.name)).toEqual(["Adobe", "AshleyMadison", "Gawker"]);
    expect(r.source).toBe("hibp");
  });
  it("an empty object (404 → {}) is CHECKED and clean", () => {
    const r = parseHibpDomain({});
    expect(r.status).toBe("checked");
    expect(r.count).toBe(0);
  });
});

describe("Pwned Passwords k-anonymity (offline primitives)", () => {
  it("sha1 of 'password' is the well-known hash and splits 5/35", () => {
    const h = sha1Hex("password");
    expect(h).toBe("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8");
    const { prefix, suffix } = splitHash(h);
    expect(prefix).toBe("5BAA6");
    expect(suffix).toBe("1E4C9B93F3F0682250B6CF8331B7EE68FD8");
    expect(suffix.length).toBe(35);
  });
  it("matchSuffix finds a positive count and ignores padded :0 lines", () => {
    const body = "1E4C9B93F3F0682250B6CF8331B7EE68FD8:9999999\r\nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA:0\r\n";
    expect(matchSuffix(body, "1E4C9B93F3F0682250B6CF8331B7EE68FD8")).toBe(9999999);
    expect(matchSuffix(body, "0000000000000000000000000000000000B")).toBe(0);
  });
  it("runPasswordSignal with no candidates is an honest available/checked:0 (never fabricated)", async () => {
    const s = await runPasswordSignal([]);
    expect(s.available).toBe(true);
    expect(s.checked).toBe(0);
    expect(s.pwned).toBe(0);
    expect(s.status).toBe("checked");
  });
});

describe("dispatch + flag", () => {
  it("defaults to XposedOrNot (email mode) with no key, flips to HIBP (domain mode) when key set", async () => {
    expect(selectProvider()).toMatchObject({ mode: "email", provider: { id: "xposedornot" } });
    process.env.HIBP_API_KEY = "test-key";
    expect(selectProvider()).toMatchObject({ mode: "domain", provider: { id: "hibp" } });
    // password signal is always available regardless of provider
    expect((await passwordSignal([])).available).toBe(true);
  });
  it("feature flag is ON by default and only OFF for explicit falsey values", () => {
    expect(isDarkwebEnabled()).toBe(true);
    for (const v of ["0", "false", "off", "no", "FALSE"]) { process.env.DARKWEB_EXPOSURE_ENABLED = v; expect(isDarkwebEnabled(), v).toBe(false); }
    process.env.DARKWEB_EXPOSURE_ENABLED = "1"; expect(isDarkwebEnabled()).toBe(true);
  });
});

describe("mergeExposures", () => {
  it("sums counts and dedups breach names across checked parts", () => {
    const a: NormalizedExposure = { count: 1, breaches: [{ name: "Adobe", date: "2013", dataClasses: ["Passwords"] }], source: "xposedornot", checkedAt: "x", status: "checked" };
    const b: NormalizedExposure = { count: 1, breaches: [{ name: "Adobe", date: null, dataClasses: ["Email"] }, { name: "Dropbox", date: "2012", dataClasses: [] }], source: "xposedornot", checkedAt: "x", status: "checked" };
    const m = mergeExposures([a, b], "xposedornot");
    expect(m.count).toBe(2);
    expect(m.breaches.map((x) => x.name)).toEqual(["Adobe", "Dropbox"]);
    expect(m.breaches.find((x) => x.name === "Adobe")!.dataClasses.sort()).toEqual(["Email", "Passwords"]);
  });
  it("is NOT_CHECKED when nothing was successfully checked (never fabricate)", () => {
    const m = mergeExposures([EMPTY_NOT_CHECKED("xposedornot", "429")], "xposedornot");
    expect(m.status).toBe("not_checked");
    expect(m.count).toBe(0);
  });
});

describe("risk-score breach component", () => {
  it("a signal-free call scores EXACTLY as before (no breach factor key)", () => {
    const r = computeRiskScore({ ...baseSignals, sent: 10, clicked: 4 });
    expect("breachExposure" in r.factors).toBe(false);
  });
  it("dark-web exposure raises an otherwise-identical score", () => {
    const clean = computeRiskScore({ ...baseSignals, sent: 10, clicked: 4 });
    const exposed = computeRiskScore({ ...baseSignals, sent: 10, clicked: 4, breachCount: 3 });
    expect(exposed.riskScore).toBeGreaterThan(clean.riskScore);
    expect(exposed.factors.breachExposure).toBeGreaterThan(0);
    expect(exposed.rationale.join(" ")).toMatch(/breach/i);
  });
  it("exposure raises risk above the neutral 50 even with no simulation history", () => {
    const r = computeRiskScore({ ...baseSignals, breachCount: 2 });
    expect(r.riskScore).toBeGreaterThan(50);
  });
  it("writes a Turkish breach rationale when language is tr", () => {
    const r = computeRiskScore({ ...baseSignals, sent: 5, breachCount: 1 }, "tr");
    expect(r.rationale.join(" ")).toMatch(/ihlal|karanlık ağ/i);
  });
});

describe("EN/TR catalog parity for the darkweb namespace", () => {
  const keys = Object.keys(EN).filter((k) => k.startsWith("darkweb."));
  it("has darkweb keys present in both EN and TR", () => {
    expect(keys.length).toBeGreaterThanOrEqual(15);
    for (const k of keys) expect(k in TR, `TR missing ${k}`).toBe(true);
  });
  it("TR is real Turkish (differs from EN, carries ç ğ ı İ ö ş ü)", () => {
    const joined = keys.map((k) => TR[k]).join(" ");
    for (const ch of ["ç", "ğ", "ı", "İ", "ö", "ş", "ü"]) expect(joined, ch).toContain(ch);
    expect(TR["darkweb.title"]).toBe("Karanlık Ağ Maruziyeti");
    expect(TR["darkweb.title"]).not.toBe(EN["darkweb.title"]);
  });
  it("TR introduces no placeholder EN lacks", () => {
    const ph = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).sort();
    for (const k of keys) {
      const en = new Set(ph(EN[k]));
      for (const p of ph(TR[k])) expect(en.has(p), `${k}: TR adds ${p}`).toBe(true);
    }
  });
});
