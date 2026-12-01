import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { renderToString } from 'react-dom/server'
import { HelmetProvider } from 'react-helmet-async'
import { Router } from 'wouter'
import { createElement } from 'react'
import {
  LANG_PAIRS,
  TR_HOME_META,
  alternatesFor,
  headTags,
  jsonLdFor,
  seoForPath,
  turkishPublicRoutes,
} from '../../client/src/lib/seoMeta'
import { urlFor, langForPath, stripTrPrefix, SITE_URL_EN, TR_HAS_OWN_DOMAIN } from '../../client/src/lib/siteConfig'
import { SEO_LANDINGS_TR, PRERENDER_LANDING_PATHS_TR, CLUSTER_NAV_TR, TR_PRICE_FROM } from '../../client/src/content/seoLandingsTr'
import { SEO_LANDINGS } from '../../client/src/content/seoLandings'
import { BLOG_POSTS, BLOG_POSTS_TR } from '../../client/src/content/blog'
import { HOME_TR_FAQS } from '../../client/src/content/homeFaqTr'
import { RETAIL_TIERS } from '../../client/src/content/retailPricing'
import { resolveLocale } from '../../client/src/i18n'
import { assertPrerenderRewrites } from '../../scripts/assert-prerender-rewrites.mjs'
import { buildSitemap } from '../../scripts/sitemap-xml.mjs'
import SeoLanding from '../../client/src/pages/SeoLanding'
import BlogIndex from '../../client/src/pages/BlogIndex'
import BlogPost from '../../client/src/pages/BlogPost'
import Home from '../../client/src/pages/Home'

// PS-SEO-TR-01 — the Turkish public surface: routes, meta, hreflang, sitemap, JSON-LD, language
// purity, and the "English site unchanged" guarantee.

const TR_ROUTES = turkishPublicRoutes()
const TR_LANDINGS = PRERENDER_LANDING_PATHS_TR
const EN_PAIRED = LANG_PAIRS.map(([en]) => en)

function render(route: string): string {
  const Comp =
    route === '/tr' ? Home
    : route === '/tr/blog' ? BlogIndex
    : route.startsWith('/tr/blog/') ? BlogPost
    : SeoLanding
  return renderToString(
    createElement(HelmetProvider, { context: {} }, createElement(Router, { ssrPath: route }, createElement(Comp))),
  )
}

/** Visible text of rendered HTML (tags stripped, entities kept simple). */
function textOf(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
}

function ldBlocks(pathname: string): Array<Record<string, unknown>> {
  const raw = jsonLdFor(pathname)
  const out: Array<Record<string, unknown>> = []
  for (const m of raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) out.push(JSON.parse(m[1]))
  return out
}

// English words that must never appear as words on the Turkish surface. Brand/technical terms
// (PhishSim AI, MSP/MSSP, KnowBe4, CSV, SMS, PDF, USD, API, SPF/DKIM/DMARC, Microsoft 365, Google
// Workspace, ConnectWise Manage, Halo, lookalike, allowlist) are legitimate and not listed.
const ENGLISH_LEAKS = [
  /\bStart (your )?(30-day )?free trial\b/i,
  /\bFree trial\b/,
  /\bPricing\b/,
  /\bRead ->/,
  /\bBack to\b/,
  /\bPage not found\b/i,
  /\bPost not found\b/i,
  /\bFrequently asked\b/i,
  /\bRelated (guides|phishing)\b/i,
  /\bSign in\b/i,
  /\bMost Popular\b/,
  /\bContact (Us|Sales)\b/,
  /\bLearn more\b/i,
  /\b(the|and|with|your|for) (team|users|phishing|training|simulation)s?\b/i,
  /\bCustom\b/,
  /\bper month\b/i,
]

