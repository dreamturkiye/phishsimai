// PS-SEO-TR-01: ONE place that knows where the English and Turkish sites live. Everything that
// emits an absolute URL for SEO (canonical, hreflang, og:url, sitemap <loc>, JSON-LD url/offers,
// breadcrumbs) goes through urlFor() so that moving the Turkish site to its own domain is a config
// change, not a rewrite. Procedure: docs/seo/TR-SEO-AUDIT-2026-12.md § "Switch to a Turkish domain".
//
//   VITE_SITE_URL_EN  — origin of the English site      (default https://phishsimai.com)
//   VITE_SITE_URL_TR  — origin of the Turkish site      (default "" = Turkish lives at /tr on the EN origin)
//   VITE_GSC_VERIFICATION    — Google Search Console token for the EN origin (optional)
//   VITE_GSC_VERIFICATION_TR — token for the TR origin when it is a separate domain (optional)
//
// Internal route paths NEVER change: the Turkish pages are always /tr, /tr/<slug>, /tr/blog/... in
// the router, the prerender and vercel.json. Only the public URL built from them changes.

type Env = Record<string, string | undefined>;
const env: Env = (typeof import.meta !== "undefined" && (import.meta as unknown as { env?: Env }).env) || {};

const trim = (s: string | undefined) => (s ?? "").trim().replace(/\/+$/, "");

export const SITE_URL_EN: string = trim(env.VITE_SITE_URL_EN) || "https://phishsimai.com";
/** "" means the Turkish site is served under /tr on the English origin (today's setup). */
export const SITE_URL_TR: string = trim(env.VITE_SITE_URL_TR);
export const TR_HAS_OWN_DOMAIN: boolean = SITE_URL_TR !== "" && SITE_URL_TR !== SITE_URL_EN;

export const GSC_VERIFICATION_EN: string = (env.VITE_GSC_VERIFICATION ?? "").trim();
export const GSC_VERIFICATION_TR: string = (env.VITE_GSC_VERIFICATION_TR ?? "").trim();

export type SiteLang = "en" | "tr";

/** Internal route → language. Any path under /tr is Turkish. */
export function langForPath(pathname: string): SiteLang {
  return pathname === "/tr" || pathname.startsWith("/tr/") ? "tr" : "en";
}

/** Strip the internal /tr prefix: "/tr" → "/", "/tr/blog" → "/blog". */
export function stripTrPrefix(pathname: string): string {
  if (pathname === "/tr") return "/";
  if (pathname.startsWith("/tr/")) return pathname.slice(3);
  return pathname;
}

/** Absolute public URL for an INTERNAL route path ("/", "/tr", "/tr/oltalama-simulasyonu", ...). */
export function urlFor(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (langForPath(clean) === "tr" && TR_HAS_OWN_DOMAIN) {
    const p = stripTrPrefix(clean);
    return p === "/" ? SITE_URL_TR : `${SITE_URL_TR}${p}`;
  }
  return clean === "/" ? SITE_URL_EN : `${SITE_URL_EN}${clean}`;
}

/** Public origin for a language (used by JSON-LD Organization.url etc.). */
export function originFor(lang: SiteLang): string {
  return lang === "tr" && TR_HAS_OWN_DOMAIN ? SITE_URL_TR : SITE_URL_EN;
}

/** Static brand assets always live on the EN origin (one copy, both sites reference it). */
export const OG_IMAGE = `${SITE_URL_EN}/brand/phishsim-og-1200x630.png`;
export const LOGO_IMAGE = `${SITE_URL_EN}/brand/phishsim-favicon-512.png`;
