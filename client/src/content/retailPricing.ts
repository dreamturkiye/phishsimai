// PS-PRICE-RETAIL (2026-11-30): competitor-aligned retail pricing — the DISPLAY-ONLY source of
// truth for the public landing (/ and /tr). Kaan-approved numbers.
//
// ⚠️ CRITICAL — billing safety. These prices are NOT wired to a live Stripe paid checkout. Stripe
// still holds the OLD prices ($149/$299/$749/$1499); a customer must never be charged the old
// amount while seeing the new one. Every retail tier CTA therefore routes to the 30-day free trial
// (no credit card) or to contact — NEVER an immediate paid charge at the displayed number.
//
// How the price guard stays honest without being weakened:
//  • Finn (server/os/agents/finn.ts) keeps enforcing Stripe-match on every surface actually wired
//    to live checkout / that quotes what we CHARGE (salesReplies, janet, abTest, in-app billing).
//    Its plan-word audit is untouched; it still flags any Stripe-plan price that drifts from Stripe.
//  • These retail numbers are size-based ("50 users"), not Stripe plan names, so they are NOT a
//    Stripe-plan claim — there is nothing to match against Stripe yet (sync pending).
//  • They are guarded instead by server/os/agents/retailDisplayPricing.test.ts: the on-page prices
//    must equal THIS source of truth, the SOT must be marked display-only, and no retail CTA may
//    initiate a Stripe charge (trial/contact only).
//  • Stripe sync is tracked as PS-PRICE-RETAIL-SYNC in docs/OPEN-COMMITMENTS.md (owner: Kaan).
export const RETAIL_DISPLAY_ONLY = true as const;
export const RETAIL_STRIPE_SYNC_PENDING = true as const;

// PS-PRICE-RETAIL-ANNUAL (2026-12-01): annual billing = 10 months' price (2 months free). The
// annual number is DERIVED here from the monthly SOT (priceUsd × RETAIL_ANNUAL_MONTHS) — there is
// no hardcoded second number anywhere. Annual is display-only too: the toggle only changes the
// number shown; every CTA still routes to the 30-day free trial or contact, never a paid checkout.
export const RETAIL_ANNUAL_MONTHS = 10 as const;

export type RetailCta = "trial" | "contact";
export interface RetailTier {
  /** Seat cap; null = the 250+ custom tier. */
  users: number | null;
  /** Intended retail price in USD/month; null = contact (no number shown). */
  priceUsd: number | null;
  /** The exact string shown on the page for this tier's price, e.g. "$99". "" for the contact tier. */
  priceLabel: string;
  /** Annual list price in USD = priceUsd × RETAIL_ANNUAL_MONTHS (2 months free). null = contact. Derived. */
  annualUsd: number | null;
  /** The exact annual string shown, e.g. "$990". "" for the contact tier. Derived from annualUsd — never hardcoded. */
  annualLabel: string;
  /** trial = 30-day free trial (no card); contact = sales email. NEVER a paid Stripe checkout. */
  cta: RetailCta;
  highlight: boolean;
}

// Monthly is the single source of truth; annual is computed, so the two can never drift.
const RETAIL_BASE: Omit<RetailTier, "annualUsd" | "annualLabel">[] = [
  { users: 25,   priceUsd: 49,   priceLabel: "$49",  cta: "trial",   highlight: false },
  { users: 50,   priceUsd: 99,   priceLabel: "$99",  cta: "trial",   highlight: false },
  { users: 100,  priceUsd: 179,  priceLabel: "$179", cta: "trial",   highlight: true  },
  { users: 250,  priceUsd: 399,  priceLabel: "$399", cta: "trial",   highlight: false },
  { users: null, priceUsd: null, priceLabel: "",     cta: "contact", highlight: false },
];

export const RETAIL_TIERS: RetailTier[] = RETAIL_BASE.map((t) => {
  const annualUsd = t.priceUsd === null ? null : t.priceUsd * RETAIL_ANNUAL_MONTHS;
  return { ...t, annualUsd, annualLabel: annualUsd === null ? "" : `$${annualUsd.toLocaleString("en-US")}` };
});
