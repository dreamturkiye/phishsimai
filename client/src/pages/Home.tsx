import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Seo } from "@/components/Seo";
import { seoForPath } from "@/lib/seoMeta";
import { homeCopyFor, type HomeLang } from "@/content/homeCopy";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getLoginUrl, getSignupUrl } from "@/const";
import {
  Shield, Zap, BarChart3, Users, Brain, CheckCircle2,
  ChevronRight, Building2, Globe, Mail, Phone, MapPin,
  Lock, AlertTriangle, FileText,
  ArrowRight, X, Check, Palette, Menu
} from "lucide-react";
import { BrandIcon } from "@/components/landing/BrandIcon";
import { HeroArt } from "@/components/landing/HeroArt";
import { ProductMockup } from "@/components/landing/ProductMockup";
import { AuroraBackdrop, GlowOrb, GridTexture, SectionDivider, FishMesh } from "@/components/landing/brandArt";

// PS-RETAIL-01 / Concept A (2026-11-30): the public landing's design is Concept A — dark abyss-teal
// surface, mint-green (glow) accents, lure-pink primary CTA, Big Shoulders display + Geist text.
// Tokens live in client/src/index.css (CONCEPT-A-SYSTEM.md); this component consumes them via the
// bg-abyss/text-glow/text-lure/... utilities and the .ca-surface/.ca-display helpers. The words
// come from HOME_EN / HOME_TR (content/homeCopy.tsx); "/" -> EN (US retail), "/tr" -> TR (retail).

// Concept A reusable button looks (shadcn Button + tailwind-merge override).
const BTN_LURE = "rounded-full bg-lure text-[#1A0710] hover:bg-lure/90 shadow-[0_10px_40px_-10px_rgba(255,61,127,0.7)]";
const BTN_GHOST = "rounded-full bg-transparent border border-line2 text-foam hover:border-glow hover:text-glow";

const MANDATORY_FRAMEWORKS = [
  { name: "HIPAA", citation: "45 CFR §164.308(a)(5)", sector: "Healthcare", description: "Requires covered entities to implement security awareness and training programs for all workforce members. Phishing simulations are the industry-standard method to demonstrate active compliance.", penalty: "Up to $1.9M per violation category annually" },
  { name: "GLBA", citation: "16 CFR Part 314", sector: "Financial Services", description: "Financial institutions must implement comprehensive safeguards including employee training on phishing and social engineering attacks targeting customer financial data.", penalty: "Up to $100,000 per violation + criminal liability" },
  { name: "NERC CIP", citation: "NERC CIP-004-7", sector: "Energy / Utilities", description: "Mandates cybersecurity awareness training for all personnel with access to critical infrastructure systems. Non-compliance threatens grid reliability and national security.", penalty: "Up to $1M per violation per day" },
  { name: "CMMC / DFARS", citation: "NIST SP 800-171 §3.2", sector: "Defense Contractors", description: "CMMC Level 2+ explicitly references NIST 800-171, which mandates security awareness training. Failure to comply disqualifies contractors from DoD contracts.", penalty: "Loss of DoD contract eligibility" },
  { name: "NY DFS Part 500", citation: "23 NYCRR §500.14", sector: "NY-Licensed Financial Entities", description: "New York\'s cybersecurity regulation explicitly requires annual phishing awareness training for all personnel at covered financial institutions.", penalty: "Up to $250,000 per violation" },
];

const RECOMMENDED_FRAMEWORKS = [
  { name: "NIST CSF / SP 800-53", note: "Explicitly calls out phishing simulation as a training mechanism" },
  { name: "SOC 2", note: "Auditors routinely look for phishing simulation programs as evidence of security awareness controls" },
  { name: "FTC Safeguards Rule (2023)", note: "Requires a written information security program including employee training" },
  { name: "PCI DSS v4.0", note: "Requirement 12.6.3 specifically addresses phishing awareness training" },
  { name: "SEC Cybersecurity Rules (2023)", note: "Requires disclosure of risk management programs; phishing training is a common cited control" },
];

