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
import type { LucideIcon } from "lucide-react";
import { BrandIcon, type BrandIconName } from "@/components/landing/BrandIcon";
import { HeroArt } from "@/components/landing/HeroArt";
import { ProductMockup } from "@/components/landing/ProductMockup";
import { AuroraBackdrop, GlowOrb, GridTexture, SectionDivider, FishMesh, RadiantRings, RainbowRule } from "@/components/landing/brandArt";
import type { OrbColor } from "@/components/landing/brandArt";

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

// PS-LANDING-COLOR-01 — cohesive multi-accent system. Kaan's note: the page was "almost all
// green/dark" and the cards needed to be "daha güzel ve renkli". Each accent carries a bright
// gradient icon TILE (dark glyph so it pops), a GlowOrb hue, a faint card TINT so no card is a flat
// teal void, a hover border RING, and a coloured tile SHADOW. Varied across every grid → vibrant +
// premium, never neon-soup. Still code-only; EN + TR share it (same component).
type Accent = {
  text: string;      // heading / detail accent text
  tile: string;      // bright gradient icon-tile background
  glyph: string;     // icon colour on the tile (dark for contrast)
  orb: OrbColor;     // GlowOrb hue for hover + section ambiance
  tint: string;      // faint top tint behind the card
  ring: string;      // hover border colour
  shadow: string;    // coloured drop-shadow under the tile
  panel: string;     // richer full-card gradient (platform "everything included" boxes)
  edge: string;      // resting + hover border for the panel boxes
};
const ACCENTS: Record<string, Accent> = {
  mint:   { text: "text-glow",       tile: "bg-gradient-to-br from-[#7CF2D8] to-[#2BB89B]", glyph: "text-[#04222A]", orb: "glow",   tint: "from-glow/[0.10]",       ring: "group-hover:border-glow/50",       shadow: "shadow-[0_10px_26px_-10px_rgba(124,242,216,0.7)]",  panel: "from-glow/[0.16] via-reef/50 to-abyss",      edge: "border-glow/25 hover:border-glow/60" },
  sky:    { text: "text-sky-glow",   tile: "bg-gradient-to-br from-[#8FB8FF] to-[#4F7DF0]", glyph: "text-[#06142E]", orb: "sky",    tint: "from-sky-glow/[0.10]",   ring: "group-hover:border-sky-glow/50",   shadow: "shadow-[0_10px_26px_-10px_rgba(143,184,255,0.7)]",  panel: "from-sky-glow/[0.16] via-reef/50 to-abyss",  edge: "border-sky-glow/25 hover:border-sky-glow/60" },
  lure:   { text: "text-lure",       tile: "bg-gradient-to-br from-[#FF6AA0] to-[#D81E5B]", glyph: "text-[#2A0613]", orb: "lure",   tint: "from-lure/[0.10]",       ring: "group-hover:border-lure/50",       shadow: "shadow-[0_10px_26px_-10px_rgba(255,61,127,0.7)]",   panel: "from-lure/[0.16] via-reef/50 to-abyss",      edge: "border-lure/25 hover:border-lure/60" },
  amber:  { text: "text-amber-glow", tile: "bg-gradient-to-br from-[#FFCF6B] to-[#FF8A3D]", glyph: "text-[#2A1703]", orb: "amber",  tint: "from-amber-glow/[0.10]", ring: "group-hover:border-amber-glow/50", shadow: "shadow-[0_10px_26px_-10px_rgba(255,181,71,0.7)]",   panel: "from-amber-glow/[0.16] via-reef/50 to-abyss",edge: "border-amber-glow/25 hover:border-amber-glow/60" },
  violet: { text: "text-violet",     tile: "bg-gradient-to-br from-[#B9A3FF] to-[#6D4BF0]", glyph: "text-[#120634]", orb: "violet", tint: "from-violet/[0.10]",     ring: "group-hover:border-violet/50",     shadow: "shadow-[0_10px_26px_-10px_rgba(167,139,250,0.7)]",  panel: "from-violet/[0.16] via-reef/50 to-abyss",    edge: "border-violet/25 hover:border-violet/60" },
  coral:  { text: "text-coral",      tile: "bg-gradient-to-br from-[#FF9E7A] to-[#FF4D6D]", glyph: "text-[#2A0A05]", orb: "coral",  tint: "from-coral/[0.10]",      ring: "group-hover:border-coral/50",      shadow: "shadow-[0_10px_26px_-10px_rgba(255,122,89,0.7)]",   panel: "from-coral/[0.16] via-reef/50 to-abyss",     edge: "border-coral/25 hover:border-coral/60" },
  cyan:   { text: "text-cyan-glow",  tile: "bg-gradient-to-br from-[#7DE4F2] to-[#2E9FE0]", glyph: "text-[#042030]", orb: "cyan",   tint: "from-cyan-glow/[0.10]",  ring: "group-hover:border-cyan-glow/50",  shadow: "shadow-[0_10px_26px_-10px_rgba(79,214,232,0.7)]",   panel: "from-cyan-glow/[0.16] via-reef/50 to-abyss", edge: "border-cyan-glow/25 hover:border-cyan-glow/60" },
};
const ACCENT_ORDER = ["mint", "sky", "lure", "amber", "violet", "coral", "cyan"] as const;
const accentAt = (i: number): Accent => ACCENTS[ACCENT_ORDER[i % ACCENT_ORDER.length]];

