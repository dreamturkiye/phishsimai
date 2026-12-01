# PhishSim AI — Turkish site SEO audit & engagement report (PS-SEO-TR-01)

Date: 2026-12-01 · Scope: `/tr` and every Turkish-facing public page · Branch/PR: `ps-seo-tr-01`
Companion: `docs/seo/TR-KEYWORD-MAP.md` (keyword strategy) · Tests: `server/os/seoTr.test.ts`

## 1. Executive summary

Before this engagement the Turkish site was **one page** (`/tr`) with an over-long title (67 chars)
and description (251 chars), English Organization/SoftwareApplication schema, hreflang only on the
home pair, a sitemap without alternates, a stale "the panel is English" line (the app has been
localized since PS-I18N-APP), and no Turkish landing pages or articles for any commercial intent.

After: **12 Turkish public URLs** (home, 7 commercial landings, blog index, 3 articles of 900+
words), each with a unique Turkish title ≤60 / description ≤155, `<html lang="tr">`, self-canonical,
`en`/`tr`/`x-default` hreflang on every real pair, Turkish Open Graph/Twitter, Turkish JSON-LD
(Organization, SoftwareApplication with display-only offers, FAQPage, BreadcrumbList, BlogPosting,
WebSite), all **prerendered** (crawlers see it without JS), listed in a sitemap with `xhtml:link`
alternates, and wired for a future Turkish domain by config only.

## 2. What was wrong → what was fixed

| Area | Before | After |
|---|---|---|
| Coverage | `/tr` only | `/tr` + 7 landings + `/tr/blog` + 3 articles (12 URLs), all in router, prerender, `vercel.json` rewrites (before the SPA catch-all), sitemap |
| `/tr` title | "Phishing Simülasyonu ve Güvenlik Farkındalığı Eğitimi \| PhishSim AI" (67) | "Oltalama Simülasyonu ve Farkındalık Eğitimi \| PhishSim AI" (57) |
| `/tr` description | 251 chars (truncated in SERP) | 151 chars |
| Stale claim | "Kayıt ekranı ve yönetim paneli şu an İngilizcedir." (hero + FAQ) — false since PS-I18N-APP | "kayıt ekranı, yönetim paneli ve raporlar da Türkçedir." |
| hreflang | Only `/` ↔ `/tr` | One pair table (`LANG_PAIRS` in `seoMeta.ts`) drives head + sitemap: `/`↔`/tr`, `/blog`↔`/tr/blog`, `/phishing-simulation-software`↔`/tr/oltalama-simulasyonu`, `/security-awareness-training`↔`/tr/siber-guvenlik-farkindalik-egitimi`, `/phishing-training-for-msps`↔`/tr/mssp-icin-oltalama-egitimi`, `/knowbe4-alternative`↔`/tr/knowbe4-alternatifi`. Unpaired TR pages self-reference `tr` + `x-default`. Both sides emit identical sets. |
| Canonical / OG URLs | Hardcoded `https://phishsimai.com` in 3 places | `client/src/lib/siteConfig.ts` (`urlFor`) — one config for EN and TR origins |
| JSON-LD on TR | EN Organization + EN SoftwareApplication ($149 offer) + TR FAQ | Turkish Organization (TR support contact, `availableLanguage`), Turkish SoftwareApplication (`inLanguage: tr`, `AggregateOffer` built from `retailPricing.ts`, explicitly "Gösterim amaçlı liste fiyatı"), FAQPage (`inLanguage: tr`), BreadcrumbList ("Ana Sayfa" → page), BlogPosting (`tr-TR`), WebSite on `/tr` |
| Sitemap | `<loc>` only, build-date lastmod | `xmlns:xhtml` + `xhtml:link` alternates per URL, real `datePublished` as lastmod for posts; writes `sitemap-tr.xml` automatically once TR has its own domain |
| robots.txt | OK | + `Disallow` for `/ai`, `/compliance`, `/msp`, `/app.html` (authed/portal/shell) |
| 404 | SPA catch-all returns 200 with an indexable page (soft 404) | `NotFound` now emits `<meta name="robots" content="noindex,follow">` + localized title (full 404 status needs an edge function — backlog) |
| CWV | Google Fonts loaded via CSS `@import` (discovered only after the CSS bundle; render-blocking chain) | `<link rel="preconnect">` ×2 + `<link rel="stylesheet">` in the HTML head; `@import` removed. Nav logo already has width/height (no CLS); hero is text (no LCP image). |
| Locale handoff | `resolveLocale` used `startsWith("/tr")`, so **`/trial`, `/training`, `/targets` resolved to Turkish** for any visitor without a saved choice | Fixed to `"/tr"` or `"/tr/"`; TR pages set `ps_locale=tr` on mount and link `/trial?...&lang=tr` (honoured by `resolveLocale`) |
| Measurement | Pageviews only | `trackEvent("tr_cta_trial", campaign)` on every TR trial CTA (same first-party endpoint, no new vendor); GSC verification meta via `VITE_GSC_VERIFICATION` / `VITE_GSC_VERIFICATION_TR` |
| Internal links | `/tr` footer had no Turkish destinations | Footer "Çözümler ve Rehberler" column (8 links), nav "Rehberler", cross-links on every landing/post |

