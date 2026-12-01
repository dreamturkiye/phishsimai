// PS-SEO-03: generate sitemap.xml from the exact prerendered route set (marketing pages + every
// blog post), so the sitemap can never drift from what's actually crawlable again. Runs right after
// scripts/prerender.mjs in the build and overwrites the copied static sitemap in dist/public.
//
// PS-SEO-TR-01: every <url> carries its xhtml:link hreflang alternates (en / tr / x-default) from
// the SAME pair table the <head> uses (seoMeta.alternatesFor), and all absolute URLs come from
// siteConfig.urlFor — so a dedicated Turkish domain is a config change here too. When the Turkish
// site has its own domain, a second file (sitemap-tr.xml) is written with only the Turkish URLs,
// to be submitted from that property in Search Console (see docs/seo/TR-SEO-AUDIT-2026-12.md).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSitemap } from "./sitemap-xml.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "dist", "public");
const ssrEntry = path.join(root, "dist", "prerender", "prerender.js");

const { PRERENDER_ROUTES, urlFor, alternatesFor, langForPath, TR_HAS_OWN_DOMAIN } = await import(pathToFileURL(ssrEntry).href);

const today = new Date().toISOString().slice(0, 10);

// Posts carry their real publish date as lastmod; everything else uses the build date.
let lastmodFor = () => today;
try {
  const mod = await import(pathToFileURL(ssrEntry).href);
  const posts = [...(mod.BLOG_POSTS ?? []), ...(mod.BLOG_POSTS_TR ?? [])];
  const byPath = new Map(posts.map((p) => [`${p.lang === "tr" ? "/tr" : ""}/blog/${p.slug}`, p.datePublished]));
  lastmodFor = (r) => byPath.get(r) ?? today;
} catch { /* fall back to build date */ }

if (TR_HAS_OWN_DOMAIN) {
  const en = PRERENDER_ROUTES.filter((r) => langForPath(r) === "en");
  const tr = PRERENDER_ROUTES.filter((r) => langForPath(r) === "tr");
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), buildSitemap({ routes: en, urlFor, alternatesFor, today, lastmodFor }), "utf8");
  fs.writeFileSync(path.join(publicDir, "sitemap-tr.xml"), buildSitemap({ routes: tr, urlFor, alternatesFor, today, lastmodFor }), "utf8");
  console.log(`[sitemap] wrote ${en.length} EN urls -> sitemap.xml and ${tr.length} TR urls -> sitemap-tr.xml (TR has its own domain)`);
} else {
  const xml = buildSitemap({ routes: PRERENDER_ROUTES, urlFor, alternatesFor, today, lastmodFor });
  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), xml, "utf8");
  console.log(`[sitemap] wrote ${PRERENDER_ROUTES.length} urls (EN + TR, with hreflang alternates) -> dist/public/sitemap.xml`);
}