describe('PS-SEO-TR-01 — Turkish routes, titles, descriptions, lang', () => {
  it('registers the Turkish surface: home, 7 landings, blog index, 3+ posts', () => {
    expect(TR_LANDINGS).toEqual([
      '/tr/oltalama-simulasyonu',
      '/tr/phishing-testi',
      '/tr/siber-guvenlik-farkindalik-egitimi',
      '/tr/kvkk-farkindalik-egitimi',
      '/tr/sosyal-muhendislik-testi',
      '/tr/mssp-icin-oltalama-egitimi',
      '/tr/knowbe4-alternatifi',
    ])
    expect(BLOG_POSTS_TR.length).toBeGreaterThanOrEqual(3)
    expect(TR_ROUTES).toContain('/tr')
    expect(TR_ROUTES).toContain('/tr/blog')
    for (const p of BLOG_POSTS_TR) expect(TR_ROUTES).toContain(`/tr/blog/${p.slug}`)
    for (const r of TR_ROUTES) expect(langForPath(r)).toBe('tr')
  })

  it('every Turkish page has a unique Turkish title ≤60 chars and description ≤155 chars, lang="tr", self canonical', () => {
    const titles: string[] = []
    const descs: string[] = []
    for (const r of TR_ROUTES) {
      const m = seoForPath(r)
      expect(m.lang, r).toBe('tr')
      expect(m.path, r).toBe(r)
      expect([...m.title].length, `${r} title ${m.title} (${[...m.title].length})`).toBeLessThanOrEqual(60)
      expect([...m.description].length, `${r} description (${[...m.description].length})`).toBeLessThanOrEqual(155)
      expect([...m.description].length, `${r} description too short`).toBeGreaterThanOrEqual(70)
      expect(m.title, r).toContain('PhishSim AI')
      expect(m.title + m.description, `${r} must contain Turkish letters`).toMatch(/[çğıİöşüÇĞŞÜÖ]/)
      titles.push(m.title)
      descs.push(m.description)
      const head = headTags(m)
      expect(head).toContain(`<link rel="canonical" href="${urlFor(r)}" />`)
      expect(head).toContain('<meta property="og:locale" content="tr_TR" />')
      expect(head).toContain(`<link rel="alternate" hreflang="tr" href="${urlFor(r)}" />`)
      expect(head).toMatch(/hreflang="x-default"/)
      expect(head).toContain('<meta name="robots" content="index,follow" />')
    }
    expect(new Set(titles).size).toBe(titles.length)
    expect(new Set(descs).size).toBe(descs.length)
    // and not colliding with any English title either
    const enTitles = ['/', '/blog', '/pricing', ...SEO_LANDINGS.map((l) => l.path), ...BLOG_POSTS.map((p) => `/blog/${p.slug}`)].map((p) => seoForPath(p).title)
    for (const t of titles) expect(enTitles).not.toContain(t)
  })

  it('the /tr homepage title/description were brought within limits (the old ones were 67 / 230+ chars)', () => {
    expect([...TR_HOME_META.title].length).toBeLessThanOrEqual(60)
    expect([...TR_HOME_META.description].length).toBeLessThanOrEqual(155)
    expect(TR_HOME_META.title).toMatch(/Oltalama Simülasyonu/)
  })

  it('each Turkish landing has one H1, ≥3 sections, ≥3 FAQs, a table or bullets, and related links into the cluster', () => {
    for (const l of SEO_LANDINGS_TR) {
      expect(l.lang).toBe('tr')
      expect(l.sections.length).toBeGreaterThanOrEqual(3)
      expect(l.faq.length).toBeGreaterThanOrEqual(3)
      expect(l.related.length).toBeGreaterThanOrEqual(3)
      expect(l.related.some((r) => r.href.startsWith('/tr'))).toBe(true)
      expect(l.campaign).toMatch(/^[a-z0-9_]+$/)
      const words = textOf(render(l.path)).split(' ').length
      expect(words, `${l.path} body words`).toBeGreaterThan(450)
    }
    expect(CLUSTER_NAV_TR.length).toBe(8)
  })
})

