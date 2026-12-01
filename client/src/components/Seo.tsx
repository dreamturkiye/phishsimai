import { Helmet } from "react-helmet-async";

// PS-SEO-01 (P1): per-route meta. NOTE — react-helmet-async writes these tags CLIENT-SIDE after
// hydration. Crawlers that read the raw HTML before running JS (social unfurlers, and Google's
// first pass) will NOT see them until the marketing routes are PRERENDERED (P2). This component is
// the source of the tags; P2 is what puts them in the served HTML. Proven by curling the deployed
// routes — see the P1 report.
import { OG_IMAGE, urlFor } from "@/lib/siteConfig";

// PS-SEO-TR-01: absolute URLs come from siteConfig (domain-agnostic; TR may move to its own domain).
const DEFAULT_OG = OG_IMAGE;

export function Seo({
  title,
  description,
  path,
  ogImage = DEFAULT_OG,
  lang,
  alternates,
}: {
  title: string;
  description: string;
  path: string; // canonical path, e.g. "/" or "/pricing"
  ogImage?: string;
  lang?: "en" | "tr"; // PS-TR-01: sets <html lang> client-side (prerender sets it in the raw HTML)
  alternates?: { hreflang: string; path: string }[];
}) {
  const url = urlFor(path);
  return (
    <Helmet prioritizeSeoTags htmlAttributes={lang ? { lang } : undefined}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:type" content="website" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      {lang === "tr" && <meta property="og:locale" content="tr_TR" />}
      {(alternates ?? []).map((a) => (
        <link key={a.hreflang} rel="alternate" hrefLang={a.hreflang} href={urlFor(a.path)} />
      ))}
    </Helmet>
  );
}