## 3. Per-page before / after

| URL | Title (chars) | Description (chars) | H1 | Schema | hreflang |
|---|---|---|---|---|---|
| `/tr` | 67 → **57** | 251 → **151** | unchanged hero H1 | EN Org/Software + TR FAQ → **TR Org, TR Software(offers), FAQPage, WebSite** | en/tr/x-default (kept) |
| `/tr/oltalama-simulasyonu` | — → 57 | — → 149 | new | TR Org, Software, FAQPage, Breadcrumb | paired with `/phishing-simulation-software` |
| `/tr/phishing-testi` | — → 53 | — → 148 | new | same | self tr + x-default |
| `/tr/siber-guvenlik-farkindalik-egitimi` | — → 58 | — → 146 | new | same | paired with `/security-awareness-training` |
| `/tr/kvkk-farkindalik-egitimi` | — → 48 | — → 148 | new | same | self |
| `/tr/sosyal-muhendislik-testi` | — → 59 | — → 155 | new | same | self |
| `/tr/mssp-icin-oltalama-egitimi` | — → 57 | — → 155 | new | same | paired with `/phishing-training-for-msps` |
| `/tr/knowbe4-alternatifi` | — → 56 | — → 154 | new | same | paired with `/knowbe4-alternative` |
| `/tr/blog` | — → 55 | — → 146 | new | TR Org, Software, Breadcrumb | paired with `/blog` |
| `/tr/blog/oltalama-simulasyonu-nasil-yapilir` | — → 59 | — → 142 | new (≈930 words) | + BlogPosting, 3-level Breadcrumb | self |
| `/tr/blog/kvkk-calisan-farkindalik-egitimi-rehberi` | — → 60 | — → 149 | new (≈920 words) | same | self |
| `/tr/blog/e-posta-guvenligi-egitimi-7-oltalama-senaryosu` | — → 60 | — → 144 | new (≈930 words) | same | self |

English pages: copy byte-identical; the only head change is the added `tr` hreflang link on the six
paired EN URLs (tested: titles/descriptions snapshot, no Turkish letters in EN bodies, EN JSON-LD
unchanged, `claims:check` fresh).

## 4. Hard-rule compliance

- **Concept A** kept — TR landings/blog reuse the exact EN components with injected words.
- **No English on TR** — rendered-HTML test with an English-leak regex list passes for all 12 URLs
  (allowed terms: PhishSim AI, MSP/MSSP, KnowBe4, CSV, SMS, PDF, USD, SPF/DKIM/DMARC, vendor names).
- **Lookalike guardrail** — every example is a category or an invented brand; a test rejects real
  Turkish bank/cargo/public-institution names in TR SEO sources.
- **Never "sertifikalı"** — a test allows the word only inside a question or a denial; the KVKK
  pages say the Kurul rehberi expects documented awareness work and that no KVKK certificate exists.
- **Pricing** — no price literal anywhere in TR SEO sources (test); sentences and JSON-LD offers are
  built from `RETAIL_TIERS`; `claims:check` snapshot unchanged (TR files are not Finn surfaces by
  design, and contain no plan-word+price pairs).
- **No secrets** — GSC tokens are env-driven and optional.

## 5. Keyword map summary

Primary intents covered: oltalama/phishing simülasyonu, phishing testi, siber güvenlik farkındalık
eğitimi, KVKK farkındalık eğitimi, sosyal mühendislik testi, MSSP/MSP, KnowBe4 alternatifi, plus
three informational posts (nasıl yapılır / KVKK kanıt / e-posta güvenliği senaryoları). Full table,
vocabulary decisions and term collisions: `docs/seo/TR-KEYWORD-MAP.md`. Volumes are qualitative
(no paid tool available) and must be re-ranked from Search Console data after 4–6 weeks.

## 6. Measurement setup

1. **Search Console** — add the property `https://phishsimai.com` (URL-prefix). Verify by setting
   `VITE_GSC_VERIFICATION=<token>` in Vercel (Production) and redeploying; the meta is emitted in
   every prerendered head. Submit `https://phishsimai.com/sitemap.xml` (contains EN + TR with
   alternates). Use the *International Targeting* and *Performance → Pages* filters on `/tr/`.
2. **Events** — TR trial clicks arrive at `os_site_analytics` as `event_type='event'`,
   `event_name='tr_cta_trial:<campaign>'` with the page path and UTM; pageviews keep
   `utm_campaign=tr_*` from the TR links. Query: `select event_name, count(*) from os_site_analytics
   where event_type='event' and event_name like 'tr_cta_trial%' group by 1`.
3. **Bing Webmaster Tools** — import from GSC once verified (free, relevant for Outlook-heavy SMEs).

## 7. Switch to a Turkish domain (procedure)

Everything that emits an absolute URL goes through `client/src/lib/siteConfig.ts`. Internal routes
stay `/tr/...`; only the public URL changes.

