import { useState } from "react";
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
  ChevronRight, Star, Building2, Globe, Mail, Phone,
  Lock, AlertTriangle, FileText, Award, Clock, Target,
  ArrowRight, X, Check, TrendingUp, Layers, BookOpen, Palette, Menu, Ticket
} from "lucide-react";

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

// Icons/colours per slot; the words come from HOME_EN / HOME_TR (content/homeCopy.tsx).
const FEATURE_STYLE = [
  { icon: Brain, color: "text-violet-400", bg: "bg-violet-500/10" },
  { icon: Target, color: "text-cyan-400", bg: "bg-cyan-500/10" },
  { icon: BarChart3, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { icon: BookOpen, color: "text-amber-400", bg: "bg-amber-500/10" },
  { icon: Award, color: "text-rose-400", bg: "bg-rose-500/10" },
  { icon: Layers, color: "text-indigo-400", bg: "bg-indigo-500/10" },
  { icon: Ticket, color: "text-sky-400", bg: "bg-sky-500/10" },
];
const STEP_STYLE = [
  { step: "01", icon: Users, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
  { step: "02", icon: Brain, color: "text-cyan-400", bg: "bg-cyan-500/10 border-cyan-500/20" },
  { step: "03", icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  { step: "04", icon: Award, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
];
const MSP_CARD_STYLE = [
  { icon: Users, color: "text-indigo-400", bg: "bg-indigo-500/10" },
  { icon: Palette, color: "text-violet-400", bg: "bg-violet-500/10" },
  { icon: BarChart3, color: "text-cyan-400", bg: "bg-cyan-500/10" },
  { icon: Zap, color: "text-amber-400", bg: "bg-amber-500/10" },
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
      className={"px-2 py-1 transition-colors " + (lang === code ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}
    >
      {label}
    </a>
  );
  return (
    <div role="group" aria-label="Language / Dil" className="flex items-center rounded-md border border-border/60 text-xs font-semibold overflow-hidden">
      {item("en", "/", "EN")}
      {item("tr", "/tr", "TR")}
    </div>
  );
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [location] = useLocation();
  const seo = seoForPath(location); // PS-SEO-02: shared with the prerender so raw HTML == hydrated
  const t = homeCopyFor(location); // PS-TR-01: "/" -> EN, "/tr" -> TR. Same layout, injected words.

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo title={seo.title} description={seo.description} path={seo.path} lang={seo.lang} alternates={seo.alternates} />
      {/* Navigation */}
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <img src="/brand/phishsim-nav.png" alt="PhishSim AI" width={168} height={32} className="h-8 w-auto" />
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            {t.nav.map(({ label, href }) => (
              <a key={label} href={href} className="hover:text-foreground transition-colors">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <LangSwitch lang={t.lang} />
            <div className="hidden md:flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => window.location.href = getLoginUrl()}>{t.signIn}</Button>
              <Button asChild size="sm">
                <a href={getSignupUrl()}>
                  {t.startTrial} <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </a>
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="md:hidden p-2" aria-label="Menu" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-sm px-4 py-4 flex flex-col gap-1">
            {t.nav.map(({ label, href }) => (
              <a key={label} href={href} className="text-sm text-muted-foreground hover:text-foreground transition-colors py-3 border-b border-border/40 last:border-0"
                onClick={() => setMobileMenuOpen(false)}>{label}</a>
            ))}
            <div className="flex flex-col gap-2 pt-3">
              <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => window.location.href = getLoginUrl()}>{t.signIn}</Button>
              <Button asChild size="sm" className="w-full bg-violet-600 hover:bg-violet-500">
                <a href={getSignupUrl()}>
                  {t.startTrial} <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </a>
              </Button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-950/30 via-background to-background pointer-events-none" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="container relative py-24 md:py-32">
          <div className="max-w-4xl mx-auto text-center">
            <Badge variant="outline" className="mb-6 border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs px-3 py-1 whitespace-normal">
              <Zap className="w-3 h-3 mr-1.5" />
              {t.hero.badge}
            </Badge>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-[1.05]">
              {t.hero.title}
            </h1>
            <p className="text-xl text-muted-foreground mb-4 max-w-2xl mx-auto leading-relaxed">
              {t.hero.sub}
            </p>
            {t.hero.badges && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-10 text-sm">
                {t.hero.badges.map(label => (
                  <Badge key={label} variant="outline" className="border-red-500/30 bg-red-500/10 text-red-400">
                    <AlertTriangle className="w-3 h-3 mr-1" />{label}
                  </Badge>
                ))}
              </div>
            )}
            {!t.hero.badges && <div className="mb-10" />}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-12">
              <Button asChild size="lg" className="text-base px-8 h-12 bg-violet-600 hover:bg-violet-500">
                <a href={getSignupUrl()}>
                  {t.hero.cta} <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
              {t.hero.checks.map(c => (
                <span key={c} className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />{c}</span>
              ))}
            </div>
            {t.hero.note && <p className="mt-6 text-xs text-muted-foreground/80 max-w-xl mx-auto">{t.hero.note}</p>}
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-border/40 bg-secondary/20">
        <div className="container py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {t.stats.map(({ value, label }) => (
              <div key={label}>
                <div className="text-3xl font-black text-foreground mb-1">{value}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PS-NOFAKE-01: this slot held an invented "Real MSP Result". Replaced with the pricing
          comparison, which is checkable against live Stripe (Growth = $299/mo, 500 users). */}
      <section className="bg-violet-950/30 border-y border-violet-500/20 py-10">
        <div className="container max-w-4xl mx-auto text-center">
          <p className="text-sm text-violet-300 font-semibold uppercase tracking-widest mb-4">{t.pricingBand.kicker}</p>
          <p className="text-xl md:text-2xl font-medium text-foreground leading-relaxed">
            {t.pricingBand.body}
          </p>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 border-t border-border/40 bg-secondary/10">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-black mb-4">{t.pricing.title}</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">{t.pricing.sub}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto">
            {t.plans.map((plan) => (
              <div key={plan.name} className={"rounded-2xl border p-7 flex flex-col relative " + (plan.highlight ? "border-violet-500/50 bg-violet-500/5 shadow-lg shadow-violet-500/10" : "border-border/60 bg-card")}>
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-violet-600 text-white text-xs px-3">{plan.badge}</Badge>
                  </div>
                )}
                <div className="mb-6">
                  <div className="font-bold text-lg mb-1">{plan.name}</div>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-4xl font-black">{plan.price}</span>
                    <span className="text-muted-foreground text-sm">{plan.period}</span>
                  <div className="text-xs text-violet-400 font-semibold mt-1">{plan.perUser}</div>
                  </div>
                  <p className="text-sm text-muted-foreground">{plan.description}</p>
                </div>
                <ul className="space-y-2.5 mb-8 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{f}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild className={"w-full " + (plan.highlight ? "bg-violet-600 hover:bg-violet-500" : "")} variant={plan.highlight ? "default" : "outline"}>
                  <a href={plan.contactSales ? "mailto:sales@phishsimai.com?subject=Enterprise%20Inquiry" : getSignupUrl()}>
                    {plan.cta}
                  </a>
                </Button>
              </div>
            ))}
          </div>
          {/* PS-PRICE-04: full capability matrix. Same data source as the cards -- they can never disagree. */}
          <div className="max-w-6xl mx-auto mt-14">
            <h3 className="text-center text-lg font-bold mb-6">{t.pricing.compareTitle}</h3>
            <div className="overflow-x-auto rounded-2xl border border-border/60">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-border/60 bg-secondary/30">
                    <th className="text-left p-4 font-semibold">{t.pricing.featureCol}</th>
                    <th className="p-4 font-semibold">Starter</th>
                    <th className="p-4 font-semibold text-violet-400">Growth</th>
                    <th className="p-4 font-semibold">Pro</th>
                    <th className="p-4 font-semibold">Enterprise</th>
                  </tr>
                </thead>
                <tbody>
                  {t.matrix.map((row, i) => (
                    <tr key={row.feature} className={"border-b border-border/40 last:border-0 " + (i % 2 ? "bg-secondary/10" : "")}>
                      <td className="p-4 text-muted-foreground">{row.feature}</td>
                      {([row.starter, row.growth, row.pro, row.enterprise] as (string | boolean)[]).map((cell, j) => (
                        <td key={j} className={"p-4 text-center " + (j === 1 ? "bg-violet-500/5" : "")}>
                          {cell === false ? (
                            <span className="text-muted-foreground/40">—</span>
                          ) : cell === true ? (
                            <Check className="w-4 h-4 text-violet-400 mx-auto" />
                          ) : (
                            <span className="font-medium">{cell}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            {t.pricing.moreOrgs}{" "}
            <a href="mailto:sales@phishsimai.com" className="text-violet-400 hover:underline">{t.pricing.contactSales}</a>
          </p>
        </div>
      </section>

      {/* Mandatory Compliance — US federal/state frameworks. EN only (PS-TR-01: meaningless for
          the Turkish market, and no Turkish regulatory claim is proven to replace it). */}
      {t.compliance && (
      <section id="compliance" className="py-20 bg-red-950/10">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <Badge variant="outline" className="mb-4 border-red-500/40 bg-red-500/10 text-red-400 text-xs px-3 py-1">
              <AlertTriangle className="w-3 h-3 mr-1.5" /> Federal and State Legal Requirements
            </Badge>
            <h2 className="text-4xl font-black mb-4">
              Phishing training is not optional —{" "}
              <span className="text-red-400">it is the law.</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              Five federal and state regulations <strong className="text-foreground">legally require</strong> your organization to conduct phishing awareness training. Non-compliance carries penalties up to <strong className="text-red-400">$1.9 million per year</strong>. PhishSim AI gives you the documentation, training records, and compliance certificates to satisfy every audit.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
            {MANDATORY_FRAMEWORKS.map((fw) => (
              <div key={fw.name} className="rounded-xl border border-red-500/40 bg-red-500/5 p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="font-bold text-lg">{fw.name}</div>
                    <code className="text-xs text-muted-foreground font-mono">{fw.citation}</code>
                  </div>
                  <Badge variant="outline" className="text-xs border border-red-500/30 bg-red-500/15 text-red-400 flex-shrink-0 ml-2">
                    <Lock className="w-2.5 h-2.5 mr-1" /> Required
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{fw.description}</p>
                <div className="text-xs text-red-400 flex items-start gap-1.5">
                  <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  <span><strong>Penalty:</strong> {fw.penalty}</span>
                </div>
                <div className="mt-1 text-xs text-muted-foreground"><strong className="text-foreground">Sector:</strong> {fw.sector}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-6 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-4 h-4 text-amber-400" />
              <span className="font-semibold text-amber-400">Strongly Recommended / Best Practice</span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {RECOMMENDED_FRAMEWORKS.map((fw) => (
                <div key={fw.name} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium">{fw.name}</div>
                    <div className="text-xs text-muted-foreground">{fw.note}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="text-center">
            <Button asChild size="lg" className="bg-red-600 hover:bg-red-500 text-white">
              <a href={getSignupUrl()}>
                <Shield className="w-4 h-4 mr-2" /> Get Compliant Today — Free Trial
              </a>
            </Button>
          </div>
        </div>
      </section>
      )}

      {/* How It Works */}
      <section className="py-20 border-t border-border/40">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-black mb-4">{t.how.title}</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">{t.how.sub}</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {t.how.steps.map(({ title, desc }, i) => {
              const { step, icon: Icon, color, bg } = STEP_STYLE[i];
              return (
                <div key={step} className="text-center">
                  <div className={"w-16 h-16 rounded-2xl border " + bg + " flex items-center justify-center mx-auto mb-4"}>
                    <Icon className={"w-7 h-7 " + color} />
                  </div>
                  <div className="text-xs font-mono text-muted-foreground mb-2">{step}</div>
                  <h3 className="font-bold mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 border-t border-border/40 bg-secondary/10">
        <div className="container">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-black mb-4">{t.features.title}</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">{t.features.sub}</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.features.items.map((f, i) => {
              const { icon: Icon, color, bg } = FEATURE_STYLE[i];
              return (
                <Card key={f.title} className="border-border/60 bg-card hover:border-border transition-colors">
                  <CardContent className="p-6">
                    <div className={"w-10 h-10 rounded-xl " + bg + " flex items-center justify-center mb-4"}>
                      <Icon className={"w-5 h-5 " + color} />
                    </div>
                    <h3 className="font-bold mb-2">{f.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Speed — replaces the competitor comparison (PS-PRICE-05). */}
      <section className="py-20 border-t border-border/40">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-black mb-4">{t.speed.title}</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              {t.speed.sub}
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {t.speed.proof.map((s) => (
              <div key={s.label} className="rounded-2xl border border-border/60 bg-card p-8 text-center">
                <div className="text-4xl font-black text-violet-400 mb-2">{s.stat}</div>
                <div className="text-sm text-muted-foreground leading-relaxed">{s.label}</div>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground mt-8 max-w-2xl mx-auto">
            {t.speed.foot}
          </p>
        </div>
      </section>

      {/* Cyber Insurance Readiness Pack — Game Changer Feature */}
      <section className="bg-gradient-to-br from-violet-950/40 via-background to-background py-20 border-y border-violet-500/20">
        <div className="container max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row gap-12 items-center">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/30 rounded-full px-4 py-1.5 mb-6">
                <span className="text-violet-400 font-bold text-xs uppercase tracking-widest">{t.insurance.kicker}</span>
              </div>
              <h2 className="text-4xl font-black mb-4 leading-tight">
                {t.insurance.title}
              </h2>
              <p className="text-lg text-muted-foreground mb-6 leading-relaxed">
                {t.insurance.body}
              </p>
              <div className="space-y-3 mb-8">
                {t.insurance.bullets.map(item => (
                  <div key={item} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-green-400" />
                    </div>
                    <span className="text-sm text-muted-foreground">{item}</span>
                  </div>
                ))}
              </div>
              <Button asChild size="lg" className="bg-violet-600 hover:bg-violet-500 text-base px-8 h-12 whitespace-normal">
                <a href={getSignupUrl()}>
                  {t.insurance.cta} <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </Button>
            </div>
            <div className="flex-shrink-0 w-full md:w-80">
              <div className="bg-card border border-border rounded-2xl p-6 shadow-2xl">
                <div className="bg-slate-900 rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-slate-400 font-mono">{t.insurance.mockTitle}</span>
                    <span className="text-xs text-green-400 font-bold">PDF</span>
                  </div>
                  {t.insurance.mockRows.map(({ page, desc }) => (
                    <div key={page} className="flex items-center gap-3 py-2 border-b border-slate-700/50 last:border-0">
                      <div className="w-6 h-6 rounded bg-violet-500/20 flex items-center justify-center flex-shrink-0">
                        <FileText className="w-3 h-3 text-violet-400" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-200">{page}</div>
                        <div className="text-xs text-slate-500">{desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground mb-2">{t.insurance.generatedIn}</p>
                  <p className="text-2xl font-black text-violet-400">{t.insurance.seconds}</p>
                  <p className="text-xs text-muted-foreground">{t.insurance.vs}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MSP Section */}
      <section id="msp" className="py-20 border-t border-border/40 bg-secondary/10">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-4 border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs">
                {t.msp.badge}
              </Badge>
              <h2 className="text-4xl font-black mb-4">
                {t.msp.title}
              </h2>
              <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
                {t.msp.body}
              </p>
              <div className="space-y-3 mb-8">
                {t.msp.bullets.map((item) => (
                  <div key={item} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                    <span className="text-muted-foreground">{item}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => window.location.href = "/msp"} className="bg-indigo-600 hover:bg-indigo-500">
                  <Building2 className="w-4 h-4 mr-2" /> {t.msp.portalCta}
                </Button>
                <Button variant="outline" onClick={() => window.location.href = getLoginUrl()}>{t.msp.learnMore}</Button>
              </div>
            </div>
            <div className="space-y-4">
              {t.msp.cards.map(({ title, desc }, i) => {
                const { icon: Icon, color, bg } = MSP_CARD_STYLE[i];
                return (
                  <div key={title} className="flex items-start gap-4 p-4 rounded-xl border border-border/60 bg-card">
                    <div className={"w-9 h-9 rounded-lg " + bg + " flex items-center justify-center flex-shrink-0"}>
                      <Icon className={"w-4 h-4 " + color} />
                    </div>
                    <div>
                      <div className="font-semibold text-sm mb-1">{title}</div>
                      <div className="text-xs text-muted-foreground leading-relaxed">{desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* PS-NOFAKE-01: was "Trusted by security-conscious teams" over three invented testimonials.
          Same layout, same components — only the content changed. No star ratings: a rating with
          no rater is the fabrication in its purest form. */}
      <section className="py-20 border-t border-border/40">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-black mb-4">{t.why.title}</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {t.why.items.map((v) => (
              <Card key={v.title} className="border-border/60 bg-card">
                <CardContent className="p-6">
                  <div className="font-semibold text-base mb-3">{v.title}</div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{v.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 border-t border-border/40">
        <div className="container max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-black mb-4">{t.faq.title}</h2>
          </div>
          <div className="space-y-3">
            {t.faq.items.map((faq, i) => (
              <div key={i} className="rounded-xl border border-border/60 bg-card overflow-hidden">
                <button className="w-full flex items-center justify-between p-5 text-left hover:bg-secondary/30 transition-colors" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className="font-semibold text-sm pr-4">{faq.q}</span>
                  <ChevronRight className={"w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform " + (openFaq === i ? "rotate-90" : "")} />
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border/40 pt-4">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24 border-t border-border/40 bg-gradient-to-br from-violet-950/30 via-background to-background">
        <div className="container text-center max-w-3xl">
          <h2 className="text-5xl font-black mb-4">
            {t.finalCta.title}
          </h2>
          <p className="text-xl text-muted-foreground mb-8">{t.finalCta.body}</p>
          <Button asChild size="lg" className="text-base px-10 h-12 bg-violet-600 hover:bg-violet-500">
            <a href={getSignupUrl()}>
              {t.finalCta.cta} <ArrowRight className="w-4 h-4 ml-2" />
            </a>
          </Button>
          <p className="text-xs text-muted-foreground mt-4">{t.finalCta.foot}</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-secondary/10">
        <div className="container py-12">
          <div className={"grid grid-cols-2 gap-8 mb-10 " + (t.compliance ? "md:grid-cols-5" : "md:grid-cols-4")}>
            <div className="col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <img src="/brand/phishsim-nav.png" alt="PhishSim AI" width={126} height={24} className="h-6 w-auto" />
              </div>
              <p className="text-sm text-muted-foreground mb-4 leading-relaxed max-w-xs">{t.footer.tagline}</p>
              <div className="space-y-1.5 text-sm text-muted-foreground">
                <div className="flex items-center gap-2"><Globe className="w-3.5 h-3.5" /><a href="https://www.phishsimai.com" className="hover:text-foreground transition-colors">www.phishsimai.com</a></div>
                <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /><a href="tel:4435941184" className="hover:text-foreground transition-colors">443-594-1184</a></div>
                <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5" /><a href="mailto:info@phishsimai.com" className="hover:text-foreground transition-colors">info@phishsimai.com</a></div>
              </div>
            </div>
            <div>
              <div className="font-semibold text-sm mb-3">{t.footer.productTitle}</div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {t.footer.product.map(({ label, href }) => (
                  <li key={label}><a href={href} className="hover:text-foreground transition-colors">{label}</a></li>
                ))}
              </ul>
            </div>
            {t.compliance && (
            <div>
              <div className="font-semibold text-sm mb-3">{t.footer.complianceTitle}</div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {t.footer.compliance.map(item => (
                  <li key={item}><a href="#compliance" className="hover:text-foreground transition-colors">{item}</a></li>
                ))}
              </ul>
            </div>
            )}
            <div>
              <div className="font-semibold text-sm mb-3">{t.footer.companyTitle}</div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {t.footer.company.map(({ label, href }) => (
                  <li key={label}><a href={href} className="hover:text-foreground transition-colors">{label}</a></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-border/40 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} {t.footer.rights}</span>
            <div className="flex items-center gap-4">
              <a href="/privacy" className="hover:text-foreground transition-colors">{t.footer.privacy}</a>
              <a href="/terms" className="hover:text-foreground transition-colors">{t.footer.terms}</a>
              <a href="mailto:support@phishsimai.com" className="hover:text-foreground transition-colors">{t.footer.support}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
