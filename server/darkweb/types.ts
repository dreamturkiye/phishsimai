// PS-DARKWEB-01 — Dark Web Exposure provider abstraction.
//
// The product shows a per-org "Dark Web Exposure" / "Karanlık Ağ Maruziyeti" panel:
// how many of the org's own credentials appear in known breaches, feeding the count
// into the Human Risk Score. It is FREE TO ALL TIERS (the data sources are free) and
// is NOT gated behind a paywall.
//
// This file defines the SOURCE-AGNOSTIC contract. A provider is any object that can
// answer `emailExposure(email)` and/or `domainExposure(domain)` with a NORMALIZED
// result. The UI and the service layer only ever see `NormalizedExposure`, so the
// underlying source (XposedOrNot free API now, HIBP Pro later) swaps without touching
// anything above `dispatch.ts`.
//
// PROVENANCE DISCIPLINE (hard rule): every result carries `source` + `checkedAt`, and
// on any API failure the status is NOT_CHECKED — a count is NEVER fabricated. We store
// only counts + breach METADATA (name / date / dataClasses). Raw breached passwords or
// any credential value are NEVER stored or returned.

/** One breach a credential appears in. `date` is a year or ISO date string as the source gives it. */
export interface BreachRef {
  name: string;
  date: string | null;
  /** Kinds of data exposed (e.g. "Email addresses", "Passwords"). Metadata only — never values. */
  dataClasses: string[];
}

/**
 * "checked"     — we successfully queried the source (count may be 0 = clean).
 * "not_checked" — the source was unavailable / errored / not configured; the count is UNKNOWN.
 *                 The UI shows a NOT_CHECKED state; we never pretend 0 in this case.
 */
export type ExposureStatus = "checked" | "not_checked";

export type ExposureSource = "xposedornot" | "hibp" | "none";

/** The normalized shape every provider returns and the whole app consumes. */
export interface NormalizedExposure {
  /** Number of the org's checked credentials that appear in >=1 breach. 0 when clean. */
  count: number;
  /** De-duplicated breach metadata across everything checked. */
  breaches: BreachRef[];
  source: ExposureSource;
  checkedAt: string; // ISO timestamp
  status: ExposureStatus;
  /** Optional provider note surfaced for support/debug (e.g. "rate limited", "404 no breaches"). */
  note?: string;
}

/**
 * A breach data source. Either method may be absent (not every source supports both);
 * `dispatch.ts` picks what to call. Implementations MUST fail closed to a NOT_CHECKED
 * result on any error — they never throw into the hot path.
 */
export interface BreachProvider {
  readonly id: ExposureSource;
  /** Per-email check (XposedOrNot free; HIBP breachedaccount with key). */
  emailExposure?(email: string): Promise<NormalizedExposure>;
  /** Verified-domain check (HIBP breachedDomain with key; XposedOrNot domain-breaches with key). */
  domainExposure?(domain: string): Promise<NormalizedExposure>;
}

/** Result of the free Pwned Passwords k-anonymity signal (never needs a key). */
export interface PasswordSignal {
  /** Whether the capability is wired and reachable (independent of any candidate). */
  available: boolean;
  /** How many candidate secrets were checked (0 at org-snapshot time — we store no passwords). */
  checked: number;
  /** How many of the checked candidates appeared in the Pwned Passwords corpus. */
  pwned: number;
  source: "pwned_passwords";
  status: ExposureStatus;
  note?: string;
}

export const EMPTY_NOT_CHECKED = (source: ExposureSource, note?: string): NormalizedExposure => ({
  count: 0,
  breaches: [],
  source,
  checkedAt: new Date().toISOString(),
  status: "not_checked",
  ...(note ? { note } : {}),
});

/** Merge several normalized results into one org-level rollup (dedup breaches by name). */
export function mergeExposures(parts: NormalizedExposure[], source: ExposureSource): NormalizedExposure {
  const checked = parts.filter((p) => p.status === "checked");
  // If nothing was actually checked, the whole rollup is honestly NOT_CHECKED.
  if (checked.length === 0) {
    return EMPTY_NOT_CHECKED(source, parts.find((p) => p.note)?.note);
  }
  const byName = new Map<string, BreachRef>();
  let count = 0;
  for (const p of checked) {
    count += p.count;
    for (const b of p.breaches) {
      const key = b.name.toLowerCase();
      const prev = byName.get(key);
      if (!prev) {
        byName.set(key, { name: b.name, date: b.date, dataClasses: [...b.dataClasses] });
      } else {
        // union the dataClasses, keep the earliest/first date we saw
        const merged = new Set([...prev.dataClasses, ...b.dataClasses]);
        prev.dataClasses = [...merged];
        if (!prev.date && b.date) prev.date = b.date;
      }
    }
  }
  return {
    count,
    breaches: [...byName.values()].sort((a, b) => a.name.localeCompare(b.name)),
    source,
    checkedAt: new Date().toISOString(),
    status: "checked",
  };
}
