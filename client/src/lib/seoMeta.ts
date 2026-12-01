// PS-SEO-02: single source of truth for per-route marketing meta. Used by BOTH the client <Seo>
// component (hydration) and the build-time prerender (raw HTML) so the two can never drift. The
// prerender bakes headTags() into the served <head>; helmet re-applies the same values client-side.
//
// PS-SEO-TR-01: every absolute URL here goes through siteConfig.urlFor(), so canonical / hreflang /
// og:url / JSON-LD switch to a dedicated Turkish domain by config (VITE_SITE_URL_TR) — no rewrite.
import { BLOG_POSTS_TR, getPost, getPostTr } from "@/content/blog";
import { getLanding, HOME_FAQS, type SeoFaq, type SeoLanding } from "@/content/seoLandings";
import { getLandingTr, SEO_LANDINGS_TR } from "@/content/seoLandingsTr";
import { HOME_TR_FAQS } from "@/content/homeFaqTr";
import { RETAIL_TIERS } from "@/content/retailPricing";
import {
  GSC_VERIFICATION_EN,
  GSC_VERIFICATION_TR,
  LOGO_IMAGE,
  OG_IMAGE,
  SITE_URL_EN,
  TR_HAS_OWN_DOMAIN,
  originFor,
  urlFor,
} from "./siteConfig";

const SITE = SITE_URL_EN;
const OG = OG_IMAGE;
const LOGO = LOGO_IMAGE;

export interface RouteMeta {
  title: string;
  description: string;
  path: string;
  /** PS-TR-01: page language (default "en"); drives <html lang> and og:locale. */
  lang?: "en" | "tr";
  /** PS-TR-01: hreflang alternates (each language version lists all of them, itself included). */
  alternates?: { hreflang: string; path: string }[];
}

// ── EN ↔ TR pairs ─────────────────────────────────────────────────────────────────────────────
// PS-SEO-TR-01: every real English↔Turkish page pair, in one place. Both sides of a pair emit the
// same en / tr / x-default set (x-default = the English page). A Turkish page with no English
// counterpart (e.g. /tr/kvkk-farkindalik-egitimi) emits a self-referencing tr + x-default.
export const LANG_PAIRS: ReadonlyArray<readonly [en: string, tr: string]> = [
  ["/", "/tr"],
  ["/blog", "/tr/blog"],
  ...SEO_LANDINGS_TR.filter((l) => l.pair).map((l) => [l.pair!, l.path] as const),
];

export function alternatesFor(pathname: string): RouteMeta["alternates"] | undefined {
  const clean = pathname.replace(/\/$/, "") || "/";
  const pair = LANG_PAIRS.find(([en, tr]) => en === clean || tr === clean);
  if (pair) {
    const [en, tr] = pair;
    return [
      { hreflang: "en", path: en },
      { hreflang: "tr", path: tr },
      { hreflang: "x-default", path: en },
    ];
  }
  if (clean === "/tr" || clean.startsWith("/tr/")) {
    return [
      { hreflang: "tr", path: clean },
      { hreflang: "x-default", path: clean },
    ];
  }
  return undefined;
}

// PS-TR-01: the homepage exists in English (/) and Turkish (/tr).
const HOME_ALTERNATES = alternatesFor("/")!;

function blogSlug(pathname: string): string | null {
  if (!pathname.startsWith("/blog/")) return null;
  return pathname.slice("/blog/".length).replace(/\/$/, "") || null;
}

function blogSlugTr(pathname: string): string | null {
  if (!pathname.startsWith("/tr/blog/")) return null;
  return pathname.slice("/tr/blog/".length).replace(/\/$/, "") || null;
}

// PS-SEO-TR-01: Turkish <title> for the three launch posts (≤60 chars); the H1 stays the long
// headline. Any post without an entry falls back to its headline.
const TR_POST_SEO_TITLE: Record<string, string> = {
  "oltalama-simulasyonu-nasil-yapilir": "Oltalama Simülasyonu Nasıl Yapılır? Adım Adım | PhishSim AI",
  "kvkk-calisan-farkindalik-egitimi-rehberi": "KVKK Farkındalık Eğitimi: Hangi Kanıt Yeterli? | PhishSim AI",
  "e-posta-guvenligi-egitimi-7-oltalama-senaryosu": "E-posta Güvenliği: En Sık 7 Oltalama Senaryosu | PhishSim AI",
};

