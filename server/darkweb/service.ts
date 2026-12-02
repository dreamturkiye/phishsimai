// PS-DARKWEB-01 — the service layer: consent-gated refresh + read, and the Human Risk feed.
//
// CONSENT (hard rule): we only ever check the org's OWN enrolled users / verified domains —
// reusing the existing enrollment-consent model (enrolledTargets) and org_verified_domains.
// We NEVER check an unverified third-party domain or a non-enrolled address.
//
// PROVENANCE (hard rule): every snapshot carries source + checkedAt + status. If the provider
// is unavailable we persist a NOT_CHECKED org rollup — we never fabricate a count. We store
// only counts + breach metadata, never a credential value.
import { enrolledTargets } from "../ai/autopilot/autopilot";
import { getVerifiedDomains } from "../db";
import { selectProvider, passwordSignal } from "./dispatch";
import { mergeExposures, EMPTY_NOT_CHECKED, type NormalizedExposure } from "./types";
import { ORG_SCOPE, targetScope, writeSnapshot, readSnapshot } from "./db";
import type { PasswordSignal } from "./types";

// XposedOrNot free tier is rate-limited per IP (2/s, 25/hour, 100/day). Cap the fan-out per
// refresh and space the calls so a large org never trips the cap and poisons the result.
const MAX_EMAILS_PER_REFRESH = 40;
const EMAIL_SPACING_MS = 600;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface ExposureResult {
  org: NormalizedExposure;
  /** Per-target exposure (only those with a CHECKED result), for risk + drill-down. */
  perTarget: { targetId: number; email: string; exposure: NormalizedExposure }[];
  passwordSignal: PasswordSignal;
  /** How many enrolled credentials were in scope for this check. */
  scopeSize: number;
}

/**
 * Re-query the breach source for an org and persist the snapshots. Returns the fresh result.
 * Degrades to a NOT_CHECKED org snapshot on any failure or when there is nothing to check.
 */
export async function refreshExposure(orgId: number): Promise<ExposureResult> {
  const { provider, mode } = selectProvider();
  const pwSignal = await passwordSignal([]); // no stored credentials to check — honest checked:0

  let org: NormalizedExposure;
  const perTarget: ExposureResult["perTarget"] = [];
  let scopeSize = 0;

  try {
    if (mode === "domain" && provider.domainExposure) {
      // HIBP (Pro): check each VERIFIED domain.
      const domains = await getVerifiedDomains(orgId);
      scopeSize = domains.length;
      if (domains.length === 0) {
        org = EMPTY_NOT_CHECKED(provider.id, "no verified domains enrolled");
      } else {
        const parts: NormalizedExposure[] = [];
        for (const d of domains) parts.push(await provider.domainExposure(d));
        org = mergeExposures(parts, provider.id);
      }
    } else if (provider.emailExposure) {
      // XposedOrNot (free): check each ENROLLED, active email (consent) and aggregate.
      const { targets } = await enrolledTargets(orgId);
      scopeSize = targets.length;
      if (targets.length === 0) {
        org = EMPTY_NOT_CHECKED(provider.id, "no enrolled targets");
      } else {
        const slice = targets.slice(0, MAX_EMAILS_PER_REFRESH);
        const parts: NormalizedExposure[] = [];
        for (let i = 0; i < slice.length; i++) {
          const t = slice[i];
          const ex = await provider.emailExposure(t.email);
          parts.push(ex);
          if (ex.status === "checked") {
            perTarget.push({ targetId: t.id, email: t.email, exposure: ex });
          }
          if (i < slice.length - 1) await sleep(EMAIL_SPACING_MS);
        }
        org = mergeExposures(parts, provider.id);
        if (slice.length < targets.length && org.status === "checked") {
          org.note = `checked ${slice.length} of ${targets.length} enrolled credentials this run`;
        }
      }
    } else {
      org = EMPTY_NOT_CHECKED("none", "no provider available");
    }
  } catch (e) {
    org = EMPTY_NOT_CHECKED(provider.id, e instanceof Error ? e.message : "error");
  }

  // Persist the org rollup + each per-target row (counts + metadata only).
  await writeSnapshot(orgId, ORG_SCOPE, org);
  for (const pt of perTarget) await writeSnapshot(orgId, targetScope(pt.targetId), pt.exposure);

  // Feed the exposure into the Human Risk Score for every exposed target (best-effort; never blocks).
  void feedRiskScore(orgId, perTarget);

  return { org, perTarget, passwordSignal: pwSignal, scopeSize };
}

/** Recalculate the risk profile for exposed targets so the breach component is reflected. */
async function feedRiskScore(orgId: number, perTarget: ExposureResult["perTarget"]): Promise<void> {
  try {
    const exposed = perTarget.filter((p) => p.exposure.count > 0);
    if (exposed.length === 0) return;
    const { recalculateRiskProfile } = await import("../ai/risk/riskEngine");
    for (const p of exposed) {
      await recalculateRiskProfile(orgId, p.targetId, "open").catch(() => {});
    }
  } catch {
    /* risk feed is best-effort; the snapshot is already written */
  }
}

/** Read the cached org rollup for the panel. Returns a NOT_CHECKED stub if nothing is cached yet. */
export async function getExposure(orgId: number): Promise<NormalizedExposure> {
  const row = await readSnapshot(orgId, ORG_SCOPE);
  if (!row) return { count: 0, breaches: [], source: "none", checkedAt: new Date().toISOString(), status: "not_checked", note: "not checked yet" };
  return {
    count: row.count,
    breaches: Array.isArray(row.breaches) ? row.breaches : [],
    source: row.source as NormalizedExposure["source"],
    checkedAt: (row.checkedAt instanceof Date ? row.checkedAt : new Date(row.checkedAt)).toISOString(),
    status: row.status as NormalizedExposure["status"],
    ...(row.note ? { note: row.note } : {}),
  };
}