// Icons/colours per slot; the words come from HOME_EN / HOME_TR (content/homeCopy.tsx). Concept A
// accent rotation: glow (mint), sky, lure (pink), amber.
// Aligned to the order of features.items in homeCopy.tsx. Indexed modulo its length at the call
// site, so adding a feature never crashes the (pre)render even if a style is not added here.
// PS-LANDING-GFX-01: custom BrandIcon keys per feature slot (same cohesive icon system as the
// capability grids). Aligned to the order of features.items in homeCopy.tsx; indexed modulo at the
// call site so adding a feature never crashes the (pre)render.
const FEATURE_STYLE = [
  { key: "ai", color: "text-glow", bg: "bg-glow/10" },              // AI template engine
  { key: "builder", color: "text-amber-glow", bg: "bg-amber-glow/10" }, // one-sentence campaign builder
  { key: "orchestrator", color: "text-sky-glow", bg: "bg-sky-glow/10" }, // adaptive orchestrator
  { key: "risk", color: "text-lure", bg: "bg-lure/10" },           // real-time human risk score
  { key: "training", color: "text-glow", bg: "bg-glow/10" },       // instant micro-training
  { key: "consent", color: "text-sky-glow", bg: "bg-sky-glow/10" }, // consent-first
  { key: "target", color: "text-lure", bg: "bg-lure/10" },         // department targeting
  { key: "analytics", color: "text-glow", bg: "bg-glow/10" },      // real-time analytics
  { key: "scenarios", color: "text-amber-glow", bg: "bg-amber-glow/10" }, // training modules
  { key: "certificates", color: "text-sky-glow", bg: "bg-sky-glow/10" }, // compliance certificates
];
const STEP_STYLE = [
  { step: "01", key: "connect", color: "text-glow", bg: "bg-glow/10 border-glow/20" },
  { step: "02", key: "ai", color: "text-sky-glow", bg: "bg-sky-glow/10 border-sky-glow/20" },
  { step: "03", key: "launch", color: "text-lure", bg: "bg-lure/10 border-lure/20" },
  { step: "04", key: "certificates", color: "text-amber-glow", bg: "bg-amber-glow/10 border-amber-glow/20" },
];
// Concept A accent rotation (mint glow → sky → pink lure → amber), indexed modulo at the call site.
const CAP_ACCENT = [
  { color: "text-glow", bg: "bg-glow/10" },
  { color: "text-sky-glow", bg: "bg-sky-glow/10" },
  { color: "text-lure", bg: "bg-lure/10" },
  { color: "text-amber-glow", bg: "bg-amber-glow/10" },
];
const MSP_CARD_STYLE = [
  { icon: Users, color: "text-sky-glow", bg: "bg-sky-glow/10" },
  { icon: Palette, color: "text-lure", bg: "bg-lure/10" },
  { icon: BarChart3, color: "text-glow", bg: "bg-glow/10" },
  { icon: Zap, color: "text-amber-glow", bg: "bg-amber-glow/10" },
];

