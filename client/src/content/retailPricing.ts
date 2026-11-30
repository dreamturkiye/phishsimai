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

export type RetailCta = "trial" | "contact";
export interface RetailTier {
  /** Seat cap; null = the 250+ custom tier. */
  users: number | null;
  /** Intended retail price in USD/month; null = contact (no number shown). */
  priceUsd: number | null;
  /** The exact string shown on the page for this tier's price, e.g. "$99". "" for the contact tier. */
  priceLabel: string;
  /** trial = 30-day free trial (no card); contact = sales email. NEVER a paid Stripe checkout. */
  cta: RetailCta;
  highlight: boolean;
}

export const RETAIL_TIERS: RetailTier[] = [
  { users: 50,   priceUsd: 99,   priceLabel: "$99",  cta: "trial",   highlight: false },
  { users: 100,  priceUsd: 179,  priceLabel: "$179", cta: "trial",   highlight: true  },
  { users: 250,  priceUsd: 399,  priceLabel: "$399", cta: "trial",   highlight: false },
  { users: null, priceUsd: null, priceLabel: "",     cta: "contact", highlight: false },
];
