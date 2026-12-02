// PS-DARKWEB-01 — XposedOrNot provider (DEFAULT, free, no API key).
//
// Verified against the official XposedOrNot API docs (2026-12): the per-email
// endpoint `GET https://api.xposedornot.com/v1/breach-analytics?email={email}` is
// FREE and needs NO key (only the *domain* endpoints require a key). Terms: free for
// this use; per-IP rate limits are 2/second, 25/hour, 100/day — exceeding returns 429.
//
// We check each ENROLLED org email (we already have enrollment consent for those) and
// aggregate upstream in service.ts. "Not found" returns HTTP 200 with the sections
// null — that is a real CHECKED result with count 0 (clean), NOT an error.
//
// Response shape consumed (docs): `ExposedBreaches.breaches_details[]` each with
//   `breach`  — breach name
//   `xposed_date` — a YEAR string
//   `xposed_data` — a ';'-separated list of exposed data kinds
// Anything unexpected is treated as NOT_CHECKED (never fabricate a count).
import type { BreachProvider, BreachRef, NormalizedExposure } from "./types";
import { EMPTY_NOT_CHECKED } from "./types";

const BASE = "https://api.xposedornot.com/v1";
const TIMEOUT_MS = 10_000;

interface XonBreachDetail {
  breach?: string;
  xposed_date?: string | number;
  xposed_data?: string;
}
interface XonAnalytics {
  ExposedBreaches?: { breaches_details?: XonBreachDetail[] } | null;
}

/** Parse XposedOrNot's breach-analytics JSON into our normalized shape. PURE — unit-tested. */
export function parseXonAnalytics(json: unknown): NormalizedExposure {
  const checkedAt = new Date().toISOString();
  const data = json as XonAnalytics | null;
  const details = data?.ExposedBreaches?.breaches_details;
  // Clean: a 200 with no ExposedBreaches (XON returns nulls when an email is not found).
  if (!details || !Array.isArray(details) || details.length === 0) {
    return { count: 0, breaches: [], source: "xposedornot", checkedAt, status: "checked" };
  }
  const breaches: BreachRef[] = details
    .filter((d) => typeof d?.breach === "string" && d.breach.trim())
    .map((d) => ({
      name: String(d.breach).trim(),
      date: d.xposed_date != null && String(d.xposed_date).trim() ? String(d.xposed_date).trim() : null,
      dataClasses: typeof d.xposed_data === "string"
        ? d.xposed_data.split(";").map((s) => s.trim()).filter(Boolean)
        : [],
    }));
  // count here is per-email: 1 if this email is in any breach (service.ts sums across emails).
  return {
    count: breaches.length > 0 ? 1 : 0,
    breaches,
    source: "xposedornot",
    checkedAt,
    status: "checked",
  };
}

async function fetchJson(url: string): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json", "User-Agent": "PhishSimAI-DarkWebExposure/1.0" },
      signal: ctrl.signal,
    });
    // 404 == "Not found" (email not in any breach) → treat as an empty CHECKED result.
    if (r.status === 404) return {};
    if (!r.ok) {
      const err = new Error(`xposedornot ${r.status}`) as Error & { httpStatus: number };
      err.httpStatus = r.status;
      throw err;
    }
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

export const xposedOrNotProvider: BreachProvider = {
  id: "xposedornot",
  async emailExposure(email: string): Promise<NormalizedExposure> {
    const addr = String(email || "").trim();
    if (!addr) return EMPTY_NOT_CHECKED("xposedornot", "empty email");
    try {
      const json = await fetchJson(`${BASE}/breach-analytics?email=${encodeURIComponent(addr)}`);
      return parseXonAnalytics(json);
    } catch (e) {
      const status = (e as { httpStatus?: number }).httpStatus;
      const note = status === 429 ? "rate limited (429)" : e instanceof Error ? e.message : "error";
      return EMPTY_NOT_CHECKED("xposedornot", note);
    }
  },
};