// PS-TR-01: EN / TR switch. Plain <a> links (full page loads) so each language is its own
// prerendered, crawlable URL with its own <html lang> and hreflang pair.
function LangSwitch({ lang }: { lang: HomeLang }) {
  const item = (code: HomeLang, href: string, label: string) => (
    <a
      href={href}
      hrefLang={code}
      lang={code}
      aria-current={lang === code ? "page" : undefined}
      className={"px-2 py-1 transition-colors " + (lang === code ? "bg-reef text-foam" : "text-kelp hover:text-foam")}
    >
      {label}
    </a>
  );
  return (
    <div role="group" aria-label="Language / Dil" className="flex items-center rounded-md border border-line2 text-xs font-semibold overflow-hidden">
      {item("en", "/", "EN")}
      {item("tr", "/tr", "TR")}
    </div>
  );
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  // PS-PRICE-RETAIL-ANNUAL: Monthly/Annual toggle, default Monthly. Display-only — switching only
  // changes the number shown (annual = monthly×10 from the SOT); every CTA stays trial/contact.
  const [annual, setAnnual] = useState(false);
  const [location] = useLocation();
  const seo = seoForPath(location); // PS-SEO-02: shared with the prerender so raw HTML == hydrated
  const t = homeCopyFor(location); // PS-TR-01: "/" -> EN, "/tr" -> TR. Same layout, injected words.
  // PS-I18N-02: the landing you arrive on sets the authed app's language — /tr -> Turkish,
  // / (English) -> English. It ALWAYS writes the choice (not only when unset) so that merely
  // peeking at /tr can no longer leave the English site + Mia stuck in Turkish, and vice versa.
  // The in-app header toggle (AppLayout) still overrides this afterward.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try { window.localStorage.setItem("ps_locale", t.lang === "tr" ? "tr" : "en"); } catch { /* ignore */ }
  }, [t.lang]);

  return (
    <div className="min-h-screen ca-surface bg-abyss text-foam">
      <Seo title={seo.title} description={seo.description} path={seo.path} lang={seo.lang} alternates={seo.alternates} />
      {/* Navigation */}
      <header className="bg-abyss/70 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-24">
          <div className="flex items-center gap-2.5">
            {/* PS-LANDING-GFX-01: logo ~2× (h-8 → h-16), nav bar raised to h-24 so it never clips; header border removed so the nav blends into the hero. */}
            <img src="/brand/phishsim-nav.png" alt="PhishSim AI" width={336} height={64} className="h-16 w-auto" />
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-kelp">
            {t.nav.map(({ label, href }) => (
              <a key={label} href={href} className="hover:text-foam transition-colors">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LangSwitch lang={t.lang} />
            <div className="hidden md:flex items-center gap-3">
              <Button variant="ghost" size="sm" className="text-foam hover:text-glow" onClick={() => window.location.href = getLoginUrl()}>{t.signIn}</Button>
              <Button asChild size="sm" className={BTN_LURE}>
                <a href={getSignupUrl()}>
                  {t.startTrial} <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </a>
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="md:hidden p-2 text-foam" aria-label="Menu" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-line bg-abyss/95 backdrop-blur-sm px-4 py-4 flex flex-col gap-1">
            {t.nav.map(({ label, href }) => (
              <a key={label} href={href} className="text-sm text-kelp hover:text-foam transition-colors py-3 border-b border-line last:border-0"
                onClick={() => setMobileMenuOpen(false)}>{label}</a>
            ))}
            <div className="flex flex-col gap-2 pt-3">
              <Button variant="ghost" size="sm" className="w-full justify-start text-foam" onClick={() => window.location.href = getLoginUrl()}>{t.signIn}</Button>
              <Button asChild size="sm" className={"w-full " + BTN_LURE}>
                <a href={getSignupUrl()}>
                  {t.startTrial} <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </a>
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Hero — Concept A, two-column on lg. Copy unchanged; code-only brand art alongside it. */}
      <section className="relative overflow-hidden">
        <AuroraBackdrop />
        <div className="container relative pt-12 pb-20 md:pt-16 md:pb-28">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            {/* Copy */}
            <div className="text-center lg:text-left">
              <Badge variant="outline" className="mb-6 border-glow/30 bg-glow/10 text-glow text-xs px-3 py-1 whitespace-normal">
                <Zap className="w-3 h-3 mr-1.5" />
                {t.hero.badge}
              </Badge>
              <h1 className="ca-display text-5xl md:text-7xl tracking-tight mb-6 text-foam">
                {t.hero.title}
              </h1>
              <p className="text-xl text-kelp mb-4 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                {t.hero.sub}
              </p>
              {t.hero.badges && (
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-10 text-sm">
                  {t.hero.badges.map(label => (
                    <Badge key={label} variant="outline" className="border-lure/30 bg-lure/10 text-lure">
                      <AlertTriangle className="w-3 h-3 mr-1" />{label}
                    </Badge>
                  ))}
                </div>
              )}
              {!t.hero.badges && <div className="mb-10" />}
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start mb-10">
                <Button asChild size="lg" className={"text-base px-8 h-12 " + BTN_LURE}>
                  <a href={getSignupUrl()}>
                    {t.hero.cta} <ArrowRight className="w-4 h-4 ml-2" />
                  </a>
                </Button>
              </div>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-kelp">
                {t.hero.checks.map(c => (
                  <span key={c} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-glow" />{c}</span>
                ))}
              </div>
              {t.hero.note && <p className="mt-6 text-xs text-kelp/80 max-w-xl mx-auto lg:mx-0">{t.hero.note}</p>}
            </div>
            {/* Brand art — the phishing-lure → caught → AI-shield story (fish + network mesh). */}
            <div className="relative mx-auto w-full max-w-[460px] lg:max-w-[520px]">
              <HeroArt
                className="ps-float w-full drop-shadow-[0_24px_70px_rgba(124,242,216,0.18)]"
                label={t.lang === "tr" ? "PhishSim AI bir oltalama yemini ağında yakalar ve bu anı yapay zekâ destekli bir derse ve A güvenlik notuna dönüştürür." : undefined}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Product preview — the stylized dashboard mockup so visitors "see" the product. */}
      <section className="relative overflow-hidden border-y border-line bg-trench/30">
        <GridTexture />
        <GlowOrb color="glow" className="-top-24 left-1/4 h-72 w-72" />
        <GlowOrb color="lure" className="-bottom-24 right-24 h-72 w-72" />
        <div className="container relative py-16">
          <div className="mx-auto max-w-5xl">
            <ProductMockup lang={t.lang} />
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-line bg-reef/30">
        <div className="container py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {t.stats.map(({ value, label }) => (
              <div key={label}>
                <div className="ca-display text-3xl text-foam mb-1">{value}</div>
                <div className="text-xs text-kelp">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing band — how pricing works (retail, USD). */}
      <section className="bg-reef/40 border-y border-glow/20 py-10">
        <div className="container max-w-4xl mx-auto text-center">
          <p className="text-sm text-glow font-semibold uppercase tracking-widest mb-4">{t.pricingBand.kicker}</p>
          <p className="text-xl md:text-2xl font-medium text-foam leading-relaxed">
            {t.pricingBand.body}
          </p>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 border-t border-line bg-trench/40">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.pricing.title}</h2>
            <p className="text-kelp text-lg max-w-2xl mx-auto">{t.pricing.sub}</p>
            {/* Monthly / Annual toggle — default Monthly. Display-only: no live charge either way. */}
            <div className="mt-7 flex items-center justify-center gap-3">
              <span className={"text-sm font-medium " + (!annual ? "text-foam" : "text-kelp")}>{t.pricing.billingMonthly}</span>
              <button
                type="button"
                role="switch"
                aria-checked={annual}
                aria-label={t.pricing.billingAnnual}
                onClick={() => setAnnual((a) => !a)}
                className={"relative w-12 h-6 rounded-full transition-colors " + (annual ? "bg-glow" : "bg-line")}
              >
                <span className={"absolute top-0.5 w-5 h-5 rounded-full bg-foam transition-all " + (annual ? "left-6" : "left-0.5")} />
              </button>
              <span className={"text-sm font-medium " + (annual ? "text-foam" : "text-kelp")}>{t.pricing.billingAnnual}</span>
              <span className="text-xs text-glow font-semibold ml-1">{t.pricing.annualNote}</span>
            </div>
          </div>
          {/* PS-RETAIL-01: retail per-seat tiers. Prices are DRAFT placeholders (see homeCopy.tsx) —
              no public MSSP pricing. */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
            {t.plans.map((plan) => (
              <div key={plan.name} className={"rounded-2xl border p-7 flex flex-col relative " + (plan.highlight ? "border-glow/50 bg-glow/5 shadow-lg shadow-glow/10" : "border-line bg-reef/40")}>
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-lure text-[#1A0710] text-xs px-3">{plan.badge}</Badge>
                  </div>
                )}
                <div className="mb-6">
                  <div className="font-bold text-lg mb-1 text-foam">{plan.name}</div>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="ca-display text-4xl text-foam">{annual ? plan.annualPrice : plan.price}</span>
                    <span className="text-kelp text-sm">{annual ? plan.annualPeriod : plan.period}</span>
                  <div className="text-xs text-glow font-semibold mt-1">{plan.perUser}</div>
                  </div>
                  {annual && !plan.contactSales && (
                    <div className="text-xs text-glow font-semibold mb-1">{t.pricing.annualNote}</div>
                  )}
                  <p className="text-sm text-kelp">{plan.description}</p>
                </div>
                <ul className="space-y-2.5 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-glow flex-shrink-0 mt-0.5" />
                      <span className="text-kelp">{f}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild className={"w-full " + (plan.highlight ? BTN_LURE : BTN_GHOST)} variant={plan.highlight ? "default" : "outline"}>
                  <a href={plan.contactSales ? "mailto:sales@phishsimai.com?subject=Custom%20Pricing%20Inquiry" : getSignupUrl()}>
                    {plan.cta}
                  </a>
                </Button>
              </div>
            ))}
          </div>
          {/* PS-PRICE-04: full capability matrix. Same data source as the cards -- they can never disagree. */}
          <div className="max-w-6xl mx-auto mt-14">
            <h3 className="text-center text-lg font-bold mb-6 text-foam">{t.pricing.compareTitle}</h3>
            <div className="overflow-x-auto rounded-2xl border border-line">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-line bg-reef/40">
                    <th className="text-left p-4 font-semibold text-foam">{t.pricing.featureCol}</th>
                    <th className="p-4 font-semibold text-foam">{t.tierNames.starter}</th>
                    <th className="p-4 font-semibold text-glow">{t.tierNames.growth}</th>
                    <th className="p-4 font-semibold text-foam">{t.tierNames.business}</th>
                    <th className="p-4 font-semibold text-foam">{t.tierNames.enterprise}</th>
                  </tr>
                </thead>
                <tbody>
                  {t.matrix.map((row, i) => (
                    <tr key={row.feature} className={"border-b border-line last:border-0 " + (i % 2 ? "bg-reef/20" : "")}>
                      <td className="p-4 text-kelp">{row.feature}</td>
                      {([row.starter, row.growth, row.business, row.enterprise] as (string | boolean)[]).map((cell, j) => (
                        <td key={j} className={"p-4 text-center " + (j === 1 ? "bg-glow/5" : "")}>
                          {cell === false ? (
                            <span className="text-kelp/40">—</span>
                          ) : cell === true ? (
                            <Check className="w-4 h-4 text-glow mx-auto" />
                          ) : (
                            <span className="font-medium text-foam">{cell}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-center text-xs text-kelp mt-6">
            {t.pricing.moreOrgs}{" "}
            <a href="#msp" className="text-glow hover:underline">{t.pricing.contactSales}</a>
          </p>
        </div>
      </section>

      {/* Mandatory Compliance — US federal/state frameworks. EN only (PS-TR-01: meaningless for
          the Turkish market, and no Turkish regulatory claim is proven to replace it). */}
      {t.compliance && (
      <section id="compliance" className="py-20 bg-lure/5 border-t border-line">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <Badge variant="outline" className="mb-4 border-lure/40 bg-lure/10 text-lure text-xs px-3 py-1">
              <AlertTriangle className="w-3 h-3 mr-1.5" /> Federal and State Legal Requirements
            </Badge>
            <h2 className="ca-display text-4xl mb-4 text-foam">
              Phishing training is not optional —{" "}
              <span className="text-lure">it is the law.</span>
            </h2>
            <p className="text-kelp text-lg">
              Five federal and state regulations <strong className="text-foam">legally require</strong> your organization to conduct phishing awareness training. Non-compliance carries penalties up to <strong className="text-lure">$1.9 million per year</strong>. PhishSim AI gives you the documentation, training records, and compliance certificates to satisfy every audit.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
            {MANDATORY_FRAMEWORKS.map((fw) => (
              <div key={fw.name} className="rounded-xl border border-lure/40 bg-lure/5 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="font-bold text-lg text-foam">{fw.name}</div>
                    <code className="text-xs text-kelp font-mono">{fw.citation}</code>
                  </div>
                  <Badge variant="outline" className="text-xs border border-lure/30 bg-lure/15 text-lure flex-shrink-0 ml-2">
                    <Lock className="w-2.5 h-2.5 mr-1" /> Required
                  </Badge>
                </div>
                <p className="text-sm text-kelp mb-3 leading-relaxed">{fw.description}</p>
                <div className="text-xs text-lure flex items-start gap-1.5">
                  <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  <span><strong>Penalty:</strong> {fw.penalty}</span>
                </div>
                <div className="mt-1 text-xs text-kelp"><strong className="text-foam">Sector:</strong> {fw.sector}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-amber-glow/20 bg-amber-glow/5 p-6 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-amber-glow" />
              <span className="font-semibold text-amber-glow">Strongly Recommended / Best Practice</span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {RECOMMENDED_FRAMEWORKS.map((fw) => (
                <div key={fw.name} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-glow flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-foam">{fw.name}</div>
                    <div className="text-xs text-kelp">{fw.note}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-center">
            <Button asChild size="lg" className={BTN_LURE}>
              <a href={getSignupUrl()}>
                <Shield className="w-4 h-4 mr-2" /> Get Compliant Today — Free Trial
              </a>
            </Button>
          </div>
        </div>
      </section>
      )}

      {/* How It Works */}
      <section className="py-20 border-t border-line">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.how.title}</h2>
            <p className="text-kelp text-lg max-w-2xl mx-auto">{t.how.sub}</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {t.how.steps.map(({ title, desc }, i) => {
              const { step, key, color, bg } = STEP_STYLE[i];
              return (
                <div key={step} className="group text-center">
                  <div className={"w-16 h-16 rounded-2xl border " + bg + " flex items-center justify-center mx-auto mb-4 transition-transform duration-300 group-hover:-translate-y-1"}>
                    <BrandIcon name={key} className={"w-7 h-7 " + color} />
                  </div>
                  <div className="text-xs font-mono text-kelp mb-2">{step}</div>
                  <h3 className="font-bold mb-2 text-foam">{title}</h3>
                  <p className="text-sm text-kelp leading-relaxed">{desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 border-t border-line bg-trench/40">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.features.title}</h2>
            <p className="text-kelp text-lg max-w-2xl mx-auto">{t.features.sub}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.features.items.map((f, i) => {
              const { key, color, bg } = FEATURE_STYLE[i % FEATURE_STYLE.length];
              return (
                <Card key={f.title} className="group border-line bg-reef/40 hover:border-glow/40 transition-colors">
                  <CardContent className="p-6">
                    <div className={"w-10 h-10 rounded-xl " + bg + " flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"}>
                      <BrandIcon name={key} className={"w-5 h-5 " + color} />
                    </div>
                    <h3 className="font-bold mb-2 text-foam">{f.title}</h3>
                    <p className="text-sm text-kelp leading-relaxed">{f.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI Autopilot — the six AI capabilities, framed as one autonomous program (PS-AI-LANDING). */}
      {t.autopilot && (
      <section id="autopilot" className="relative overflow-hidden py-20 border-t border-glow/20 bg-gradient-to-br from-reef/50 via-abyss to-abyss">
        <GlowOrb color="glow" className="-top-28 right-1/3 h-80 w-80" />
        <FishMesh className="pointer-events-none absolute -right-10 top-16 w-64 opacity-[0.07] rotate-6" />
        <div className="container relative">
          <div className="text-center mb-14 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-glow/10 border border-glow/30 rounded-full px-4 py-1.5 mb-5">
              <Brain className="w-3.5 h-3.5 text-glow" />
              <span className="text-glow font-bold text-xs uppercase tracking-widest">{t.autopilot.kicker}</span>
            </div>
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.autopilot.title}</h2>
            <p className="text-kelp text-lg">{t.autopilot.sub}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.autopilot.items.map((f, i) => {
              const { color, bg } = CAP_ACCENT[i % CAP_ACCENT.length];
              return (
                <Card key={f.title} className="group relative overflow-hidden border-line bg-reef/40 hover:border-glow/40 transition-colors">
                  <GlowOrb color="glow" className="-right-10 -top-10 h-24 w-24 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <CardContent className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className={"w-10 h-10 rounded-xl " + bg + " flex items-center justify-center"}>
                        <BrandIcon name={f.icon} className={"w-5 h-5 " + color} />
                      </div>
                      {f.tag && (
                        <Badge variant="outline" className="border-glow/30 bg-glow/10 text-glow text-xs">{f.tag}</Badge>
                      )}
                    </div>
                    <h3 className="font-bold mb-2 text-foam">{f.title}</h3>
                    <p className="text-sm text-kelp leading-relaxed">{f.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <p className="text-center text-xs text-kelp/80 mt-8 max-w-2xl mx-auto">{t.autopilot.foot}</p>
        </div>
      </section>
      )}

      {/* Platform capabilities — shipped operational features beyond the AI core (PS-AI-LANDING). */}
      {t.platform && (
      <section className="py-20 border-t border-line bg-trench/40">
        <div className="container">
          <div className="text-center mb-14 max-w-3xl mx-auto">
            <p className="text-sm text-glow font-semibold uppercase tracking-widest mb-4">{t.platform.kicker}</p>
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.platform.title}</h2>
            <p className="text-kelp text-lg">{t.platform.sub}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {t.platform.items.map((f, i) => {
              const { color, bg } = CAP_ACCENT[i % CAP_ACCENT.length];
              return (
                <div key={f.title} className="group rounded-2xl border border-line bg-reef/40 p-5 hover:border-glow/40 transition-colors flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <div className={"w-9 h-9 rounded-lg " + bg + " flex items-center justify-center transition-transform duration-300 group-hover:scale-110"}>
                      <BrandIcon name={f.icon} className={"w-4 h-4 " + color} />
                    </div>
                    {f.tag && (
                      <Badge variant="outline" className="border-glow/30 bg-glow/10 text-glow text-[10px] px-2 whitespace-normal text-right leading-tight">{f.tag}</Badge>
                    )}
                  </div>
                  <h3 className="font-bold text-sm mb-1.5 text-foam">{f.title}</h3>
                  <p className="text-xs text-kelp leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Speed — replaces the competitor comparison (PS-PRICE-05). */}
      <section className="py-20 border-t border-line">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.speed.title}</h2>
            <p className="text-kelp text-lg max-w-2xl mx-auto">
              {t.speed.sub}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {t.speed.proof.map((s) => (
              <div key={s.label} className="rounded-2xl border border-line bg-reef/40 p-8 text-center">
                <div className="ca-display text-4xl text-glow mb-2">{s.stat}</div>
                <div className="text-sm text-kelp leading-relaxed">{s.label}</div>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-kelp mt-8 max-w-2xl mx-auto">
            {t.speed.foot}
          </p>
        </div>
      </section>

      {/* Cyber Insurance Readiness Pack — Game Changer Feature */}
      <section className="bg-gradient-to-br from-reef/60 via-abyss to-abyss py-20 border-y border-glow/20">
        <div className="container max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 bg-glow/10 border border-glow/30 rounded-full px-4 py-1.5 mb-6">
                <span className="text-glow font-bold text-xs uppercase tracking-widest">{t.insurance.kicker}</span>
              </div>
              <h2 className="ca-display text-4xl mb-4 text-foam">
                {t.insurance.title}
              </h2>
              <p className="text-lg text-kelp mb-6 leading-relaxed">
                {t.insurance.body}
              </p>
              <div className="space-y-3 mb-8">
                {t.insurance.bullets.map(item => (
                  <div key={item} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-glow/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-glow" />
                    </div>
                    <span className="text-sm text-kelp">{item}</span>
                  </div>
                ))}
              </div>
              <Button asChild size="lg" className={"text-base px-8 h-12 whitespace-normal " + BTN_LURE}>
                <a href={getSignupUrl()}>
                  {t.insurance.cta} <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </Button>
            </div>
            <div className="flex-shrink-0 w-full md:w-80">
              <div className="bg-reef/50 border border-line rounded-2xl p-6 shadow-2xl">
                <div className="bg-trench rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-kelp font-mono">{t.insurance.mockTitle}</span>
                    <span className="text-xs text-glow font-bold">PDF</span>
                  </div>
                  {t.insurance.mockRows.map(({ page, desc }) => (
                    <div key={page} className="flex items-center gap-3 py-2 border-b border-line last:border-0">
                      <div className="w-6 h-6 rounded bg-glow/20 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-3 h-3 text-glow" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-foam">{page}</div>
                        <div className="text-xs text-kelp">{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-center">
                  <p className="text-xs text-kelp mb-2">{t.insurance.generatedIn}</p>
                  <p className="ca-display text-2xl text-glow">{t.insurance.seconds}</p>
                  <p className="text-xs text-kelp">{t.insurance.vs}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partner / MSSP Section — SECONDARY. Links to sign-in; no public MSSP pricing. */}
      <section id="msp" className="py-20 border-t border-line bg-trench/40">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-4 border-sky-glow/30 bg-sky-glow/10 text-sky-glow text-xs">
                {t.msp.badge}
              </Badge>
              <h2 className="ca-display text-4xl mb-4 text-foam">
                {t.msp.title}
              </h2>
              <p className="text-kelp text-lg mb-6 leading-relaxed">
                {t.msp.body}
              </p>
              <div className="space-y-3 mb-8">
                {t.msp.bullets.map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-sky-glow flex-shrink-0 mt-0.5" />
                    <span className="text-kelp">{item}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => window.location.href = getLoginUrl("/msp")} className={BTN_LURE}>
                  <Building2 className="w-4 h-4 mr-2" /> {t.msp.portalCta}
                </Button>
                <Button variant="outline" className={BTN_GHOST} onClick={() => window.location.href = getLoginUrl("/msp")}>{t.msp.learnMore}</Button>
              </div>
            </div>
            <div className="space-y-4">
              {t.msp.cards.map(({ title, desc }, i) => {
                const { icon: Icon, color, bg } = MSP_CARD_STYLE[i];
                return (
                  <div key={title} className="flex items-start gap-4 p-4 rounded-xl border border-line bg-reef/40">
                    <div className={"w-9 h-9 rounded-lg " + bg + " flex items-center justify-center flex-shrink-0"}>
                      <Icon className={"w-4 h-4 " + color} />
                    </div>
                    <div>
                      <div className="font-semibold text-sm mb-1 text-foam">{title}</div>
                      <div className="text-xs text-kelp leading-relaxed">{desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* PS-NOFAKE-01: product reasons, no invented testimonials or star ratings. */}
      <section className="py-20 border-t border-line">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.why.title}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {t.why.items.map((v) => (
              <Card key={v.title} className="border-line bg-reef/40">
                <CardContent className="p-6">
                  <div className="font-semibold text-base mb-3 text-foam">{v.title}</div>
                  <p className="text-sm text-kelp leading-relaxed">{v.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 border-t border-line">
        <div className="container max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.faq.title}</h2>
          </div>
          <div className="space-y-3">
            {t.faq.items.map((faq, i) => (
              <div key={i} className="rounded-xl border border-line bg-reef/40 overflow-hidden">
                <button className="w-full flex items-center justify-between p-5 text-left hover:bg-reef/60 transition-colors" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className="font-semibold text-sm pr-4 text-foam">{faq.q}</span>
                  <ChevronRight className={"w-4 h-4 text-kelp flex-shrink-0 transition-transform " + (openFaq === i ? "rotate-90" : "")} />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-sm text-kelp leading-relaxed border-t border-line pt-4">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden py-24 border-t border-line bg-gradient-to-br from-reef/50 via-abyss to-abyss">
        <AuroraBackdrop withConstellation={false} />
        <FishMesh className="pointer-events-none absolute -left-12 bottom-4 w-72 opacity-[0.06] -rotate-6" />
        <div className="container relative text-center max-w-3xl">
          <SectionDivider className="mb-12" />
          <h2 className="ca-display text-5xl mb-4 text-foam">
            {t.finalCta.title}
          </h2>
          <p className="text-xl text-kelp mb-8">{t.finalCta.body}</p>
          <Button asChild size="lg" className={"text-base px-10 h-12 " + BTN_LURE}>
            <a href={getSignupUrl()}>
              {t.finalCta.cta} <ArrowRight className="w-4 h-4 ml-2" />
            </a>
          </Button>
          <p className="text-xs text-kelp mt-4">{t.finalCta.foot}</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line bg-trench/40">
        <div className="container py-12">
          <div className={"grid grid-cols-2 gap-8 mb-10 " + (t.compliance ? "md:grid-cols-5" : "md:grid-cols-4")}>
            <div className="col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <img src="/brand/phishsim-nav.png" alt="PhishSim AI" width={126} height={24} className="h-6 w-auto" />
              </div>
              <p className="text-sm text-kelp mb-4 leading-relaxed max-w-xs">{t.footer.tagline}</p>
              <div className="space-y-1.5 text-sm text-kelp">
                <div className="flex items-start gap-2"><MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" /><span>{t.footer.address}</span></div>
                <div className="flex items-center gap-2"><Globe className="w-3.5 h-3.5" /><a href="https://www.phishsimai.com" className="hover:text-foam transition-colors">www.phishsimai.com</a></div>
                {t.footer.phones.map((p) => (
                  <div key={p.href} className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /><a href={p.href} className="hover:text-foam transition-colors">{p.label}</a></div>
                ))}
                <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /><a href="mailto:info@phishsimai.com" className="hover:text-foam transition-colors">info@phishsimai.com</a></div>
              </div>
            </div>
            <div>
              <div className="font-semibold text-sm mb-3 text-foam">{t.footer.productTitle}</div>
              <ul className="space-y-2 text-sm text-kelp">
                {t.footer.product.map(({ label, href }) => (
                  <li key={label}><a href={href} className="hover:text-foam transition-colors">{label}</a></li>
                ))}
              </ul>
            </div>
            {t.compliance && (
            <div>
              <div className="font-semibold text-sm mb-3 text-foam">{t.footer.complianceTitle}</div>
              <ul className="space-y-2 text-sm text-kelp">
                {t.footer.compliance.map(item => (
                  <li key={item}><a href="#compliance" className="hover:text-foam transition-colors">{item}</a></li>
                ))}
              </ul>
            </div>
            )}
            <div>
              <div className="font-semibold text-sm mb-3 text-foam">{t.footer.companyTitle}</div>
              <ul className="space-y-2 text-sm text-kelp">
                {t.footer.company.map(({ label, href }) => (
                  <li key={label}><a href={href} className="hover:text-foam transition-colors">{label}</a></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-line pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-kelp">
            <span>© {new Date().getFullYear()} {t.footer.rights}</span>
            <div className="flex items-center gap-4">
              <a href="/privacy" className="hover:text-foam transition-colors">{t.footer.privacy}</a>
              <a href="/terms" className="hover:text-foam transition-colors">{t.footer.terms}</a>
              <a href="mailto:support@phishsimai.com" className="hover:text-foam transition-colors">{t.footer.support}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
