// PS-DARKWEB-01 — Have I Been Pwned provider (Pro drop-in; used ONLY if HIBP_API_KEY is set).
//
// Verified against the official HIBP v3 docs (2026-12):
//   Domain search: `GET https://haveibeenpwned.com/api/v3/breachedDomain/{domain}`
//     headers: `hibp-api-key: <key>` (REQUIRED) and a `user-agent` (REQUIRED; a missing
//     one yields 403). The domain must be VERIFIED on the HIBP account, or 403.
//     200 → a JSON object mapping each breached alias to its breach names:
//         { "alias1": ["Adobe"], "alias2": ["Adobe","Gawker"] }
//     404 → no addresses on the domain appear in any breach (a CHECKED, count-0 result).
//
// We NEVER scrape HIBP web pages — this is the documented API only. The key is read from
// the environment at call time so adding it is a zero-code upgrade (dispatch.ts flips to
// HIBP automatically). On any error we fail closed to NOT_CHECKED.
//
// NOTE: breach METADATA (names) is what the domain endpoint returns; it does not return a
// full breach date/dataClasses per alias, so those are left null/[] here. A later pass can
// enrich names via the free `/breaches` catalogue; we do not fabricate them.
import type { BreachProvider, BreachRef, NormalizedExposure } from "./types";
import { EMPTY_NOT_CHECKED } from "./types";

const BASE = "https://haveibeenpwned.com/api/v3";
const TIMEOUT_MS = 12_000;

export function hibpApiKey(): string | null {
  const k = (process.env.HIBP_API_KEY || "").trim();
  return k.length > 0 ? k : null;
}

/** Parse the breachedDomain alias→breaches map into our normalized shape. PURE — unit-tested. */
export function parseHibpDomain(json: unknown): NormalizedExposure {
  const checkedAt = new Date().toISOString();
  const map = (json ?? {}) as Record<string, unknown>;
  const aliases = Object.keys(map);
  // count = number of exposed credentials (breached aliases on the domain).
  const names = new Set<string>();
  for (const a of aliases) {
    const arr = map[a];
    if (Array.isArray(arr)) for (const n of arr) if (typeof n === "string" && n.trim()) names.add(n.trim());
  }
  const breaches: BreachRef[] = [...names].sort().map((name) => ({ name, date: null, dataClasses: [] }));
  return { count: aliases.length, breaches, source: "hibp", checkedAt, status: "checked" };
}

async function fetchDomain(domain: string, key: string): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`${BASE}/breachedDomain/${encodeURIComponent(domain)}`, {
      method: "GET",
      headers: {
        "hibp-api-key": key,
        "user-agent": "PhishSimAI-DarkWebExposure/1.0",
        Accept: "application/json",
      },
      signal: ctrl.signal,
    });
    if (r.status === 404) return {}; // no breached addresses on this domain → clean
    if (!r.ok) {
      const err = new Error(`hibp ${r.status}`) as Error & { httpStatus: number };
      err.httpStatus = r.status;
      throw err;
    }
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

export const hibpProvider: BreachProvider = {
  id: "hibp",
  async domainExposure(domain: string): Promise<NormalizedExposure> {
    const key = hibpApiKey();
    if (!key) return EMPTY_NOT_CHECKED("hibp", "HIBP_API_KEY not set");
    const dom = String(domain || "").trim().toLowerCase().replace(/^@/, "");
    if (!dom) return EMPTY_NOT_CHECKED("hibp", "empty domain");
    try {
      const json = await fetchDomain(dom, key);
      return parseHibpDomain(json);
    } catch (e) {
      const status = (e as { httpStatus?: number }).httpStatus;
      const note = status === 403 ? "domain not verified on HIBP account (403)"
        : status === 429 ? "rate limited (429)"
        : e instanceof Error ? e.message : "error";
      return EMPTY_NOT_CHECKED("hibp", note);
    }
  },
};