export const TR_HOME_META = {
  title: "Oltalama Simülasyonu ve Farkındalık Eğitimi | PhishSim AI",
  description:
    "İzinli oltalama (phishing) simülasyonu ve Türkçe siber güvenlik farkındalık eğitimi. 10 dakikada kurulum, 30 gün ücretsiz deneme, kredi kartı gerekmez.",
};

export const TR_BLOG_META = {
  title: "Türkçe Oltalama ve Farkındalık Rehberleri | PhishSim AI",
  description:
    "Oltalama simülasyonu, KVKK çalışan farkındalığı ve e-posta güvenliği üzerine Türkçe, uygulamalı rehberler. KOBİ'ler, BT ekipleri ve MSSP'ler için.",
};

export function seoForPath(pathname: string): RouteMeta {
  // ── Turkish surface ──────────────────────────────────────────────────────────────────────
  if (pathname === "/tr" || pathname === "/tr/") {
    return { ...TR_HOME_META, path: "/tr", lang: "tr", alternates: HOME_ALTERNATES };
  }
  const slugTr = blogSlugTr(pathname);
  if (slugTr) {
    const post = getPostTr(slugTr);
    if (post) {
      const path = `/tr/blog/${slugTr}`;
      return {
        title: TR_POST_SEO_TITLE[slugTr] ?? post.title,
        description: post.description,
        path,
        lang: "tr",
        alternates: alternatesFor(path),
      };
    }
  }
  if (pathname === "/tr/blog" || pathname === "/tr/blog/") {
    return { ...TR_BLOG_META, path: "/tr/blog", lang: "tr", alternates: alternatesFor("/tr/blog") };
  }
  const landingTr = getLandingTr(pathname);
  if (landingTr) {
    return {
      title: landingTr.title,
      description: landingTr.description,
      path: landingTr.path,
      lang: "tr",
      alternates: alternatesFor(landingTr.path),
    };
  }

  // ── English surface (unchanged copy; paired pages now also list their Turkish alternate) ──
  const slug = blogSlug(pathname);
  if (slug) {
    const post = getPost(slug);
    if (post) return { title: post.title, description: post.description, path: `/blog/${slug}` };
  }
  if (pathname === "/blog" || pathname === "/blog/") {
    return {
      title: "Phishing Training Guides for MSPs — PhishSim AI Blog",
      description: "Phishing training and simulation guides for MSPs: KnowBe4 alternatives, HIPAA, cyber insurance, Microsoft 365 allowlisting. 30-day free trial.",
      path: "/blog",
      lang: "en",
      alternates: alternatesFor("/blog"),
    };
  }
  if (pathname.startsWith("/pricing")) {
    return {
      title: "PhishSim AI Pricing — Phishing Simulation for Your Whole Team",
      description: "Simple per-company USD pricing for AI phishing simulation, training, and compliance reporting. License your whole team, not one seat at a time. 30-day free trial, no credit card, cancel anytime.",
      path: "/pricing",
    };
  }
  if (pathname.startsWith("/privacy")) {
    return {
      title: "Privacy Policy — PhishSim AI",
      description: "How PhishSim AI collects, uses, and protects data for phishing simulation and security-awareness training.",
      path: "/privacy",
    };
  }
  if (pathname.startsWith("/terms")) {
    return {
      title: "Terms of Service — PhishSim AI",
      description: "The terms governing use of PhishSim AI's phishing simulation and security-awareness platform.",
      path: "/terms",
    };
  }
  if (pathname === "/trial" || pathname === "/signup" || pathname === "/register") {
    return {
      title: "Start your 30-day free trial — PhishSim AI",
      description: "Full access for 30 days. No credit card. Simple USD pricing, cancel anytime. Live in 10 minutes.",
      path: "/trial",
    };
  }
  if (pathname === "/knowbe4-alternative" || pathname === "/knowbe4" || pathname.startsWith("/knowbe4-alternative")) {
    return {
      title: "KnowBe4 Alternative for MSPs (2026) — Free Trial | PhishSim AI",
      description: "KnowBe4 alternative for teams of any size: AI phishing training + simulations, simple USD pricing, 30-day free trial, no credit card, cancel anytime. Live in 10 minutes.",
      path: "/knowbe4-alternative",
      lang: "en",
      alternates: alternatesFor("/knowbe4-alternative"),
    };
  }
  const landing = getLanding(pathname);
  if (landing) {
    const alternates = alternatesFor(landing.path);
    return { title: landing.title, description: landing.description, path: landing.path, ...(alternates ? { lang: "en" as const, alternates } : {}) };
  }
  return {
    title: "Phishing Training & Simulation for MSPs — PhishSim AI",
    description: "Run realistic, consented AI phishing simulations against your own team, auto-train who's at risk, and prove compliance. 100+ templates, simple USD pricing, 30-day free trial, no card. Live in 10 minutes.",
    path: "/",
    ...(pathname === "/" ? { lang: "en" as const, alternates: HOME_ALTERNATES } : {}),
  };
}