1. **DNS/Vercel** — add the new domain to the Vercel project; point DNS; wait for the cert.
2. **Env (Production)** — set `VITE_SITE_URL_TR=https://<turkish-domain>` and
   `VITE_GSC_VERIFICATION_TR=<token>`; keep `VITE_SITE_URL_EN` (defaults to phishsimai.com).
3. **Routing** — add host-conditioned rewrites in `vercel.json` *before* the existing `/tr` ones so
   `https://<turkish-domain>/<path>` serves `/tr/<path>/index.html` (and `/` → `/tr/index.html`),
   plus a permanent redirect from `https://phishsimai.com/tr/:path*` to the new domain. Keep the
   `/tr/...` rewrites for the EN host so old links still resolve until the redirect is live.
4. **Build** — `gen-sitemap.mjs` detects `TR_HAS_OWN_DOMAIN` and writes `sitemap.xml` (EN only) and
   `sitemap-tr.xml` (TR only). Add a `robots.txt` for the TR host that points at
   `https://<turkish-domain>/sitemap-tr.xml` (host-conditioned rewrite to a second robots file).
5. **Verify** — canonical and `og:url` on `/tr/*` now show the TR domain; EN pages' `hreflang="tr"`
   links point at the TR domain; `x-default` stays EN. Tests in `seoTr.test.ts` keep passing in
   both modes because they assert through `urlFor`.
6. **Search Console** — add the TR property, verify with the TR token, submit `sitemap-tr.xml`, and
   use *Change of Address* only if you later retire `/tr` entirely.
7. **Static assets** — brand images keep the EN origin (`OG_IMAGE`, `LOGO_IMAGE`), which is fine for
   OG/JSON-LD; move them only if the TR brand changes.

## 8. Prioritized backlog (owner · target date)

| P | Item | Owner | Date |
|---|---|---|---|
| P0 | Verify GSC (set `VITE_GSC_VERIFICATION`), submit sitemap, confirm 12 TR URLs indexed | Kaan (token) → Claude (deploy/verify) | 2026-12-08 |
| P0 | Decide the Turkish domain; then run §7 (one PR) | Kaan (decision) → Claude | when chosen |
| P1 | Seed the Turkish training modules (`server/seed_modules_tr.json`) so "hazır modüllerin Türkçe sürümleri" becomes "Türkçedir" on the farkındalık page and FAQ | Claude (Vercel Query path) | 2026-12-15 |
| P1 | Server-rendered teachable-moment landing pages + transactional emails in Turkish (org→campaign locale threading; PS-I18N-APP item 2) | Claude | 2026-12-31 |
| P1 | Turkish Privacy Policy / Terms (`/tr/gizlilik`, `/tr/kullanim-kosullari`) — legal translation, not machine; until then footer links say "(İngilizce)" | Kaan (legal review) → Claude (pages) | 2026-12-31 |
| P1 | True 404 status for unknown URLs (edge function/middleware returning 404 for non-prerendered, non-app paths) instead of noindex-on-200 | Claude | 2026-12-31 |
| P2 | Off-page: Google Business Profile for PhishSim AI (US address; Turkish service area description), Bing Places | Kaan | 2026-12-31 |
| P2 | Off-page: Turkish software directories and listings (Capterra TR, G2 TR locale, Bulutfon/ Startups.watch-style listings, LinkedIn TR page), each linking to `/tr` | Kaan | 2027-01-31 |
| P2 | Off-page: partner/dernek links — MSSP partners' "iş ortakları" pages, Bilişim/siber güvenlik dernekleri üyelik sayfaları, KOBİ platformları guest articles (lookalike-only examples) | Kaan | 2027-01-31 |
| P2 | Self-hosted fonts (Big Shoulders + Geist via `@fontsource`-style assets) to remove the third-party font request entirely; measure LCP before/after with PageSpeed on `/tr` | Claude | 2027-01-15 |
| P2 | Add `/tr/e-posta-guvenligi-egitimi`, `/tr/siber-sigorta-kanit-paketi`, M365 izin listesi how-to with screenshots (see keyword map) | Claude | after first GSC read |
| P3 | Turkish `VideoObject`/demo page once Dr-style demo video exists; Turkish OG image variant (`og-1200x630-tr.png`) | Claude | 2027-Q1 |
| P3 | Re-rank keyword tiers with GSC data; prune or merge pages with zero impressions after 90 days | Claude | 2027-03-01 |

## 9. Verification run (2026-12-01)

- `tsc --noEmit` clean · `ci:detectors` clean · `claims:check` fresh (8 claims / 5 surfaces)
- Full build: 31 routes prerendered (19 EN + 12 TR), sitemap 31 URLs with alternates
- `vitest`: 1,802 passed; the only failures are the 4 pre-existing live-DNS sandbox tests
  (`dex.test.ts` ×3, `step0Proof.test.ts` ×1), unrelated and expected in this sandbox
- New suite `server/os/seoTr.test.ts`: 29 tests (routes/meta limits/lang, hreflang pairs, domain
  config, sitemap/rewrites/router/prerender/robots, JSON-LD, rendered-HTML H1/English-leak/claims,
  EN-unchanged snapshot, locale handoff)