// A bright gradient icon tile. Accepts a BrandIcon key (iconName) or a lucide icon component (Icon).
function IconTile({
  accent, iconName, Icon, size = "md", className = "",
}: {
  accent: Accent;
  iconName?: BrandIconName;
  Icon?: LucideIcon;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const box = size === "lg" ? "w-14 h-14 rounded-2xl" : size === "sm" ? "w-9 h-9 rounded-lg" : "w-11 h-11 rounded-xl";
  const glyph = size === "lg" ? "w-6 h-6" : size === "sm" ? "w-4 h-4" : "w-5 h-5";
  return (
    <div className={box + " flex items-center justify-center shrink-0 " + accent.tile + " " + accent.shadow + " " + className} aria-hidden="true">
      {iconName ? (
        <BrandIcon name={iconName} className={glyph + " " + accent.glyph} />
      ) : Icon ? (
        <Icon className={glyph + " " + accent.glyph} strokeWidth={2} />
      ) : null}
    </div>
  );
}

// PS-LANDING-WARM-01 — real high-res imagery, wired prominently into the sections they
// illustrate (not one image at the top). Each is 1600×900, on-brand (teal + gold + mint),
// framed with the shared ring motif (.ps-imgframe + mint/gold ring), rounded, soft-shadowed,
// loading="lazy" (except the hero), decoding="async". Hover lift via .ps-tilt is gated behind
// prefers-reduced-motion in index.css. EN + TR share the same images (one component).
function SectionImage({
  src, alt, frame = "mint", eager = false, className = "",
}: {
  src: string;
  alt: string;
  frame?: "mint" | "gold";
  eager?: boolean;
  className?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      width={1600}
      height={900}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={
        "ps-tilt ps-imgframe w-full aspect-[16/9] object-cover " +
        (frame === "gold" ? "ps-imgframe-gold" : "ps-imgframe-mint") +
        " " + className
      }
    />
  );
}

// Icon keys per feature slot (words come from homeCopy.tsx). Colour now rotates via accentAt(i).
const FEATURE_KEYS = ["ai", "builder", "orchestrator", "risk", "training", "consent", "target", "analytics", "scenarios", "certificates"];
const STEP_DEFS = [
  { step: "01", key: "connect" },
  { step: "02", key: "ai" },
  { step: "03", key: "launch" },
  { step: "04", key: "certificates" },
];
const MSP_ICONS: LucideIcon[] = [Users, Palette, BarChart3, Zap];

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
  // PS-LANDING-WARM-01: language-aware strings for image alt text + gold section eyebrows.
  // EN + TR parity is automatic (both routes render this component); only the words differ.
  const eb = (en: string, tr: string) => (t.lang === "tr" ? tr : en);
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
            {/* Hero visual — the real brand image as the centrepiece, with the existing animated
                brand-art SVG kept as a floating "live" badge over its corner so the hero motion
                energy stays (motion gated via prefers-reduced-motion in index.css). */}
            <div className="relative mx-auto w-full max-w-[520px] lg:max-w-[580px]">
              <SectionImage
                src="/brand/img/hero.jpg"
                alt={eb(
                  "A golden phishing hook and a spoofed email envelope caught by a mint security shield over a glowing network mesh.",
                  "Altın bir oltalama kancası ve sahte bir e-posta zarfı, parlayan bir ağ örgüsü üzerinde nane yeşili bir güvenlik kalkanı tarafından yakalanıyor.",
                )}
                eager
                className="shadow-[0_34px_90px_-30px_rgba(124,242,216,0.25)]"
              />
              <HeroArt
                className="ps-float pointer-events-none absolute -bottom-8 -left-8 w-[42%] max-w-[210px] drop-shadow-[0_18px_50px_rgba(124,242,216,0.30)]"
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
        <GlowOrb color="sky" className="top-1/3 left-1/2 h-64 w-64" />
        <GlowOrb color="lure" className="-bottom-24 right-24 h-72 w-72" />
        <div className="container relative py-16">
          <div className="mx-auto max-w-5xl">
            <ProductMockup lang={t.lang} />
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="relative overflow-hidden border-y border-line bg-gradient-to-r from-sky-glow/[0.06] via-reef/40 to-violet/[0.06]">
        <RainbowRule className="absolute inset-x-0 top-0" />
        <GlowOrb color="sky" className="-top-16 left-10 h-40 w-40" />
        <GlowOrb color="violet" className="-bottom-16 right-10 h-40 w-40" />
        <div className="container relative py-9">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {t.stats.map(({ value, label }, i) => (
              <div key={label} className="group">
                <div className={"ca-display text-3xl mb-1 transition-colors " + accentAt(i).text}>{value}</div>
                <div className="text-xs text-kelp">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing band — how pricing works (retail, USD). Graphics only; numbers untouched. */}
      <section className="relative overflow-hidden border-y border-glow/20 py-11 bg-gradient-to-br from-glow/[0.07] via-reef/40 to-cyan-glow/[0.07]">
        <GlowOrb color="glow" className="-top-20 left-1/4 h-52 w-52" />
        <GlowOrb color="cyan" className="-bottom-20 right-1/4 h-52 w-52" />
        <RadiantRings className="pointer-events-none absolute -right-10 top-1/2 hidden h-40 w-40 -translate-y-1/2 opacity-30 md:block" />
        <div className="container relative max-w-4xl mx-auto text-center">
          <p className="text-sm text-glow font-semibold uppercase tracking-widest mb-4">{t.pricingBand.kicker}</p>
          <p className="text-xl md:text-2xl font-medium text-foam leading-relaxed">
            {t.pricingBand.body}
          </p>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative overflow-hidden py-20 border-t border-line bg-trench/40">
        <GlowOrb color="glow" className="-top-24 right-[-4rem] h-72 w-72" />
        <GlowOrb color="violet" className="bottom-10 left-[-5rem] h-72 w-72" />
        <GridTexture />
        <div className="container relative">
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
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-5 max-w-6xl mx-auto">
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
                    <th className="p-4 font-semibold text-foam">{t.tierNames.entry}</th>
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
                      {([row.entry, row.starter, row.growth, row.business, row.enterprise] as (string | boolean)[]).map((cell, j) => (
                        <td key={j} className={"p-4 text-center " + (j === 2 ? "bg-glow/5" : "")}>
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
      <section id="compliance" className="relative overflow-hidden py-20 bg-gradient-to-b from-lure/[0.07] via-abyss to-abyss border-t border-line">
        <GlowOrb color="lure" className="-top-20 left-1/3 h-72 w-72" />
        <GlowOrb color="amber" className="bottom-0 right-1/4 h-64 w-64" />
        <div className="container relative">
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

      {/* How It Works — CREAM light section (PS-LANDING-WARM-01) breaking the dark wall. */}
      <section className="relative overflow-hidden py-20 border-t border-gold/20 bg-cream text-ink">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-gold/10 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-glow/10 blur-[120px]" aria-hidden="true" />
        <div className="container relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
            <div className="text-center lg:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-deep mb-3">{eb("How it works", "Nasıl çalışır")}</p>
              <h2 className="ca-display text-4xl mb-4 text-ink">{t.how.title}</h2>
              <p className="text-ink-soft text-lg max-w-xl mx-auto lg:mx-0">{t.how.sub}</p>
            </div>
            <SectionImage
              src="/brand/img/simulation.jpg"
              alt={eb(
                "A laptop inbox with one phishing email flagged, illustrating a PhishSim AI simulation.",
                "Bir phishing e-postasının işaretlendiği dizüstü bilgisayar gelen kutusu — bir PhishSim AI simülasyonunu gösterir.",
              )}
              frame="gold"
            />
          </div>
          <div className="relative grid md:grid-cols-4 gap-8">
            {/* colourful connector line behind the steps (desktop) */}
            <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-7 hidden h-px md:block bg-gradient-to-r from-glow via-sky-glow via-violet to-lure opacity-60" aria-hidden="true" />
            {t.how.steps.map(({ title, desc }, i) => {
              const { step, key } = STEP_DEFS[i];
              const a = accentAt(i);
              return (
                <div key={step} className="group relative text-center">
                  <div className="relative mx-auto mb-4 w-14 transition-transform duration-300 group-hover:-translate-y-1">
                    <IconTile accent={a} iconName={key} size="lg" className="mx-auto" />
                    <span className={"absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-abyss text-[10px] font-mono font-bold " + a.text}>{step}</span>
                  </div>
                  <h3 className="font-bold mb-2 text-ink">{title}</h3>
                  <p className="text-sm text-ink-soft leading-relaxed">{desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative overflow-hidden py-20 border-t border-line bg-trench/40">
        <GlowOrb color="glow" className="-top-20 left-[-4rem] h-72 w-72" />
        <GlowOrb color="lure" className="top-1/3 right-[-5rem] h-72 w-72" />
        <GlowOrb color="violet" className="-bottom-16 left-1/3 h-64 w-64" />
        <div className="container relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-14">
            <div className="text-center lg:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold mb-3">{eb("Security awareness", "Güvenlik farkındalığı")}</p>
              <h2 className="ca-display text-4xl mb-4 text-foam">{t.features.title}</h2>
              <p className="text-kelp text-lg max-w-xl mx-auto lg:mx-0">{t.features.sub}</p>
            </div>
            <SectionImage
              src="/brand/img/awareness.jpg"
              alt={eb(
                "An employee facing a glowing phishing lure and a beam of light — security awareness training.",
                "Parlayan bir oltalama yemi ve bir ışık huzmesiyle yüzleşen bir çalışan — güvenlik farkındalığı eğitimi.",
              )}
            />
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.features.items.map((f, i) => {
              const key = FEATURE_KEYS[i % FEATURE_KEYS.length];
              const a = accentAt(i);
              return (
                <Card key={f.title} className={"group relative overflow-hidden border-line bg-reef/40 transition-colors " + a.ring}>
                  <div className={"pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b to-transparent " + a.tint} aria-hidden="true" />
                  <GlowOrb color={a.orb} className="-right-8 -top-8 h-24 w-24 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <CardContent className="relative p-6">
                    <IconTile accent={a} iconName={key} className="mb-4 transition-transform duration-300 group-hover:scale-110" />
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
      <section id="autopilot" className="relative overflow-hidden py-20 border-t border-glow/20 bg-gradient-to-br from-violet/[0.08] via-abyss to-reef/40">
        <GlowOrb color="glow" className="-top-28 right-1/3 h-80 w-80" />
        <GlowOrb color="violet" className="top-1/4 left-[-5rem] h-72 w-72" />
        <GlowOrb color="lure" className="-bottom-24 right-10 h-72 w-72" />
        <RadiantRings className="pointer-events-none absolute -left-12 bottom-10 hidden h-48 w-48 opacity-25 lg:block" />
        <FishMesh className="pointer-events-none absolute -right-10 top-16 w-64 opacity-[0.07] rotate-6" />
        <div className="container relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-14">
            <SectionImage
              src="/brand/img/risk.jpg"
              alt={eb(
                "A network of people with coloured risk halos, showing live human-risk scoring.",
                "Renkli risk halelerine sahip bir insan ağı — canlı insan risk skorunu gösterir.",
              )}
              className="order-last lg:order-first"
            />
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-gold/10 border border-gold/40 rounded-full px-4 py-1.5 mb-5">
                <Brain className="w-3.5 h-3.5 text-gold" />
                <span className="text-gold font-bold text-xs uppercase tracking-widest">{t.autopilot.kicker}</span>
              </div>
              <h2 className="ca-display text-4xl mb-4 text-foam">{t.autopilot.title}</h2>
              <p className="text-kelp text-lg max-w-xl mx-auto lg:mx-0">{t.autopilot.sub}</p>
            </div>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.autopilot.items.map((f, i) => {
              const a = accentAt(i);
              return (
                <Card key={f.title} className={"group relative overflow-hidden border-line bg-reef/40 transition-colors " + a.ring}>
                  <div className={"pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b to-transparent " + a.tint} aria-hidden="true" />
                  <GlowOrb color={a.orb} className="-right-10 -top-10 h-24 w-24 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <CardContent className="relative p-6">
                    <div className="flex items-center justify-between mb-4">
                      <IconTile accent={a} iconName={f.icon} />
                      {f.tag && (
                        <Badge variant="outline" className={"border-current/40 bg-current/10 text-xs " + a.text}>{f.tag}</Badge>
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
      <section className="relative overflow-hidden py-20 border-t border-line bg-gradient-to-b from-abyss via-reef/25 to-abyss">
        <GlowOrb color="cyan" className="-top-24 left-1/4 h-80 w-80" />
        <GlowOrb color="amber" className="top-1/3 right-[-4rem] h-72 w-72" />
        <GlowOrb color="lure" className="-bottom-24 left-[-4rem] h-72 w-72" />
        <div className="container relative">
          <div className="text-center mb-14 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-glow/30 bg-glow/10 px-4 py-1.5 mb-5">
              <span className="h-2 w-2 rounded-full bg-gradient-to-br from-glow to-sky-glow" aria-hidden="true" />
              <span className="text-sm text-glow font-semibold uppercase tracking-widest">{t.platform.kicker}</span>
            </div>
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.platform.title}</h2>
            <p className="text-kelp text-lg">{t.platform.sub}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {t.platform.items.map((f, i) => {
              const a = accentAt(i);
              return (
                <div
                  key={f.title}
                  className={"group relative overflow-hidden rounded-2xl border p-5 flex flex-col bg-gradient-to-br transition-all duration-300 hover:-translate-y-1 " + a.panel + " " + a.edge}
                >
                  <GlowOrb color={a.orb} className="-right-10 -top-10 h-28 w-28 opacity-40 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className="relative flex items-center justify-between mb-3">
                    <IconTile accent={a} iconName={f.icon} className="transition-transform duration-300 group-hover:scale-110" />
                    {f.tag && (
                      <Badge variant="outline" className={"border-current/40 bg-current/10 text-[10px] px-2 whitespace-normal text-right leading-tight " + a.text}>{f.tag}</Badge>
                    )}
                  </div>
                  <h3 className="relative font-bold text-sm mb-1.5 text-foam">{f.title}</h3>
                  <p className="relative text-xs text-kelp leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Speed — replaces the competitor comparison (PS-PRICE-05).
          PS-LANDING-CONTRAST-COLOR-01: warm near-black (not teal abyss) + gold hairline, to break
          the near-continuous teal and give the page vertical rhythm. */}
      <section className="relative overflow-hidden py-20 border-t border-gold/20 bg-nearblack">
        <GlowOrb color="amber" className="-top-16 right-1/4 h-64 w-64" />
        <GlowOrb color="glow" className="-bottom-16 left-1/4 h-64 w-64" />
        <div className="container relative">
          <div className="text-center mb-12">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.speed.title}</h2>
            <p className="text-kelp text-lg max-w-2xl mx-auto">
              {t.speed.sub}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {t.speed.proof.map((s, i) => {
              const a = accentAt(i + 3);
              return (
                <div
                  key={s.label}
                  className={"group relative overflow-hidden rounded-2xl border p-8 text-center bg-gradient-to-br transition-all duration-300 hover:-translate-y-1 " + a.panel + " " + a.edge}
                >
                  <GlowOrb color={a.orb} className="-right-8 -top-8 h-24 w-24 opacity-40 transition-opacity duration-500 group-hover:opacity-100" />
                  <div className={"relative ca-display text-4xl mb-2 " + a.text}>{s.stat}</div>
                  <div className="relative text-sm text-kelp leading-relaxed">{s.label}</div>
                </div>
              );
            })}
          </div>
          <p className="text-center text-sm text-kelp mt-8 max-w-2xl mx-auto">
            {t.speed.foot}
          </p>
        </div>
      </section>

      {/* Cyber Insurance Readiness Pack — Game Changer Feature. CREAM light section. */}
      <section className="relative overflow-hidden bg-cream text-ink py-20 border-y border-gold/25">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-gold/10 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-glow/10 blur-[120px]" aria-hidden="true" />
        <RadiantRings className="pointer-events-none absolute right-6 top-8 hidden h-40 w-40 opacity-40 lg:block" />
        <div className="container relative max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 bg-gold/15 border border-gold/40 rounded-full px-4 py-1.5 mb-6">
                <span className="h-2 w-2 rounded-full bg-gradient-to-br from-gold to-amber-glow" aria-hidden="true" />
                <span className="text-gold-deep font-bold text-xs uppercase tracking-widest">{t.insurance.kicker}</span>
              </div>
              <h2 className="ca-display text-4xl mb-4 text-ink">
                {t.insurance.title}
              </h2>
              <p className="text-lg text-ink-soft mb-6 leading-relaxed">
                {t.insurance.body}
              </p>
              <div className="space-y-3 mb-8">
                {t.insurance.bullets.map(item => (
                  <div key={item} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-gold-deep" />
                    </div>
                    <span className="text-sm text-ink-soft">{item}</span>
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
              {/* PS-LANDING-CONTRAST-COLOR-01: solid warm near-black card (was bg-reef/50, a
                  semi-transparent mid-tone over cream that made its labels faint) with a warm gold
                  edge — a crisp dark product card on the cream section, all light text readable. */}
              <div className="bg-nearblack border border-gold/30 rounded-2xl p-6 shadow-2xl">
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
                  {/* Brightened off faint kelp; the "60 sec" key number now reads warm gold. */}
                  <p className="text-xs text-foam/80 mb-2">{t.insurance.generatedIn}</p>
                  <p className="ca-display text-2xl text-gold">{t.insurance.seconds}</p>
                  <p className="text-xs text-foam/70">{t.insurance.vs}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Partner / MSSP Section — SECONDARY. Links to sign-in; no public MSSP pricing. */}
      <section id="msp" className="relative overflow-hidden py-20 border-t border-line bg-gradient-to-br from-sky-glow/[0.07] via-trench/50 to-abyss">
        <GlowOrb color="sky" className="-top-20 right-1/4 h-72 w-72" />
        <GlowOrb color="violet" className="-bottom-20 left-1/4 h-72 w-72" />
        <FishMesh className="pointer-events-none absolute -right-10 bottom-10 w-56 opacity-[0.07] -rotate-6" />
        <div className="container relative">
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
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className={"text-base px-8 h-12 " + BTN_LURE}>
                  <a href="/register">
                    {t.msp.trialCta} <ArrowRight className="w-4 h-4 ml-2" />
                  </a>
                </Button>
                <Button variant="outline" className={BTN_GHOST} onClick={() => window.location.href = getLoginUrl("/msp")}>
                  <Building2 className="w-4 h-4 mr-2" /> {t.msp.portalCta}
                </Button>
                <Button variant="ghost" className="rounded-full text-foam hover:text-glow" onClick={() => window.location.href = getLoginUrl("/msp")}>{t.msp.learnMore}</Button>
              </div>
              <p className="mt-3 text-xs text-kelp">{t.msp.trialLine}</p>
            </div>
            <div className="space-y-4">
              {t.msp.cards.map(({ title, desc }, i) => {
                const Icon = MSP_ICONS[i % MSP_ICONS.length];
                const a = accentAt(i + 1);
                return (
                  <div key={title} className={"group relative overflow-hidden flex items-start gap-4 p-4 rounded-xl border bg-gradient-to-br transition-all duration-300 hover:-translate-y-0.5 " + a.panel + " " + a.edge}>
                    <IconTile accent={a} Icon={Icon} className="transition-transform duration-300 group-hover:scale-110" />
                    <div className="relative">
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

      {/* PS-NOFAKE-01: product reasons, no invented testimonials or star ratings.
          CREAM "why it matters" band (PS-LANDING-WARM-01) with the hook + shield image. */}
      <section className="relative overflow-hidden py-20 border-t border-line bg-trench/30">
        <GlowOrb color="glow" className="-top-16 left-1/4 h-64 w-64" />
        <GlowOrb color="amber" className="-bottom-16 right-1/4 h-64 w-64" />
        <div className="container relative">
          <div className="text-center mb-12 max-w-3xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-glow mb-3">{eb("Why it matters", "Neden önemli")}</p>
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.why.title}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {t.why.items.map((v, i) => {
              const a = accentAt(i + 4);
              return (
                <Card key={v.title} className={"group relative overflow-hidden border-line bg-reef/40 transition-colors " + a.ring}>
                  <div className={"absolute inset-y-0 left-0 w-1 " + a.tile} aria-hidden="true" />
                  <div className={"pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b to-transparent " + a.tint} aria-hidden="true" />
                  <CardContent className="relative p-6 pl-7">
                    <div className={"font-semibold text-base mb-3 " + a.text}>{v.title}</div>
                    <p className="text-sm text-kelp leading-relaxed">{v.body}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ — PS-LANDING-CONTRAST-COLOR-01: warm near-black + gold hairline (was teal abyss). */}
      <section id="faq" className="relative overflow-hidden py-20 border-t border-gold/20 bg-nearblack">
        <GlowOrb color="sky" className="-top-16 right-1/3 h-64 w-64" />
        <GlowOrb color="glow" className="-bottom-16 left-1/3 h-64 w-64" />
        <div className="container relative max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="ca-display text-4xl mb-4 text-foam">{t.faq.title}</h2>
          </div>
          <div className="space-y-3">
            {t.faq.items.map((faq, i) => {
              const a = accentAt(i);
              const open = openFaq === i;
              return (
                <div key={i} className={"rounded-xl border bg-reef/40 overflow-hidden transition-colors " + (open ? "border-line2" : "border-line")}>
                  <button className="w-full flex items-center gap-3 p-5 text-left hover:bg-reef/60 transition-colors" onClick={() => setOpenFaq(open ? null : i)}>
                    <span className={"h-2 w-2 rounded-full flex-shrink-0 " + a.tile} aria-hidden="true" />
                    <span className="font-semibold text-sm pr-4 text-foam flex-1">{faq.q}</span>
                    <ChevronRight className={"w-4 h-4 flex-shrink-0 transition-transform " + (open ? "rotate-90 " + a.text : "text-kelp")} />
                  </button>
                  {open && (
                    <div className="px-5 pb-5 pl-10 text-sm text-kelp leading-relaxed border-t border-line pt-4">{faq.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden py-24 border-t border-line bg-gradient-to-br from-violet/[0.08] via-abyss to-lure/[0.06]">
        <AuroraBackdrop withConstellation={false} />
        <GlowOrb color="violet" className="-top-10 left-10 h-72 w-72" />
        <GlowOrb color="amber" className="-bottom-10 right-10 h-72 w-72" />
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
      <footer className="relative overflow-hidden border-t border-line bg-trench/40">
        <RainbowRule className="absolute inset-x-0 top-0" />
        <GlowOrb color="glow" className="-top-24 right-10 h-56 w-56" />
        <GlowOrb color="violet" className="-bottom-24 left-10 h-56 w-56" />
        <div className="container relative py-12">
          <div className={"grid grid-cols-2 gap-8 mb-10 " + (t.compliance ? "md:grid-cols-5" : "md:grid-cols-4")}>
            <div className="col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <img src="/brand/phishsim-nav.png" alt="PhishSim AI" width={252} height={48} className="h-12 w-auto" />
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
              <a href={t.lang === "tr" ? "/tr/privacy" : "/privacy"} className="hover:text-foam transition-colors">{t.footer.privacy}</a>
              <a href={t.lang === "tr" ? "/tr/terms" : "/terms"} className="hover:text-foam transition-colors">{t.footer.terms}</a>
              <a href="mailto:support@phishsimai.com" className="hover:text-foam transition-colors">{t.footer.support}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