/** Google Search Console verification token for the origin a route is served from (env-driven). */
function gscTokenFor(m: RouteMeta): string {
  if (m.lang === "tr" && TR_HAS_OWN_DOMAIN) return GSC_VERIFICATION_TR;
  return GSC_VERIFICATION_EN;
}

/** The full <head> SEO block for a route — injected verbatim by the prerender script. */
export function headTags(m: RouteMeta, ogImage: string = OG): string {
  const url = urlFor(m.path);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const gsc = gscTokenFor(m);
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta name="robots" content="index,follow" />`,
    ...(gsc ? [`<meta name="google-site-verification" content="${esc(gsc)}" />`] : []),
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${ogImage}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="PhishSim AI" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${ogImage}" />`,
    ...(m.lang === "tr"
      ? [
          `<meta property="og:locale" content="tr_TR" />`,
          `<meta property="og:locale:alternate" content="en_US" />`,
          `<meta property="og:image:alt" content="PhishSim AI — oltalama simülasyonu ve güvenlik farkındalık eğitimi" />`,
        ]
      : []),
    ...(m.alternates ?? []).map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${urlFor(a.path)}" />`),
  ].join("\n    ");
}

const script = (obj: unknown) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;

function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PhishSim AI",
    url: SITE,
    logo: { "@type": "ImageObject", url: LOGO },
    email: "info@phishsimai.com",
    telephone: "+1-443-594-1184",
  };
}

function softwareLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "PhishSim AI",
    applicationCategory: "SecurityApplication",
    operatingSystem: "Web",
    url: SITE,
    description:
      "AI phishing simulation and security awareness training for MSPs and IT teams. Public pricing from $149/mo.",
    offers: {
      "@type": "Offer",
      price: "149.00",
      priceCurrency: "USD",
      url: `${SITE}/pricing`,
    },
    publisher: { "@type": "Organization", name: "PhishSim AI", url: SITE },
  };
}

// ── Turkish JSON-LD ───────────────────────────────────────────────────────────────────────────
// PS-SEO-TR-01: Turkish-language structured data. Offers mirror the DISPLAY-ONLY retail list
// (retailPricing.ts) and say so in their description — nothing here is a Stripe charge claim.
const TR_SITE = () => originFor("tr");

export function organizationLdTr() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PhishSim AI",
    url: TR_SITE(),
    logo: { "@type": "ImageObject", url: LOGO },
    email: "info@phishsimai.com",
    telephone: "+1-443-594-1184",
    address: { "@type": "PostalAddress", streetAddress: "3424 Sollers Point Rd", addressLocality: "Baltimore", addressRegion: "MD", postalCode: "21222", addressCountry: "US" },
    areaServed: ["TR", "US"],
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer support", telephone: "+90-538-655-0376", availableLanguage: ["Turkish", "English"], areaServed: "TR" },
      { "@type": "ContactPoint", contactType: "sales", email: "sales@phishsimai.com", availableLanguage: ["Turkish", "English"] },
    ],
    sameAs: [SITE],
  };
}