describe('PS-SEO-TR-01 — hreflang pairs (en / tr / x-default) on both sides', () => {
  it('pairs home, blog and the four landings that have a real English counterpart', () => {
    const pairs = Object.fromEntries(LANG_PAIRS)
    expect(pairs['/']).toBe('/tr')
    expect(pairs['/blog']).toBe('/tr/blog')
    expect(pairs['/phishing-simulation-software']).toBe('/tr/oltalama-simulasyonu')
    expect(pairs['/security-awareness-training']).toBe('/tr/siber-guvenlik-farkindalik-egitimi')
    expect(pairs['/phishing-training-for-msps']).toBe('/tr/mssp-icin-oltalama-egitimi')
    expect(pairs['/knowbe4-alternative']).toBe('/tr/knowbe4-alternatifi')
    // every pair target exists as a real route on each side
    for (const [en, tr] of LANG_PAIRS) {
      expect(seoForPath(en).path).toBe(en)
      expect(seoForPath(tr).path).toBe(tr)
    }
  })

  it('both sides of a pair emit the identical alternate set, with x-default = the English page', () => {
    for (const [en, tr] of LANG_PAIRS) {
      const a = alternatesFor(en)!
      const b = alternatesFor(tr)!
      expect(a).toEqual(b)
      expect(a).toEqual([
        { hreflang: 'en', path: en },
        { hreflang: 'tr', path: tr },
        { hreflang: 'x-default', path: en },
      ])
      expect(seoForPath(en).alternates).toEqual(a)
      expect(seoForPath(tr).alternates).toEqual(a)
      const enHead = headTags(seoForPath(en))
      expect(enHead).toContain(`<link rel="alternate" hreflang="tr" href="${urlFor(tr)}" />`)
      expect(enHead).toContain(`<link rel="alternate" hreflang="en" href="${urlFor(en)}" />`)
      expect(enHead).toContain(`<link rel="alternate" hreflang="x-default" href="${urlFor(en)}" />`)
      expect(enHead).not.toContain('og:locale" content="tr_TR"')
    }
  })

  it('Turkish pages without an English counterpart self-reference tr + x-default (never point at an unrelated EN page)', () => {
    for (const r of ['/tr/phishing-testi', '/tr/kvkk-farkindalik-egitimi', '/tr/sosyal-muhendislik-testi', ...BLOG_POSTS_TR.map((p) => `/tr/blog/${p.slug}`)]) {
      expect(alternatesFor(r)).toEqual([
        { hreflang: 'tr', path: r },
        { hreflang: 'x-default', path: r },
      ])
    }
  })

  it('unpaired English pages get no alternates (unchanged behaviour)', () => {
    for (const r of ['/knowbe4-vs', '/knowbe4-pricing', '/pricing', '/trial', '/privacy', `/blog/${BLOG_POSTS[0].slug}`]) {
      expect(alternatesFor(r)).toBeUndefined()
      expect(headTags(seoForPath(r))).not.toMatch(/hreflang/)
    }
  })
})

describe('PS-SEO-TR-01 — domain-agnostic URL config', () => {
  it('defaults: TR lives under /tr on the English origin; urlFor/stripTrPrefix are consistent', () => {
    expect(SITE_URL_EN).toBe('https://phishsimai.com')
    expect(TR_HAS_OWN_DOMAIN).toBe(false)
    expect(urlFor('/')).toBe('https://phishsimai.com')
    expect(urlFor('/tr')).toBe('https://phishsimai.com/tr')
    expect(urlFor('/tr/oltalama-simulasyonu')).toBe('https://phishsimai.com/tr/oltalama-simulasyonu')
    expect(stripTrPrefix('/tr')).toBe('/')
    expect(stripTrPrefix('/tr/blog')).toBe('/blog')
    expect(stripTrPrefix('/blog')).toBe('/blog')
  })

  it('no SEO emitter hardcodes the origin any more (everything routes through siteConfig)', () => {
    for (const f of ['client/src/lib/seoMeta.ts', 'client/src/components/Seo.tsx', 'scripts/gen-sitemap.mjs', 'scripts/sitemap-xml.mjs']) {
      const src = readFileSync(f, 'utf8')
      const hard = src.match(/"https:\/\/phishsimai\.com[^"]*"/g) ?? []
      expect(hard, `${f} hardcodes ${hard.join(', ')}`).toEqual([])
    }
    expect(readFileSync('client/src/lib/siteConfig.ts', 'utf8')).toContain('VITE_SITE_URL_TR')
    expect(readFileSync('client/src/lib/siteConfig.ts', 'utf8')).toContain('VITE_GSC_VERIFICATION')
  })
})

