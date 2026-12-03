// ─────────────────────────────────────────────────────────────────────────────
//  PS-MSP-WL-01 — the single source of truth for "whose brand does this org's
//  client-facing deliverable carry?".
//
//  An MSP resells PhishSim to many clients. A report/certificate handed to a client must present
//  under the right brand. Resolution order, most-specific first:
//    1. the client's OWN per-client brand (msp_customer_orgs.brand*) — set by the partner per client
//    2. the managing MSP tenant's brand (msp_tenants.brand*) — one partner brand for its whole book
//    3. the org's own uploaded logo (organizations.logoUrl) — a direct (non-MSP) customer
//    4. "PhishSim AI" — the vendor default
//
//  Only the BRAND (name / logo / colour) is resolved here. Every factual number on the deliverable
//  is computed elsewhere and is identical regardless of whose name sits on it — the honesty floor.
// ─────────────────────────────────────────────────────────────────────────────
import { eq } from "drizzle-orm";
import { getDb, getOrgById } from "../db";

export interface ResolvedBrand {
  /** Display name for the deliverable; never empty. */
  brandName: string;
  /** Logo URL to embed, or null (callers render text-only on null — never a broken image). */
  logoUrl: string | null;
  /** Primary brand colour hex, or null. */
  primaryColor: string | null;
  /** True when nothing white-labelled it and it falls back to the PhishSim vendor brand. */
  isDefault: boolean;
}

export const DEFAULT_BRAND_NAME = "PhishSim AI";

/**
 * Resolve the brand an org's client-facing deliverables present under. Best-effort and never
 * throws: any lookup failure degrades to the vendor default, never a blank or broken brand.
 */
export async function resolveOrgBrand(orgId: number): Promise<ResolvedBrand> {
  let brandName = "";
  let logoUrl: string | null = null;
  let primaryColor: string | null = null;
  try {
    const db = await getDb();
    if (db) {
      const { mspCustomerOrgs, mspTenants } = await import("../../drizzle/schema");
      // 1 — per-client brand (and, via its MSP tenant, the partner brand as fallback)
      const [link] = await db.select().from(mspCustomerOrgs).where(eq(mspCustomerOrgs.orgId, orgId)).limit(1);
      if (link) {
        brandName = (link.brandName || "").trim();
        logoUrl = link.brandLogoUrl || null;
        primaryColor = link.brandPrimaryColor || null;
        // 2 — fill any gap from the managing MSP tenant's own brand
        if (!brandName || !logoUrl || !primaryColor) {
          const [tenant] = await db.select().from(mspTenants).where(eq(mspTenants.id, link.mspTenantId)).limit(1);
          if (tenant) {
            if (!brandName) brandName = (tenant.brandName || "").trim();
            if (!logoUrl) logoUrl = tenant.brandLogoUrl || null;
            if (!primaryColor) primaryColor = tenant.brandPrimaryColor || null;
          }
        }
      }
    }
    // 3 — a direct customer's own uploaded logo, if nothing above supplied one
    if (!logoUrl) {
      const org = await getOrgById(orgId);
      if (org?.logoUrl) logoUrl = org.logoUrl;
    }
  } catch {
    /* degrade to vendor default below */
  }
  const isDefault = brandName.length === 0;
  return {
    brandName: brandName || DEFAULT_BRAND_NAME,
    logoUrl,
    primaryColor,
    isDefault,
  };
}
