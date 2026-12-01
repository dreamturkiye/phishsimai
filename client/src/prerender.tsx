// PS-SEO-02 (P2): build-time prerender entry. renderToString each marketing route to static HTML
// with react-helmet-async's meta extracted, so the SERVED HTML carries per-page title/description/
// canonical/og WITHOUT executing JS (the P1 proof showed client-only meta is invisible to crawlers).
// Marketing + /trial — SSR-safe (window.* is confined to onClick / useEffect). App routes stay SPA.
import { renderToString } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { Router } from "wouter";
import Home from "./pages/Home";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import BlogPost from "./pages/BlogPost";
import BlogIndex from "./pages/BlogIndex";
import KnowBe4Alternative from "./pages/KnowBe4Alternative";
import SeoLanding from "./pages/SeoLanding";
import TrialStart from "./pages/TrialStart";
import { seoForPath, headTags, jsonLdFor } from "./lib/seoMeta";
import { BLOG_POSTS, BLOG_POSTS_TR } from "./content/blog";
import { PRERENDER_LANDING_PATHS } from "./content/seoLandings";
import { PRERENDER_LANDING_PATHS_TR } from "./content/seoLandingsTr";
export { SITE_URL_EN, SITE_URL_TR, TR_HAS_OWN_DOMAIN, urlFor, langForPath } from "./lib/siteConfig";
export { alternatesFor } from "./lib/seoMeta";
export { BLOG_POSTS, BLOG_POSTS_TR };

// / and /pricing share the Home component (route-aware meta lives inside it).
// /trial is the LinkedIn/warm CTA landing page — prerender so raw HTML title/og
// come from seoForPath("/trial") instead of the generic SPA shell.
const ROUTES: Record<string, React.ComponentType> = {
  "/": Home,
  "/tr": Home, // PS-TR-01: Turkish homepage — same component, HOME_TR copy
  "/pricing": Home,
  "/privacy": PrivacyPolicy,
  "/terms": TermsOfService,
  "/blog": BlogIndex,
  "/knowbe4-alternative": KnowBe4Alternative,
  "/trial": TrialStart,
};
for (const path of PRERENDER_LANDING_PATHS) ROUTES[path] = SeoLanding;
// Every blog post prerenders through BlogPost (it reads its slug from the ssrPath).
for (const p of BLOG_POSTS) ROUTES[`/blog/${p.slug}`] = BlogPost;
// PS-SEO-TR-01: Turkish landings, blog index and posts — same components, Turkish words.
for (const path of PRERENDER_LANDING_PATHS_TR) ROUTES[path] = SeoLanding;
ROUTES["/tr/blog"] = BlogIndex;
for (const p of BLOG_POSTS_TR) ROUTES[`/tr/blog/${p.slug}`] = BlogPost;

export const PRERENDER_ROUTES = Object.keys(ROUTES);

export function render(route: string): { html: string; head: string; lang: string } {
  const Comp = ROUTES[route];
  if (!Comp) throw new Error(`No prerender component registered for ${route}`);
  const html = renderToString(
    <HelmetProvider context={{}}>
      <Router ssrPath={route}>
        <Comp />
      </Router>
    </HelmetProvider>,
  );
  // Head comes from the shared, deterministic meta map — not helmet's SSR extraction (which is
  // brittle). Same source the client <Seo> uses, so raw HTML and hydrated DOM agree. JSON-LD
  // (BlogPosting/FAQPage) is appended so it lands in the raw HTML too.
  const head = [headTags(seoForPath(route)), jsonLdFor(route)].filter(Boolean).join("\n    ");
  return { html, head, lang: seoForPath(route).lang ?? "en" }; // PS-TR-01: <html lang> per route
}