export function softwareLdTr() {
  const priced = RETAIL_TIERS.filter((t) => t.priceUsd !== null);
  const pricingUrl = `${urlFor("/tr")}#pricing`;
  const note = "Gösterim amaçlı liste fiyatı (USD, aylık, şirket başına). 30 gün ücretsiz deneme, kredi kartı gerekmez; deneme sırasında ücret alınmaz.";
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "PhishSim AI",
    applicationCategory: "SecurityApplication",
    applicationSubCategory: "Oltalama simülasyonu ve güvenlik farkındalık eğitimi",
    operatingSystem: "Web",
    inLanguage: "tr",
    url: TR_SITE(),
    description:
      "Şirketler, BT ekipleri ve MSSP'ler için yapay zekâ destekli, izinli oltalama (phishing) simülasyonu ve Türkçe güvenlik farkındalık eğitimi. Türkçe şablonlar, anında mikro-eğitim, denetime hazır raporlar.",
    featureList: [
      "Türkçe oltalama simülasyonu şablonları",
      "Tıklama anında kişiselleştirilmiş mikro-eğitim",
      "Departman bazlı risk skoru ve raporlama",
      "MSSP ve MSP için çok kiracılı portal",
    ],
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: String(priced[0].priceUsd),
      highPrice: String(priced[priced.length - 1].priceUsd),
      offerCount: priced.length,
      url: pricingUrl,
      description: note,
      offers: priced.map((t) => ({
        "@type": "Offer",
        name: `${t.users} kullanıcıya kadar`,
        price: `${t.priceUsd}.00`,
        priceCurrency: "USD",
        url: pricingUrl,
        description: note,
        eligibleQuantity: { "@type": "QuantitativeValue", maxValue: t.users, unitText: "kullanıcı" },
      })),
    },
    publisher: { "@type": "Organization", name: "PhishSim AI", url: SITE },
  };
}

function faqLd(faq: SeoFaq[], inLanguage?: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    ...(inLanguage ? { inLanguage } : {}),
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

function breadcrumbLd(path: string, name: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE },
      { "@type": "ListItem", position: 2, name, item: `${SITE}${path}` },
    ],
  };
}

function breadcrumbLdTr(crumbs: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Ana Sayfa", path: "/tr" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: urlFor(c.path),
    })),
  };
}

// PS-SEO-03: JSON-LD for a route — baked into the prerendered <head> so it's in the raw HTML (not
// JS-only). Blog posts get BlogPosting; the cyber-insurance post also gets FAQPage from its Q&As.
export const KNOWBE4_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "Is PhishSim AI a KnowBe4 alternative?",
    a: "For MSPs and small teams that need simulations, phishing training, and reportable logs without a procurement cycle, yes. KnowBe4 remains a defensible choice for large enterprise security orgs that need its depth and have the budget.",
  },
  {
    q: "How does PhishSim AI pricing compare to KnowBe4?",
    a: "PhishSim AI Growth is $299/mo for 500 users (60¢ each) with a 30-day free trial and no credit card. KnowBe4 is typically sold as enterprise SKUs with per-seat minimums and a demo-gated eval.",
  },
  {
    q: "How fast can we start phishing training?",
    a: "About 10 minutes, self-serve: sign up, import a list, launch the first simulation. No onboarding call or sales gate.",
  },
];

