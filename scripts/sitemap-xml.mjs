// PS-SEO-TR-01: pure sitemap XML builder (no dist/ dependency) so tests can exercise it directly.
// Used by scripts/gen-sitemap.mjs at build time.
export const buildSitemap = ({ routes, urlFor, alternatesFor, today, lastmodFor = () => today }) => {
  const cluster = (r) =>
    r.startsWith("/knowbe4") || r.includes("phishing") || r.includes("security-awareness") ||
    r.includes("oltalama") || r.includes("farkindalik") || r.includes("muhendislik");
  const priority = (r) =>
    r === "/" || r === "/tr" ? "1.0"
      : r === "/trial" ? "0.9"
      : r.startsWith("/blog/") || r.startsWith("/tr/blog/") || cluster(r) ? "0.8"
      : r === "/blog" || r === "/tr/blog" || r === "/pricing" ? "0.7"
      : "0.6";
  const changefreq = (r) => (r === "/" || r === "/tr" || r === "/trial" || r === "/blog" || r === "/tr/blog" ? "weekly" : "monthly");
  const esc = (s) => s.replace(/&/g, "&amp;");
  const body = routes
    .map((r) => {
      const alts = (alternatesFor(r) ?? [])
        .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${esc(urlFor(a.path))}" />`)
        .join("\n");
      return [
        "  <url>",
        `    <loc>${esc(urlFor(r))}</loc>`,
        `    <lastmod>${lastmodFor(r)}</lastmod>`,
        `    <changefreq>${changefreq(r)}</changefreq>`,
        `    <priority>${priority(r)}</priority>`,
        ...(alts ? [alts] : []),
        "  </url>",
      ].join("\n");
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
};

