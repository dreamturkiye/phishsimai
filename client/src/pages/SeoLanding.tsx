import { useEffect } from "react";
import { useLocation } from "wouter";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { getLanding, trialHref, TRIAL_OFFER, CLUSTER_NAV, type SeoLanding as Landing } from "@/content/seoLandings";
import { getLandingTr, trialHrefTr, TR_TRIAL_OFFER, CLUSTER_NAV_TR } from "@/content/seoLandingsTr";
import { seoForPath } from "@/lib/seoMeta";
import { trackEvent } from "@/lib/osAnalytics";
import { ArrowRight, Check, Shield } from "lucide-react";

/**
 * PS-SEO-05: prerendered commercial landing. SSR-safe (no window). Trial CTAs are
 * crawlable <a href> — Google does not see onClick-only buttons.
 *
 * PS-SEO-TR-01: the SAME component renders the Turkish landings (seoLandingsTr.ts). Only the
 * words differ — chrome labels come from CHROME[lang]; layout/classes are identical (one look).
 */
const CHROME = {
  en: {
    home: "/",
    pricing: { label: "Pricing", href: "/pricing" },
    blog: { label: "Blog", href: "/blog" },
    freeTrial: "Free trial",
    cta: "Start 30-day free trial",
    faq: "Frequently asked questions",
    tryTitle: "Try the product, not a demo theater",
    related: "Related",
    relatedAria: "Related guides",
    notFound: "Page not found",
    back: "Back to PhishSim AI",
  },
  tr: {
    home: "/tr",
    pricing: { label: "Fiyatlandırma", href: "/tr#pricing" },
    blog: { label: "Rehberler", href: "/tr/blog" },
    freeTrial: "Ücretsiz deneme",
    cta: "30 günlük ücretsiz denemeyi başlatın",
    faq: "Sıkça sorulan sorular",
    tryTitle: "Demoyu değil, ürünü deneyin",
    related: "İlgili sayfalar",
    relatedAria: "İlgili sayfalar",
    notFound: "Sayfa bulunamadı",
    back: "PhishSim AI ana sayfasına dön",
  },
} as const;

export default function SeoLanding() {
  const [location] = useLocation();
  const isTr = location === "/tr" || location.startsWith("/tr/");
  const page: Landing | undefined = isTr ? getLandingTr(location) : getLanding(location);
  const lang: "en" | "tr" = isTr ? "tr" : "en";
  const c = CHROME[lang];

  // PS-I18N-02 parity with Home: arriving on a Turkish landing sets the app language, so the
  // /trial page the CTA leads to renders in Turkish.
  useEffect(() => {
    if (typeof window === "undefined" || !isTr) return;
    try { window.localStorage.setItem("ps_locale", "tr"); } catch { /* ignore */ }
  }, [isTr]);

  if (!page || page.hub) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">{c.notFound}</h1>
          <a href={c.home} className="text-primary underline">{c.back}</a>
        </div>
      </div>
    );
  }

  const trial = isTr ? trialHrefTr(page.campaign) : trialHref(page.campaign);
  const offer = isTr ? TR_TRIAL_OFFER : TRIAL_OFFER;
  const cluster = isTr ? CLUSTER_NAV_TR : CLUSTER_NAV;
  const seo = seoForPath(page.path);
  const onCta = isTr ? () => trackEvent("tr_cta_trial", page.campaign) : undefined;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo title={seo.title} description={seo.description} path={seo.path} lang={seo.lang} alternates={seo.alternates} />
      <header className="border-b border-border/50">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between">
          <a href={c.home} className="flex items-center gap-2 font-semibold">
            <Shield className="w-5 h-5 text-primary" /> PhishSim AI
          </a>
          <div className="flex items-center gap-4 text-sm">
            <a href={c.pricing.href} className="text-muted-foreground hover:text-foreground">{c.pricing.label}</a>
            <a href={c.blog.href} className="text-muted-foreground hover:text-foreground">{c.blog.label}</a>
            <a href={trial} onClick={onCta} className="text-glow hover:text-glow font-medium">{c.freeTrial}</a>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-xs font-semibold uppercase tracking-wide text-glow mb-3">{page.eyebrow}</p>
        <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-4">{page.h1}</h1>
        <p className="text-muted-foreground leading-relaxed mb-8">{page.lede}</p>

        <Button asChild className="h-11 bg-lure hover:bg-lure mb-10">
          <a href={trial} onClick={onCta}>
            {c.cta} <ArrowRight className="w-4 h-4 ml-2" />
          </a>
        </Button>
        <p className="mb-10 -mt-7 text-xs text-muted-foreground">{offer}</p>

        {page.table && (
          <div className="overflow-x-auto rounded-xl border border-border/60 mb-10">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-secondary/20">
                  {page.table.headers.map((h) => (
                    <th key={h || "dim"} className="text-left p-3 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {page.table.rows.map((r) => (
                  <tr key={r.label} className="border-b border-border/40 last:border-0">
                    <td className="p-3 font-medium">{r.label}</td>
                    <td className="p-3">{r.us}</td>
                    <td className="p-3 text-muted-foreground">{r.them}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {page.sections.map((s) => (
          <section key={s.h2} className="mb-10">
            <h2 className="text-xl font-semibold mb-3">{s.h2}</h2>
            {s.paragraphs.map((p) => (
              <p key={p.slice(0, 48)} className="text-muted-foreground leading-relaxed mb-3">{p}</p>
            ))}
            {s.bullets && (
              <ul className="space-y-2 text-sm text-muted-foreground mt-3">
                {s.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="mb-10">
          <h2 className="text-xl font-semibold mb-4">{c.faq}</h2>
          <dl className="space-y-5">
            {page.faq.map((f) => (
              <div key={f.q}>
                <dt className="font-medium mb-1">{f.q}</dt>
                <dd className="text-sm text-muted-foreground leading-relaxed">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-xl border border-glow/30 bg-reef/20 p-6 mb-10">
          <h2 className="text-lg font-semibold mb-2">{c.tryTitle}</h2>
          <p className="text-sm text-muted-foreground mb-4">{offer}</p>
          <Button asChild className="h-11 bg-lure hover:bg-lure">
            <a href={trial} onClick={onCta}>
              {c.cta} <ArrowRight className="w-4 h-4 ml-2" />
            </a>
          </Button>
        </section>

        <nav aria-label={c.relatedAria} className="text-sm">
          <p className="font-semibold mb-2">{c.related}</p>
          <ul className="space-y-1.5 text-muted-foreground">
            {page.related.map((r) => (
              <li key={r.href}><a href={r.href} className="hover:text-foreground underline-offset-2 hover:underline">{r.label}</a></li>
            ))}
            {cluster.filter((l) => l.href !== page.path && !page.related.some((r) => r.href === l.href)).slice(0, 2).map((l) => (
              <li key={l.href}><a href={l.href} className="hover:text-foreground underline-offset-2 hover:underline">{l.label}</a></li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