/** PS-SEO-TR-01: structured data for the Turkish surface. */
function jsonLdForTr(pathname: string): string {
  const tags: string[] = [script(organizationLdTr()), script(softwareLdTr())];
  const publisher = { "@type": "Organization", name: "PhishSim AI", logo: { "@type": "ImageObject", url: LOGO } };

  if (pathname === "/tr") {
    tags.push(script(faqLd(HOME_TR_FAQS, "tr")));
    tags.push(
      script({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "PhishSim AI",
        url: urlFor("/tr"),
        inLanguage: "tr",
      }),
    );
    return tags.join("\n    ");
  }

  const slug = blogSlugTr(pathname);
  if (slug) {
    const post = getPostTr(slug);
    if (post) {
      const path = `/tr/blog/${slug}`;
      const url = urlFor(path);
      tags.push(
        script({
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          url,
          mainEntityOfPage: url,
          inLanguage: "tr-TR",
          datePublished: post.datePublished,
          dateModified: post.datePublished,
          image: OG,
          author: { "@type": "Organization", name: "PhishSim AI" },
          publisher,
        }),
      );
      if (post.faq?.length) tags.push(script(faqLd(post.faq, "tr")));
      tags.push(script(breadcrumbLdTr([{ name: "Rehberler", path: "/tr/blog" }, { name: post.title, path }])));
      return tags.join("\n    ");
    }
  }

  if (pathname === "/tr/blog") {
    tags.push(script(breadcrumbLdTr([{ name: "Rehberler", path: "/tr/blog" }])));
    return tags.join("\n    ");
  }

  const landing = getLandingTr(pathname);
  if (landing) {
    if (landing.faq?.length) tags.push(script(faqLd(landing.faq, "tr")));
    tags.push(script(breadcrumbLdTr([{ name: landing.eyebrow, path: landing.path }])));
  }
  return tags.join("\n    ");
}

// PS-SEO-03 / PS-SEO-05: JSON-LD baked into prerendered <head>.
// Marketing routes get Organization + SoftwareApplication (no review/star schema — we have no reviews).
// Landings + home FAQ get FAQPage. Blog posts keep BlogPosting.
export function jsonLdFor(pathname: string): string {
  if (pathname === "/tr" || pathname.startsWith("/tr/")) return jsonLdForTr(pathname.replace(/\/$/, "") || "/");

  const tags: string[] = [script(organizationLd()), script(softwareLd())];

  const slug = blogSlug(pathname);
  if (slug) {
    const post = getPost(slug);
    if (post) {
      const url = `${SITE}/blog/${slug}`;
      const publisher = { "@type": "Organization", name: "PhishSim AI", logo: { "@type": "ImageObject", url: LOGO } };
      tags.push(
        script({
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          url,
          mainEntityOfPage: url,
          datePublished: post.datePublished,
          dateModified: post.datePublished,
          image: OG,
          author: { "@type": "Organization", name: "PhishSim AI" },
          publisher,
        }),
      );
      if (post.faq?.length) tags.push(script(faqLd(post.faq)));
      tags.push(script(breadcrumbLd(`/blog/${slug}`, post.title)));
      return tags.join("\n    ");
    }
  }

  if (pathname === "/" || pathname.startsWith("/pricing")) {
    tags.push(script(faqLd(HOME_FAQS)));
  }

  if (pathname === "/knowbe4-alternative" || pathname === "/knowbe4") {
    tags.push(script(faqLd(KNOWBE4_FAQ)));
    tags.push(script(breadcrumbLd("/knowbe4-alternative", "KnowBe4 Alternative for MSPs (2026) — Free Trial | PhishSim AI")));
  } else {
    const landing = getLanding(pathname);
    if (landing) {
      if (landing.faq?.length) tags.push(script(faqLd(landing.faq)));
      tags.push(script(breadcrumbLd(landing.path, landing.h1)));
    } else if (pathname === "/trial" || pathname === "/signup" || pathname === "/register") {
      tags.push(script(breadcrumbLd("/trial", "Start your 30-day free trial")));
    } else if (pathname === "/blog" || pathname === "/blog/") {
      tags.push(script(breadcrumbLd("/blog", "Phishing Training Guides")));
    }
  }

  return tags.join("\n    ");
}

/** PS-SEO-TR-01: all Turkish public routes (used by the prerender, sitemap and tests). */
export function turkishPublicRoutes(): string[] {
  return ["/tr", ...SEO_LANDINGS_TR.map((l: SeoLanding) => l.path), "/tr/blog", ...BLOG_POSTS_TR.map((p) => `/tr/blog/${p.slug}`)];
}
