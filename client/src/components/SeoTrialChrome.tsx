import { Shield } from "lucide-react";
import { getTrialUrl } from "@/const";
import { TR_PRICE_FROM } from "@/content/seoLandingsTr";
import { trackEvent } from "@/lib/osAnalytics";

// PS-SEO-TR-01: the same chrome renders the Turkish blog with Turkish words (one look, two languages).
const WORDS = {
  en: { home: "/", pricing: { label: "Pricing", href: "/pricing" }, start: "Start free trial", title: "Start your 30-day free trial", body: "Full access. No credit card. 60¢/user · $299/mo for 500 seats. Live in 10 minutes.", cta: "Start 30-day free trial" },
  tr: { home: "/tr", pricing: { label: "Fiyatlandırma", href: "/tr#pricing" }, start: "Ücretsiz deneyin", title: "30 günlük ücretsiz denemenizi başlatın", body: `Tam erişim. Kredi kartı gerekmez. ${TR_PRICE_FROM} (USD). 10 dakikada yayında.`, cta: "30 günlük ücretsiz denemeyi başlatın" },
} as const;

/**
 * PS-SEO-TRIAL-01 — every organic/SEO surface shows a crawlable /trial
 * anchor. Blog and comparison pages previously linked Pricing only.
 */
export function SeoTrialHeader({ campaign, lang = "en" }: { campaign: string; lang?: "en" | "tr" }) {
  const w = WORDS[lang];
  const trial = lang === "tr" ? `${getTrialUrl({ campaign: `tr_${campaign}` })}&lang=tr` : getTrialUrl({ campaign });
  const onCta = lang === "tr" ? () => trackEvent("tr_cta_trial", campaign) : undefined;
  return (
    <header className="border-b border-border/50">
      <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between gap-3">
        <a href={w.home} className="flex items-center gap-2 font-semibold">
          <Shield className="w-5 h-5 text-primary" /> PhishSim AI
        </a>
        <nav className="flex items-center gap-4 text-sm">
          <a href={w.pricing.href} className="text-muted-foreground hover:text-foreground">{w.pricing.label}</a>
          <a href={trial} onClick={onCta} className="font-semibold text-glow hover:text-glow">
            {w.start}
          </a>
        </nav>
      </div>
    </header>
  );
}

export function SeoTrialFooter({ campaign, lang = "en" }: { campaign: string; lang?: "en" | "tr" }) {
  const w = WORDS[lang];
  const trial = lang === "tr" ? `${getTrialUrl({ campaign: `tr_${campaign}` })}&lang=tr` : getTrialUrl({ campaign });
  const onCta = lang === "tr" ? () => trackEvent("tr_cta_trial", campaign) : undefined;
  return (
    <aside className="mt-12 rounded-xl border border-glow/30 bg-reef/30 p-6">
      <p className="font-semibold text-foreground mb-1">{w.title}</p>
      <p className="text-sm text-muted-foreground mb-4">
        {w.body}
      </p>
      <a
        href={trial}
        onClick={onCta}
        className="inline-flex items-center justify-center rounded-md bg-lure hover:bg-lure text-primary-foreground text-sm font-medium h-11 px-4"
      >
        {w.cta}
      </a>
    </aside>
  );
}
