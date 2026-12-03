import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  RETAIL_TIERS,
  RETAIL_DISPLAY_ONLY,
  RETAIL_STRIPE_SYNC_PENDING,
  RETAIL_ANNUAL_MONTHS,
} from '../../../client/src/content/retailPricing'
import { PRICE_CLAIM_SURFACES } from './finn'

// PS-PRICE-RETAIL (2026-11-30): the public landing shows competitor-aligned retail prices that are
// DISPLAY-ONLY — Stripe still holds the old prices, so these must never drive a live paid checkout.
// This is the guard for the display prices (Finn keeps guarding Stripe-match on charge-wired
// surfaces); it asserts: display == source of truth, SOT is marked display-only, and no retail CTA
// can initiate a Stripe charge. (homeCopy.tsx is read as source text, not imported — it carries JSX
// that a non-browser test runner won't evaluate.)
const HOME_COPY = readFileSync('client/src/content/homeCopy.tsx', 'utf8')

describe('PS-PRICE-RETAIL — retail display pricing is a guarded, display-only source of truth', () => {
  it('SOT carries exactly the approved numbers and is flagged display-only + sync-pending', () => {
    expect(RETAIL_DISPLAY_ONLY).toBe(true)
    expect(RETAIL_STRIPE_SYNC_PENDING).toBe(true)
    expect(RETAIL_TIERS.map((t) => t.priceUsd)).toEqual([49, 99, 179, 399, null])
    expect(RETAIL_TIERS.map((t) => t.users)).toEqual([25, 50, 100, 250, null])
    expect(RETAIL_TIERS.map((t) => t.priceLabel)).toEqual(['$49', '$99', '$179', '$399', ''])
    // priced tiers are trial-only; the 250+ tier is contact-only. NONE is a paid checkout.
    expect(RETAIL_TIERS.map((t) => t.cta)).toEqual(['trial', 'trial', 'trial', 'trial', 'contact'])
  })

  it('annual pricing is DERIVED as monthly × 10 (2 months free) — never a hardcoded second number', () => {
    expect(RETAIL_ANNUAL_MONTHS).toBe(10)
    // each tier's annual == monthly × 10, or null for the contact tier
    for (const t of RETAIL_TIERS) {
      expect(t.annualUsd).toBe(t.priceUsd === null ? null : t.priceUsd * RETAIL_ANNUAL_MONTHS)
    }
    expect(RETAIL_TIERS.map((t) => t.annualUsd)).toEqual([490, 990, 1790, 3990, null])
    expect(RETAIL_TIERS.map((t) => t.annualLabel)).toEqual(['$490', '$990', '$1,790', '$3,990', ''])
    // annual is display-only, same as monthly: still trial/contact CTAs, still sync-pending.
    expect(RETAIL_DISPLAY_ONLY).toBe(true)
    expect(RETAIL_STRIPE_SYNC_PENDING).toBe(true)
  })

  it('the Monthly/Annual toggle renders both and annual is display-only (no charge either way)', () => {
    const home = readFileSync('client/src/pages/Home.tsx', 'utf8')
    // toggle exists, defaults to Monthly (annual=false), switches with setAnnual
    expect(home).toContain('const [annual, setAnnual] = useState(false)')
    expect(home).toContain('t.pricing.billingMonthly')
    expect(home).toContain('t.pricing.billingAnnual')
    expect(home).toContain('aria-checked={annual}')
    // the card shows the annual price when toggled — built from the plan object, no literal
    expect(home).toContain('{annual ? plan.annualPrice : plan.price}')
    expect(home).toContain('{annual ? plan.annualPeriod : plan.period}')
    // the annual savings note is shown; CTA is unchanged (still trial/contact, asserted below)
    expect(home).toContain('t.pricing.annualNote')
    // homeCopy builds the annual number straight from the SOT, never as a literal
    expect(HOME_COPY).toContain('annualPrice: contact ? customWord : t.annualLabel')
    for (const n of ['$490', '$990', '$1,790', '$3,990']) {
      expect(HOME_COPY, `annual price ${n} must come from the SOT, not a literal in homeCopy`).not.toContain(n)
    }
  })

  it('on-page prices are BUILT from the SOT and never hardcoded — they cannot drift', () => {
    // homeCopy builds every plan price straight from RETAIL_TIERS.priceLabel.
    expect(HOME_COPY).toContain('import { RETAIL_TIERS } from "./retailPricing"')
    expect(HOME_COPY).toContain('price: contact ? customWord : t.priceLabel')
    // The retail numbers live ONLY in the SOT — homeCopy must not carry them as literals.
    for (const n of ['$49', '$99', '$179', '$399']) {
      expect(HOME_COPY, `retail price ${n} must come from the SOT, not a literal in homeCopy`).not.toContain(n)
    }
  })

  it('tier labels: EN uses English size names, TR is Turkish-only (no English plan names)', () => {
    expect(HOME_COPY).toContain('tierNames: { entry: "25 Users", starter: "50 Users", growth: "100 Users", business: "250 Users", enterprise: "250+ Users" }')
    expect(HOME_COPY).toContain('tierNames: { entry: "25 Kullanıcı", starter: "50 Kullanıcı", growth: "100 Kullanıcı", business: "250 Kullanıcı", enterprise: "250+ Kullanıcı" }')
    expect(HOME_COPY).toContain('"25 Kullanıcı"')
    // The Turkish tier labels/descriptors carry no English plan names.
    expect(HOME_COPY).toContain('const TR_TIER_LABEL = ["25 Kullanıcı", "50 Kullanıcı", "100 Kullanıcı", "250 Kullanıcı", "250+ Kullanıcı"]')
    for (const banned of ['Starter', 'Growth', 'Pro', 'Business', 'Enterprise']) {
      expect(HOME_COPY).not.toContain(`"25 ${banned}`)
      expect(HOME_COPY).not.toContain(`"50 ${banned}`)
    }
  })

  it('NO retail plan CTA initiates a Stripe charge — trial (no card) or contact only', () => {
    const home = readFileSync('client/src/pages/Home.tsx', 'utf8')
    // The plan button: contactSales -> mailto:sales, otherwise the free-trial signup URL.
    expect(home).toContain('plan.contactSales ? "mailto:sales@phishsimai.com')
    expect(home).toContain(': getSignupUrl()')
    // getSignupUrl resolves to the /trial page (free, no card) — not a checkout.
    expect(readFileSync('client/src/const.ts', 'utf8')).toContain('return `/trial?${params.toString()}`')
    // retail builder maps contact->mailto (contactSales) and priced->trial; no paid path exists.
    expect(HOME_COPY).toContain('contactSales: contact,')
    // The landing render path must contain NO live Stripe checkout trigger.
    for (const p of [
      'client/src/pages/Home.tsx',
      'client/src/content/homeCopy.tsx',
      'client/src/content/retailPricing.ts',
      'client/src/pages/TrialStart.tsx',
    ]) {
      const src = readFileSync(p, 'utf8')
      for (const danger of ['checkout.sessions', 'createCheckout', 'billingPortal', 'price_1', 'redirectToCheckout']) {
        expect(src, `${p} must not wire a Stripe charge (${danger})`).not.toContain(danger)
      }
    }
  })

  it('Finn Stripe-match guard is NOT weakened — still audits the charge-wired surfaces', () => {
    // These surfaces quote what we actually CHARGE and must keep matching live Stripe.
    for (const s of ['server/os/agents/salesReplies.ts', 'server/os/janet.ts', 'server/os/abTest.ts']) {
      expect(PRICE_CLAIM_SURFACES).toContain(s)
    }
    // The plan-word audit is intact: a Stripe-plan price typed on any surface is still caught.
    expect(readFileSync('server/os/agents/finn.ts', 'utf8')).toMatch(/starter\|growth\|pro\|enterprise/)
  })
})