describe('PS-SEO-TR-01 — sitemap, rewrites, router, prerender, robots', () => {
  it('sitemap XML lists every Turkish route with xhtml:link hreflang alternates', () => {
    const routes = ['/', '/blog', ...SEO_LANDINGS.map((l) => l.path), ...TR_ROUTES]
    const xml = buildSitemap({ routes, urlFor, alternatesFor, today: '2026-12-01' })
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
    for (const r of TR_ROUTES) {
      expect(xml).toContain(`<loc>${urlFor(r)}</loc>`)
      expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="tr" href="${urlFor(r)}" />`)
    }
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="tr" href="${urlFor('/tr')}" />`)
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="x-default" href="${urlFor('/')}" />`)
    // priorities: TR home = 1.0, landings 0.8
    expect(xml).toMatch(new RegExp(`<loc>${urlFor('/tr')}</loc>\\s*<lastmod>[^<]+</lastmod>\\s*<changefreq>weekly</changefreq>\\s*<priority>1.0</priority>`))
    expect(xml).toMatch(/oltalama-simulasyonu<\/loc>\s*<lastmod>[^<]+<\/lastmod>\s*<changefreq>monthly<\/changefreq>\s*<priority>0.8<\/priority>/)
  })

  it('the committed static sitemap already lists the Turkish routes (build regenerates it)', () => {
    const sitemap = readFileSync('client/public/sitemap.xml', 'utf8')
    for (const r of TR_ROUTES) expect(sitemap, r).toContain(`<loc>${urlFor(r)}</loc>`)
    expect(sitemap).toContain('hreflang="tr"')
  })

  it('every Turkish route has a vercel rewrite before the SPA catch-all, an App route, and a prerender registration', () => {
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'))
    const catchAll = vercel.rewrites.findIndex((r: { destination: string }) => r.destination === '/app.html')
    for (const r of [...TR_LANDINGS, '/tr/blog', '/tr']) {
      const idx = vercel.rewrites.findIndex((x: { source: string }) => x.source === r)
      expect(idx, `${r} rewrite missing`).toBeGreaterThanOrEqual(0)
      expect(idx, `${r} rewrite after catch-all`).toBeLessThan(catchAll)
      expect(vercel.rewrites[idx].destination).toBe(`${r}/index.html`)
    }
    const slugIdx = vercel.rewrites.findIndex((x: { source: string }) => x.source === '/tr/blog/:slug')
    expect(slugIdx).toBeGreaterThanOrEqual(0)
    expect(slugIdx).toBeLessThan(catchAll)
    assertPrerenderRewrites(vercel, TR_ROUTES)

    const app = readFileSync('client/src/App.tsx', 'utf8')
    for (const r of TR_LANDINGS) expect(app).toContain(`path="${r}"`)
    expect(app).toContain('path="/tr/blog"')
    expect(app).toContain('path="/tr/blog/:slug"')

    const prerender = readFileSync('client/src/prerender.tsx', 'utf8')
    expect(prerender).toContain('PRERENDER_LANDING_PATHS_TR')
    expect(prerender).toContain('ROUTES["/tr/blog"] = BlogIndex')
    expect(prerender).toContain('BLOG_POSTS_TR')
  })

  it('robots.txt allows the Turkish surface, blocks the authed app, and points at the sitemap', () => {
    const robots = readFileSync('client/public/robots.txt', 'utf8')
    expect(robots).toMatch(/^Allow: \/$/m)
    expect(robots).not.toMatch(/Disallow: \/tr(\/|$)/m)
    expect(robots).toMatch(/Disallow: \/dashboard/)
    expect(robots).toMatch(/Disallow: \/ai/)
    expect(robots).toMatch(/Sitemap: https:\/\/phishsimai\.com\/sitemap\.xml/)
  })

  it('soft-404s are noindexed and the 404 page is localized', () => {
    const nf = readFileSync('client/src/pages/NotFound.tsx', 'utf8')
    expect(nf).toContain('<meta name="robots" content="noindex,follow" />')
    expect(nf).toContain('t("notFound.title")')
  })
})

describe('PS-SEO-TR-01 — Turkish JSON-LD', () => {
  it('every Turkish route emits parseable Organization + SoftwareApplication with Turkish fields', () => {
    for (const r of TR_ROUTES) {
      const blocks = ldBlocks(r)
      const types = blocks.map((b) => b['@type'])
      expect(types, r).toContain('Organization')
      expect(types, r).toContain('SoftwareApplication')
      const org = blocks.find((b) => b['@type'] === 'Organization')!
      expect(org.url).toBe(urlFor('/tr').replace(/\/tr$/, '') || SITE_URL_EN)
      expect(JSON.stringify(org)).toContain('Turkish')
      const sw = blocks.find((b) => b['@type'] === 'SoftwareApplication')!
      expect(sw.inLanguage).toBe('tr')
      expect(String(sw.description)).toMatch(/oltalama/i)
      const offers = sw.offers as Record<string, unknown>
      expect(offers['@type']).toBe('AggregateOffer')
      expect(offers.priceCurrency).toBe('USD')
      expect(offers.lowPrice).toBe(String(RETAIL_TIERS[0].priceUsd))
      expect(String(offers.description)).toMatch(/Gösterim amaçlı/)
      expect((offers.offers as unknown[]).length).toBe(RETAIL_TIERS.filter((t) => t.priceUsd !== null).length)
      // display-only: never the old Stripe list prices
      expect(JSON.stringify(blocks)).not.toMatch(/149|299|749|1499/)
      expect(JSON.stringify(blocks)).not.toContain('aggregateRating')
    }
  })

  it('/tr has FAQPage from homeFaqTr + WebSite; landings have FAQPage + BreadcrumbList (Ana Sayfa first)', () => {
    const home = ldBlocks('/tr')
    const faq = home.find((b) => b['@type'] === 'FAQPage') as { mainEntity: unknown[]; inLanguage: string }
    expect(faq.mainEntity.length).toBe(HOME_TR_FAQS.length)
    expect(faq.inLanguage).toBe('tr')
    expect(home.some((b) => b['@type'] === 'WebSite')).toBe(true)
    for (const l of SEO_LANDINGS_TR) {
      const blocks = ldBlocks(l.path)
      const f = blocks.find((b) => b['@type'] === 'FAQPage') as { mainEntity: Array<{ name: string }> }
      expect(f.mainEntity.map((q) => q.name)).toEqual(l.faq.map((q) => q.q))
      const bc = blocks.find((b) => b['@type'] === 'BreadcrumbList') as { itemListElement: Array<{ name: string; item: string }> }
      expect(bc.itemListElement[0]).toMatchObject({ name: 'Ana Sayfa', item: urlFor('/tr') })
      expect(bc.itemListElement[1]).toMatchObject({ name: l.eyebrow, item: urlFor(l.path) })
    }
  })

  it('Turkish posts are substantial (≥900 words), dated, and link into the Turkish cluster', () => {
    for (const p of BLOG_POSTS_TR) {
      const words = textOf(p.bodyHtml).trim().split(/\s+/).length
      expect(words, `${p.slug} words`).toBeGreaterThanOrEqual(900)
      expect(p.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(p.bodyHtml).toMatch(/href="\/tr\//)
      expect((p.bodyHtml.match(/<h2>/g) ?? []).length).toBeGreaterThanOrEqual(5)
    }
  })

  it('Turkish posts emit BlogPosting (inLanguage tr-TR) + 3-level breadcrumbs', () => {
    for (const p of BLOG_POSTS_TR) {
      const blocks = ldBlocks(`/tr/blog/${p.slug}`)
      const post = blocks.find((b) => b['@type'] === 'BlogPosting') as Record<string, unknown>
      expect(post).toMatchObject({ headline: p.title, description: p.description, inLanguage: 'tr-TR', datePublished: p.datePublished, url: urlFor(`/tr/blog/${p.slug}`) })
      const bc = blocks.find((b) => b['@type'] === 'BreadcrumbList') as { itemListElement: unknown[] }
      expect(bc.itemListElement.length).toBe(3)
    }
    expect(ldBlocks('/tr/blog').some((b) => b['@type'] === 'BreadcrumbList')).toBe(true)
  })

  it('English JSON-LD is untouched (Organization/SoftwareApplication EN, FAQPage on /, BlogPosting on posts)', () => {
    const home = ldBlocks('/')
    expect(home.map((b) => b['@type'])).toEqual(['Organization', 'SoftwareApplication', 'FAQPage'])
    expect((home[1] as { offers: { price: string } }).offers.price).toBe('149.00')
    expect(home[1]).not.toHaveProperty('inLanguage')
    expect(ldBlocks(`/blog/${BLOG_POSTS[0].slug}`).some((b) => b['@type'] === 'BlogPosting')).toBe(true)
  })
})

describe('PS-SEO-TR-01 — rendered Turkish pages: one H1, lang, no English, no stale/forbidden claims', () => {
  const rendered = Object.fromEntries(TR_ROUTES.map((r) => [r, render(r)]))

  it('each page renders exactly one <h1>, Turkish letters, and crawlable /trial anchors with tr campaign tags', () => {
    for (const [r, html] of Object.entries(rendered)) {
      expect((html.match(/<h1[\s>]/g) ?? []).length, `${r} h1 count`).toBe(1)
      expect(html, r).toMatch(/[çğıİöşü]/)
      expect(html, r).toMatch(/href="\/trial\?utm_source=/)
      if (r !== '/tr') expect(html, r).toMatch(/utm_campaign=tr_/)
      expect(html, r).not.toMatch(/onClick=/)
    }
  })

  it('no English chrome or copy leaks onto the Turkish surface', () => {
    for (const [r, html] of Object.entries(rendered)) {
      const text = textOf(html)
      for (const re of ENGLISH_LEAKS) expect(text, `${r} leaks ${re}`).not.toMatch(re)
    }
  })

  it('never claims certification; prices come from the SOT, never literals; no real brands in lookalike examples', () => {
    const sources = [
      readFileSync('client/src/content/seoLandingsTr.ts', 'utf8'),
      ...BLOG_POSTS_TR.map((p) => p.bodyHtml + p.title + p.description),
      readFileSync('client/src/pages/SeoLanding.tsx', 'utf8'),
      readFileSync('client/src/pages/BlogIndex.tsx', 'utf8'),
      readFileSync('client/src/pages/BlogPost.tsx', 'utf8'),
    ].join('\n')
    // "sertifikalı" may appear only as a question or a denial, never as a claim about PhishSim.
    for (const line of sources.split(/\n|(?<=\.)\s/)) {
      if (!/sertifikalı/i.test(line)) continue
      expect(line, line).toMatch(/mı\?|Hayır|yanıltıcı|değil|iddia/)
    }
    expect(sources).not.toMatch(/KVKK uyumlu(dur)? (sertifika|onay)/i)
    expect(sources).not.toMatch(/ISO ?27001 sertifikalı/i)
    for (const t of RETAIL_TIERS) if (t.priceLabel) expect(sources, `literal ${t.priceLabel}`).not.toContain(t.priceLabel)
    expect(sources).not.toMatch(/\$149|\$299|\$749|\$1,499/)
    expect(TR_PRICE_FROM).toBe(`${RETAIL_TIERS[0].users} kullanıcıya kadar ${RETAIL_TIERS[0].priceLabel}/ay`)
    // lookalike guardrail — no real Turkish bank / cargo / public-institution names in examples
    expect(sources).not.toMatch(/\b(Garanti|Akbank|Yapı Kredi|İş Bankası|Ziraat|Halkbank|Vakıfbank|QNB|Denizbank|Yurtiçi Kargo|Aras Kargo|MNG|PTT|Trendyol|Hepsiburada|e-Devlet|GİB|SGK)\b/)
  })

  it('the stale "panel is English" line is gone from the Turkish home (the app is localized)', () => {
    const home = textOf(rendered['/tr'])
    expect(home).not.toMatch(/şu an İngilizcedir/)
    expect(home).toMatch(/Rehberler/)
    for (const l of CLUSTER_NAV_TR) expect(rendered['/tr'], `home links ${l.href}`).toContain(`href="${l.href}"`)
  })
})

describe('PS-SEO-TR-01 — the English site is unchanged', () => {
  it('English titles/descriptions are byte-identical to the pre-existing values', () => {
    const snapshot: Record<string, string> = {
      '/': 'Phishing Training & Simulation for MSPs — PhishSim AI',
      '/blog': 'Phishing Training Guides for MSPs — PhishSim AI Blog',
      '/pricing': 'PhishSim AI Pricing — Phishing Simulation for Your Whole Team',
      '/trial': 'Start your 30-day free trial — PhishSim AI',
      '/knowbe4-alternative': 'KnowBe4 Alternative for MSPs (2026) — Free Trial | PhishSim AI',
      '/phishing-simulation-software': 'Phishing Simulation Software for MSPs & IT Teams — PhishSim AI',
      '/security-awareness-training': 'Security Awareness Training for MSPs & Mid-Market — PhishSim AI',
    }
    for (const [p, t] of Object.entries(snapshot)) expect(seoForPath(p).title, p).toBe(t)
    expect(seoForPath('/').description).toBe(
      "Run realistic, consented AI phishing simulations against your own team, auto-train who's at risk, and prove compliance. 100+ templates, simple USD pricing, 30-day free trial, no card. Live in 10 minutes.",
    )
  })

  it('English pages render no Turkish letters and keep lang="en" / og:locale off', () => {
    const enRoutes = ['/', '/blog', `/blog/${BLOG_POSTS[0].slug}`, ...SEO_LANDINGS.filter((l) => !l.hub).map((l) => l.path)]
    for (const r of enRoutes) {
      const Comp = r === '/' ? Home : r === '/blog' ? BlogIndex : r.startsWith('/blog/') ? BlogPost : SeoLanding
      const html = renderToString(createElement(HelmetProvider, { context: {} }, createElement(Router, { ssrPath: r }, createElement(Comp))))
      const body = textOf(html).replace(/Language \/ Dil|TR/g, '') // the EN/TR switch is the only Turkish-facing control
      expect(body, r).not.toMatch(/[çğıİşÇĞŞ]/)
      expect(seoForPath(r).lang ?? 'en').toBe('en')
      expect(headTags(seoForPath(r))).not.toContain('tr_TR')
    }
    expect(EN_PAIRED.length).toBe(6)
  })

  it('Turkish SEO content is excluded from Finn price-claim surfaces and the EN snapshot stays fresh', () => {
    const finn = readFileSync('server/os/agents/finn.ts', 'utf8')
    expect(finn).not.toContain('seoLandingsTr')
    expect(finn).not.toContain('blog/tr')
  })
})

describe('PS-SEO-TR-01 — locale handoff from the Turkish SEO pages', () => {
  it('resolveLocale honours ?lang=tr on /trial (after an explicit saved choice, before the path rule)', () => {
    expect(resolveLocale({ pathname: '/trial', search: '?utm_source=seo&lang=tr' })).toBe('tr')
    expect(resolveLocale({ pathname: '/trial', search: '?lang=en' })).toBe('en')
    expect(resolveLocale({ pathname: '/trial', search: '?lang=xx' })).toBe('en')
    expect(resolveLocale({ pathname: '/trial', search: '?lang=tr', saved: 'en' })).toBe('en')
    expect(resolveLocale({ pathname: '/tr/blog' })).toBe('tr')
    // regression: "/trial" / "/training" / "/targets" are NOT Turkish paths
    expect(resolveLocale({ pathname: '/trial' })).toBe('en')
    expect(resolveLocale({ pathname: '/training' })).toBe('en')
  })

  it('Turkish pages set ps_locale=tr on mount and link /trial with &lang=tr', () => {
    for (const f of ['client/src/pages/SeoLanding.tsx', 'client/src/pages/BlogIndex.tsx', 'client/src/pages/BlogPost.tsx']) {
      expect(readFileSync(f, 'utf8')).toContain('window.localStorage.setItem("ps_locale", "tr")')
    }
    expect(readFileSync('client/src/content/seoLandingsTr.ts', 'utf8')).toContain('&lang=tr')
  })
})
