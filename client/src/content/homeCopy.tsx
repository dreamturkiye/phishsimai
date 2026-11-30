// PS-RETAIL-01 (2026-11-30): the homepage's copy, per language. Home.tsx owns the layout and the
// Concept A design; this file owns the words. "/" renders HOME_EN (US retail), "/tr" renders
// HOME_TR (retail, Turkish interface) — same components, same classes, no visual fork.
//
// POSITIONING (founder decision 2026-11-30): PhishSim AI operates as a US company and sells
// RETAIL-first — a company buys licenses to run controlled, consented phishing simulations against
// its OWN verified employees. MSSP / partner distribution stays supported but SECONDARY: there is
// NO MSSP pricing on any public page. The partner section links to sign-in; MSSP plan numbers live
// behind auth (client/src/content/msspPlans.ts, rendered in MspPortal after login).
//
// Claims rules (PS-NOFAKE-01) apply to BOTH languages: nothing here may say more than the product
// does — no invented logos, testimonials or numbers. "Cancel anytime" / "İstediğiniz zaman iptal"
// is TRUE and kept (PS-STRIPE-LIFECYCLE-01, verified 2026-11-30: live Stripe billing portal has
// subscription_cancel enabled and the webhook reverts the org to free when the subscription ends).
//
// The US federal/state regulatory section (HIPAA, GLBA, NERC CIP, CMMC, NY DFS, SOC 2 …) is EN-only
// (`compliance: true`) — it means nothing to a Turkish buyer, and no Turkish regulatory claim
// (KVKK, BDDK, ISO) replaces it: none is proven in-repo, and PhishSim has NO Turkey entity.
import type { ReactNode } from "react";
import { HOME_TR_FAQS } from "./homeFaqTr";

export type HomeLang = "en" | "tr";
export interface HomeLink { label: string; href: string }
export interface HomePlan {
  name: string; price: string; period: string; perUser: string; description: string;
  features: string[]; cta: string; contactSales: boolean; highlight: boolean; badge?: string;
}
export type MatrixCell = string | boolean;
export interface HomeMatrixRow { feature: string; starter: MatrixCell; growth: MatrixCell; business: MatrixCell; enterprise: MatrixCell }
export interface HomePhone { label: string; href: string }

export interface HomeCopy {
  lang: HomeLang;
  nav: HomeLink[];
  signIn: string;
  startTrial: string;
  hero: { badge: string; title: ReactNode; sub: string; badges: string[] | null; cta: string; checks: string[]; note?: string };
  stats: { value: string; label: string }[];
  pricingBand: { kicker: string; body: ReactNode };
  pricing: { title: ReactNode; sub: ReactNode; compareTitle: string; featureCol: string; moreOrgs: string; contactSales: string };
  plans: HomePlan[];
  matrix: HomeMatrixRow[];
  /** Retail tier labels shown as the pricing table column headers (Home.tsx). */
  tierNames: { starter: string; growth: string; business: string; enterprise: string };
  /** EN only: the US federal/state regulatory section, hero "Required" badges, footer column. */
  compliance: boolean;
  how: { title: string; sub: string; steps: { title: string; desc: string }[] };
  features: { title: string; sub: string; items: { title: string; description: string }[] };
  speed: { title: ReactNode; sub: ReactNode; proof: { stat: string; label: string }[]; foot: ReactNode };
  insurance: {
    kicker: string; title: ReactNode; body: ReactNode; bullets: string[]; cta: string;
    mockTitle: string; mockRows: { page: string; desc: string }[]; generatedIn: string; seconds: string; vs: string;
  };
  /** Partner / MSSP — SECONDARY. Links to sign-in. NO pricing numbers (gated behind auth). */
  msp: { badge: string; title: ReactNode; body: string; bullets: string[]; portalCta: string; learnMore: string; cards: { title: string; desc: string }[] };
  why: { title: string; items: { title: string; body: string }[] };
  faq: { title: string; items: { q: string; a: string }[] };
  finalCta: { title: ReactNode; body: string; cta: string; foot: string };
  footer: {
    tagline: string; address: string; phones: HomePhone[];
    productTitle: string; product: HomeLink[]; complianceTitle: string; compliance: string[];
    companyTitle: string; company: HomeLink[]; rights: string; privacy: string; terms: string; support: string;
  };
}

// Concept A accent gradient: mint-green glow → sky. Used on hero / section highlight words.
const GRAD = "text-transparent bg-clip-text bg-gradient-to-r from-glow to-sky-glow";

// US HQ — same on both language sites. PhishSim AI is a US company; NO Turkey entity, NO Turkish
// VAT/KVKK-in-Turkey claim. The TR site is a US product with a Turkish interface.
const US_HQ_ADDRESS = "PhishSim AI · 3424 Sollers Point Rd, Baltimore, MD 21222, USA";
const US_PHONE: HomePhone = { label: "443-594-1184", href: "tel:4435941184" };
// Turkish-language support line, shown on the TR site alongside the US contacts.
const TR_SUPPORT_PHONE: HomePhone = { label: "+90 538 655 0376 (Türkçe destek)", href: "tel:+905386550376" };

// ─────────────────────────────────────────────────────────────────────────────────────────────
// RETAIL PRICING — DRAFT / PLACEHOLDER (founder decision 2026-11-30).
// ⚠️ DRAFT prices. Kaan will restructure the actual retail tiers and prices after the rest of the
// retail pivot lands. The SHAPE is correct and final: retail = a company licenses its OWN employees,
// priced by per-seat tier (up to 100 / 250 / 500 / enterprise), USD, 30-day free trial, cancel
// anytime. As a deliberate PLACEHOLDER, the numbers MIRROR the current live Stripe plan prices
// (starter $149, growth $299, "pro" $749 shown as Business, enterprise $1499). That keeps the
// price-integrity guard green (server/os/agents/finn.ts audits these claims against live Stripe —
// a public price that does not match Stripe is a flagged defect) until Kaan sets the real retail
// numbers. When he does, update BOTH this file and Stripe together. The old MSSP "manage N client
// organizations" plans are NOT deleted — they live in client/src/content/msspPlans.ts, gated behind
// sign-in. No MSSP numbers appear on any public page.
// ─────────────────────────────────────────────────────────────────────────────────────────────
const RETAIL_PLANS_EN: HomePlan[] = [
  { name: "Starter", price: "$149", period: "/mo", perUser: "up to 100 employees", description: "Protect a small team — live this afternoon.", features: ["Up to 100 employees", "100 simulations / month", "100+ ready-to-send templates", "Core training modules", "Real-time click & report analytics", "Email support"], cta: "Start Free Trial", contactSales: false, highlight: false },
  { name: "Growth", price: "$299", period: "/mo", perUser: "up to 250 employees", description: "The right fit for a growing company.", features: ["Up to 250 employees", "Unlimited simulations", "AI template generator (EN / TR / ES)", "Full training library", "Department risk scoring", "Compliance reporting", "Priority email support"], cta: "Start Free Trial", contactSales: false, highlight: true, badge: "Most Popular" },
  { name: "Business", price: "$749", period: "/mo", perUser: "up to 500 employees", description: "Full program for a mid-size organization.", features: ["Up to 500 employees", "Unlimited simulations", "Advanced analytics & trends", "Compliance automation", "Cyber-insurance evidence pack", "SSO & role-based access", "Chat + email support"], cta: "Start Free Trial", contactSales: false, highlight: false },
  { name: "Enterprise", price: "$1499", period: "/mo", perUser: "up to 5,000 employees", description: "Scale across every department, your way.", features: ["Up to 5,000 employees", "All Business features", "Custom training modules", "Custom frameworks & SSO/SCIM", "Dedicated account manager", "24/7 phone + chat support"], cta: "Contact Sales", contactSales: true, highlight: false },
];
const RETAIL_MATRIX_EN: HomeMatrixRow[] = [
  { feature: "Employees included", starter: "100", growth: "250", business: "500", enterprise: "Unlimited" },
  { feature: "Phishing simulations", starter: "100/mo", growth: "Unlimited", business: "Unlimited", enterprise: "Unlimited" },
  { feature: "Template library", starter: "100+", growth: "100+", business: "100+", enterprise: "100+ + Custom" },
  { feature: "AI template generator", starter: false, growth: true, business: true, enterprise: true },
  { feature: "Training modules", starter: "Core", growth: "Full", business: "Full", enterprise: "All + Custom" },
  { feature: "Risk scoring & analytics", starter: "Basic", growth: "Department", business: "Advanced", enterprise: "Enterprise" },
  { feature: "Compliance reporting", starter: "Basic", growth: "Full", business: "Full + Automation", enterprise: "Full + Custom" },
  { feature: "Cyber-insurance evidence pack", starter: false, growth: false, business: true, enterprise: true },
  { feature: "SSO & role-based access", starter: false, growth: false, business: true, enterprise: "Yes + SCIM" },
  { feature: "Support", starter: "Email", growth: "Priority email", business: "Chat + Email", enterprise: "24/7 Phone + Chat" },
];

const RETAIL_PLANS_TR: HomePlan[] = [
  { name: "Starter", price: "$149", period: "/ay", perUser: "100 çalışana kadar", description: "Küçük bir ekibi koruyun — bugün öğleden sonra yayında.", features: ["100 çalışana kadar", "Ayda 100 simülasyon", "100+ hazır şablon", "Temel eğitim modülleri", "Gerçek zamanlı tıklama ve bildirim analitiği", "E-posta desteği"], cta: "Ücretsiz Deneyin", contactSales: false, highlight: false },
  { name: "Growth", price: "$299", period: "/ay", perUser: "250 çalışana kadar", description: "Büyüyen bir şirket için doğru seçim.", features: ["250 çalışana kadar", "Sınırsız simülasyon", "Yapay zekâ şablon üreticisi (TR / EN / ES)", "Tüm eğitim kütüphanesi", "Departman bazlı risk puanlama", "Denetime hazır raporlama", "Öncelikli e-posta desteği"], cta: "Ücretsiz Deneyin", contactSales: false, highlight: true, badge: "En Çok Tercih Edilen" },
  { name: "Business", price: "$749", period: "/ay", perUser: "500 çalışana kadar", description: "Orta ölçekli bir kurum için eksiksiz program.", features: ["500 çalışana kadar", "Sınırsız simülasyon", "Gelişmiş analitik ve trendler", "Rapor otomasyonu", "Siber sigorta kanıt paketi", "SSO ve rol bazlı erişim", "Sohbet + e-posta desteği"], cta: "Ücretsiz Deneyin", contactSales: false, highlight: false },
  { name: "Enterprise", price: "$1499", period: "/ay", perUser: "5.000 çalışana kadar", description: "Her departmana, kendi kurallarınızla ölçeklenin.", features: ["5.000 çalışana kadar", "Tüm Business özellikleri", "Özel eğitim modülleri", "Özel çerçeveler ve SSO/SCIM", "Özel müşteri temsilcisi", "7/24 telefon + sohbet desteği"], cta: "Satışla İletişime Geçin", contactSales: true, highlight: false },
];
const RETAIL_MATRIX_TR: HomeMatrixRow[] = [
  { feature: "Dahil çalışan", starter: "100", growth: "250", business: "500", enterprise: "Sınırsız" },
  { feature: "Phishing simülasyonları", starter: "100/ay", growth: "Sınırsız", business: "Sınırsız", enterprise: "Sınırsız" },
  { feature: "Şablon kütüphanesi", starter: "100+", growth: "100+", business: "100+", enterprise: "100+ + Özel" },
  { feature: "Yapay zekâ şablon üreticisi", starter: false, growth: true, business: true, enterprise: true },
  { feature: "Eğitim modülleri", starter: "Temel", growth: "Tam", business: "Tam", enterprise: "Tümü + Özel" },
  { feature: "Risk puanlama ve analitik", starter: "Temel", growth: "Departman", business: "Gelişmiş", enterprise: "Kurumsal" },
  { feature: "Denetime hazır raporlama", starter: "Temel", growth: "Tam", business: "Tam + Otomasyon", enterprise: "Tam + Özel" },
  { feature: "Siber sigorta kanıt paketi", starter: false, growth: false, business: true, enterprise: true },
  { feature: "SSO ve rol bazlı erişim", starter: false, growth: false, business: true, enterprise: "Evet + SCIM" },
  { feature: "Destek", starter: "E-posta", growth: "Öncelikli e-posta", business: "Sohbet + E-posta", enterprise: "7/24 Telefon + Sohbet" },
];

export const HOME_EN: HomeCopy = {
  lang: "en",
  nav: [
    { label: "Features", href: "#features" },
    { label: "Compliance", href: "#compliance" },
    { label: "Pricing", href: "#pricing" },
    { label: "Partners", href: "#msp" },
    { label: "KnowBe4 alternative", href: "/knowbe4-alternative" },
    { label: "Blog", href: "/blog" },
  ],
  signIn: "Sign In",
  startTrial: "Start Free Trial",
  hero: {
    // Claims verified: 30-day trial (TRIAL_DAYS=30, no Stripe call at signup, server/db.ts),
    // 10-minute setup, and cancel-anytime (PS-STRIPE-LIFECYCLE-01). No seat-price claim on the
    // hero line — retail prices are placeholders pending the founder's restructure.
    badge: "30-Day Free Trial · No Credit Card · Cancel Anytime · Launch in 10 Min",
    title: <>Your employees are{" "}<span className={GRAD}>one click away</span>{" "}from a breach.</>,
    sub: "PhishSim AI runs realistic, consented phishing simulations against your own team — finds who's at risk before attackers do, then auto-enrolls them in the right training and documents it for every audit. Set up in 10 minutes.",
    badges: ["HIPAA Required", "GLBA Required", "CMMC Required", "NY DFS Required"],
    cta: "Start Free 30-Day Trial",
    checks: ["No credit card required", "Setup in under 10 minutes", "30-day free trial", "Simple USD pricing"],
  },
  stats: [
    { value: "10 min", label: "from signup to first campaign live" },
    { value: "$4.9M", label: "average cost of a phishing breach" },
    { value: "100+", label: "ready-to-send templates, plus AI generation" },
    { value: "67%", label: "of employees click without training" },
  ],
  pricingBand: {
    kicker: "How our pricing works",
    body: <>{"Simple, per-company pricing in US dollars. "}<span className="text-glow font-bold">License your whole team, not one seat at a time.</span>{" Every plan starts with a 30-day free trial — no credit card, cancel anytime."}</>,
  },
  pricing: {
    title: <>Straightforward pricing. <span className="text-glow">Protect your whole team.</span></>,
    sub: <>Pick the tier that matches your headcount. Every plan includes the full simulation engine, the template library, training and reporting. <strong className="text-foam">30-day free trial, no credit card, cancel anytime.</strong> Prices are in US dollars (USD).</>,
    compareTitle: "Compare every feature",
    featureCol: "Feature",
    moreOrgs: "Managing security for several companies, or reselling to clients?",
    contactSales: "See the partner program",
  },
  plans: RETAIL_PLANS_EN,
  matrix: RETAIL_MATRIX_EN,
  tierNames: { starter: "Starter", growth: "Growth", business: "Business", enterprise: "Enterprise" },
  compliance: true,
  how: {
    title: "Up and running in under 10 minutes",
    sub: "No IT team required. No weeks of onboarding. Sign up, import your team, and launch your first campaign.",
    steps: [
      { title: "Import Your Team", desc: "Upload a CSV or add employees manually. Organize by department — Finance, Sales, Management, Operations, Warehouse, or custom." },
      { title: "Launch AI Campaigns", desc: "Choose from 100+ built-in templates or generate new ones with AI. Schedule recurring campaigns with automatic target rotation." },
      { title: "Track and Train", desc: "See who clicked, who submitted credentials, and who reported the email. Auto-enroll at-risk employees in targeted training modules." },
      { title: "Prove Compliance", desc: "Generate compliance reports and certificates for HIPAA, GLBA, NERC CIP, CMMC, NY DFS, SOC 2, and more with one click." },
    ],
  },
  features: {
    title: "The complete phishing simulation platform",
    sub: "Everything you need to run a world-class security awareness program for your team — all in one place.",
    items: [
      { title: "AI-Powered Template Engine", description: "Generate unlimited realistic phishing templates in English, Spanish, and Turkish. Industry-specific attack types across Finance, Healthcare, HR, and more. Lookalike brands only — never a real company's logo." },
      { title: "Consent-First by Design", description: "You can only simulate against your own verified domain and enrolled employees. Verify your domain once; PhishSim will not send a simulation to an address you haven't enrolled." },
      { title: "Department-Based Targeting", description: "Organize employees by Finance, Sales, Management, Operations, Warehouse, or custom departments. Run targeted campaigns that mirror real-world attack patterns." },
      { title: "Real-Time Analytics", description: "Track open rates, click rates, credential submission rates, and improvement trends per department. Identify your highest-risk employees instantly." },
      { title: "15+ Training Modules", description: "Short-form security awareness courses (90% under 5 minutes) covering HIPAA, PCI DSS, GDPR, password hygiene, social engineering, and more." },
      { title: "Compliance Certificates", description: "Auto-generate regulatory compliance certificates for HIPAA, GLBA, NERC CIP, CMMC, NY DFS, SOC 2, and more — each with specific legal citations." },
    ],
  },
  speed: {
    title: <>Live in <span className="text-glow">10 minutes</span>. Not three weeks.</>,
    sub: <>
              Legacy awareness platforms sell you a demo, a procurement cycle, and an onboarding project.
              You sign up, import a CSV, and your first simulation is in inboxes before the coffee goes cold.
            </>,
    proof: [
      { stat: "10 min", label: "from signup to first simulation sent" },
      { stat: "0", label: "onboarding calls, demos, or sales gates required" },
      { stat: "30 days", label: "free trial, no credit card" },
    ],
    foot: <>
            No sales call. No implementation fee. No annual lock-in.
            If it takes longer than 10 minutes to send your first simulation, we want to hear about it.
          </>,
  },
  insurance: {
    kicker: "Industry First",
    title: <>One click.<br /><span className={GRAD}>Broker-ready evidence package.</span></>,
    body: <>Coalition, At-Bay, Travelers, Chubb, and Beazley now require documented phishing simulation data at renewal. Most companies cannot produce it. <strong className="text-foam">PhishSim AI generates the complete carrier supplemental evidence PDF automatically</strong> — timestamped campaign history, click-rate trends, training completion records, and an attestation signature page.</>,
    bullets: [
      "Satisfies all 5 carrier supplemental security awareness questions",
      "Timestamped campaign log accepted by Coalition, At-Bay, Travelers, Chubb and Beazley",
      "Demonstrates click-rate improvement trend — lower premiums for your organization",
      "Branded to your own organization",
      "Generated in 60 seconds. No manual export, no Word docs",
    ],
    cta: "Generate Your First Evidence Pack",
    mockTitle: "ACME Corp — Insurance Pack",
    mockRows: [
      { page: "Cover", desc: "Carrier-addressed evidence header" },
      { page: "Controls", desc: "All 5 checkpoints: PASS" },
      { page: "Summary", desc: "Click rate: 34% to 8% improvement" },
      { page: "Campaign Log", desc: "12 campaigns, timestamped" },
      { page: "Attestation", desc: "Signature-ready for broker" },
    ],
    generatedIn: "Generated in",
    seconds: "60 sec",
    vs: "vs. hours of manual work",
  },
  // PARTNER / MSSP — secondary. NO pricing numbers here; partner pricing is shown only after
  // sign-in (MspPortal). Links go to the portal / sign-in.
  msp: {
    badge: "Partner / MSSP Program",
    title: <>Securing clients, not just a team?{" "}<span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-glow to-glow">Run every client from one portal</span></>,
    body: "MSPs and MSSPs can manage many customer organizations from a single white-label portal — provision new tenants in seconds, run their campaigns and compliance from one dashboard, and present everything under your own brand. Partner pricing and plans are shown after you sign in.",
    bullets: [
      "Full white-label branding — your logo, colors, and custom domain",
      "Provision customer organizations with one click",
      "Consolidated compliance reporting across all customers",
      "Suspend, activate, or upgrade customers instantly",
      "Complete audit trail of all partner actions",
      "PSA ticketing for ConnectWise Manage & Halo — a reported real phishing email can open a ticket in your service desk; simulation reports are scored only and never create tickets",
      "Partner pricing available after sign-in",
    ],
    portalCta: "Open Partner Portal",
    learnMore: "Sign In",
    cards: [
      { title: "Multi-Tenant Management", desc: "Manage many customer organizations from a single login with full isolation between tenants." },
      { title: "White-Label Branding", desc: "Your customers see your brand, not ours. Custom logo, colors, support email, and domain." },
      { title: "Consolidated Reporting", desc: "See compliance scores, campaign performance, and risk levels across all customers at a glance." },
      { title: "Instant Provisioning", desc: "Create a new customer org in under 60 seconds. No waiting, no tickets, no back-and-forth." },
    ],
  },
  // PS-NOFAKE-01: no invented testimonials or star ratings (0 paying customers). These are TRUE,
  // product-level reasons, checkable in-repo.
  why: {
    title: "Why teams choose PhishSim AI",
    items: [
      { title: "License your whole team", body: "Simple per-company pricing in US dollars — pick the tier that matches your headcount, not a line item per seat. Every plan includes the full simulation engine, training and reporting." },
      { title: "Live in under 10 minutes", body: "No security engineer, no procurement review, no implementation call. Import your list and your first campaign runs the same afternoon." },
      { title: "30 days free, no card", body: "Full access for the whole trial — every simulation, every report, every compliance certificate. We ask for a card when you decide to keep it, not before. Cancel anytime." },
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    items: [
      { q: "How quickly can we get started?", a: "Most organizations are running their first phishing campaign within 10 minutes of signing up. Create your org, import your employee list (CSV or manual), pick a template, and launch." },
      { q: "Who can we send simulations to?", a: "Only your own people. You verify your organization's email domain once, and PhishSim will only send simulations to employees you've enrolled on that verified domain. It is a controlled, consented training tool — not a way to email arbitrary external addresses." },
      { q: "Do we need technical expertise to use PhishSim AI?", a: "No. The platform is designed for IT generalists and HR teams, not security engineers. The AI handles template creation, scheduling is automated, and reports are generated with one click." },
      { q: "Will the phishing emails actually be delivered to inboxes?", a: "Yes. We provide SPF/DKIM/DMARC configuration guidance to allowlist our sending infrastructure so your training emails reliably reach your team's inboxes." },
      { q: "Do the templates copy real brands?", a: "No. Our templates and the AI generator use invented lookalike brands and our own original graphics — never a real company's name, logo, or copied creative. The scenarios are realistic; the brands are not real." },
      { q: "How do the compliance certificates work?", a: "After completing the required checklist items for a framework (e.g., HIPAA), you can generate a dated compliance certificate with your organization name, completion percentage, and the specific regulatory citation. These are accepted by most auditors as evidence of a phishing awareness program." },
      { q: "Is there a free trial?", a: "Yes — every plan includes a 30-day free trial with no credit card required, and you can cancel anytime. You get full access to all features during the trial." },
    ],
  },
  finalCta: {
    title: <>Stop waiting for a breach{" "}<span className={GRAD}>to happen.</span></>,
    body: "Every day without a phishing training program is a day your team is exposed. Launch PhishSim AI in 10 minutes — free trial, no credit card.",
    cta: "Start Your Free Trial",
    foot: "No credit card required · 30-day free trial · Cancel anytime",
  },
  footer: {
    tagline: "The AI-powered phishing simulation platform that keeps your organization secure and compliant.",
    address: US_HQ_ADDRESS,
    phones: [US_PHONE],
    productTitle: "Product",
    product: [
      { label: "Features", href: "#features" },
      { label: "Pricing", href: "#pricing" },
      { label: "Free Trial", href: "/trial" },
      { label: "KnowBe4 alternative", href: "/knowbe4-alternative" },
      { label: "Phishing training", href: "/blog" },
      { label: "Phishing simulation software", href: "/phishing-simulation-software" },
      { label: "Security awareness training", href: "/security-awareness-training" },
      { label: "Phishing training for MSPs", href: "/phishing-training-for-msps" },
      { label: "Compliance Center", href: "#compliance" },
    ],
    complianceTitle: "Compliance",
    compliance: ["HIPAA", "GLBA", "NERC CIP", "CMMC / DFARS", "NY DFS Part 500", "SOC 2", "PCI DSS", "NIST CSF"],
    companyTitle: "Company",
    company: [
      { label: "Partner / MSSP program", href: "#msp" },
      { label: "Partner Portal", href: "/msp" },
      { label: "KnowBe4 alternative", href: "/knowbe4-alternative" },
      { label: "KnowBe4 vs PhishSim", href: "/knowbe4-vs" },
      { label: "KnowBe4 pricing", href: "/knowbe4-pricing" },
      { label: "KnowBe4 for MSPs", href: "/knowbe4-for-msps" },
      { label: "About Us", href: "mailto:info@phishsimai.com" },
      { label: "Contact Sales", href: "mailto:sales@phishsimai.com" },
      { label: "Support", href: "mailto:support@phishsimai.com" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
    rights: "PhishSim AI. All rights reserved.",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    support: "Support",
  },
};

// ── Türkçe ────────────────────────────────────────────────────────────────────────────────────
// Written for the Turkish market, not translated line by line. The TR site is a US product with a
// Turkish interface: USD prices, no Turkey entity, no US/UK regulatory section (meaningless here and
// not replaced by any proven Turkish claim), Turkish-language support phone added in the footer.
// Simulation e-postaları Türkçe üretilebilir; kayıt ekranı ve yönetim paneli şu an İngilizcedir.
export const HOME_TR: HomeCopy = {
  lang: "tr",
  nav: [
    { label: "Özellikler", href: "#features" },
    { label: "Fiyatlandırma", href: "#pricing" },
    { label: "İş Ortakları", href: "#msp" },
    { label: "SSS", href: "#faq" },
    { label: "Ücretsiz Deneme", href: "/trial" },
  ],
  signIn: "Giriş Yap",
  startTrial: "Ücretsiz Deneyin",
  hero: {
    badge: "30 Gün Ücretsiz · Kredi Kartı Gerekmez · İstediğiniz Zaman İptal · 10 Dakikada Başlayın",
    title: <>Bir veri ihlali, yalnızca{" "}<span className={GRAD}>tek bir tık</span>{" "}uzakta.</>,
    sub: "PhishSim AI, kendi çalışanlarınıza yönelik gerçekçi ve izinli phishing (oltalama) simülasyonları çalıştırır: riskli çalışanları saldırganlardan önce bulur, otomatik olarak doğru eğitime yönlendirir ve her denetim için belgeler. Kurulum 10 dakika.",
    badges: null,
    cta: "30 Günlük Ücretsiz Denemeyi Başlatın",
    checks: ["Kredi kartı gerekmez", "10 dakikadan kısa kurulum", "30 gün ücretsiz deneme", "Basit USD fiyatlandırma"],
    note: "Simülasyon e-postalarını yapay zekâ ile Türkçe üretebilirsiniz. Kayıt ekranı ve yönetim paneli şu an İngilizcedir. PhishSim AI bir ABD şirketidir; fiyatlar ABD doları (USD) cinsindendir.",
  },
  stats: [
    { value: "10 dk", label: "kayıttan ilk kampanyaya" },
    { value: "$4,9 Mn", label: "bir phishing ihlalinin ortalama maliyeti" },
    { value: "100+", label: "hazır şablon, ayrıca yapay zekâ ile üretim" },
    { value: "3 dil", label: "yapay zekâ şablonları: Türkçe, İngilizce, İspanyolca" },
  ],
  pricingBand: {
    kicker: "Fiyatlandırmamız nasıl işler?",
    body: <>{"Basit, şirket başına fiyatlandırma, ABD doları cinsinden. "}<span className="text-glow font-bold">Tek tek lisans değil, tüm ekibinizi kapsayın.</span>{" Her planda 30 gün ücretsiz deneme — kredi kartı gerekmez, istediğiniz zaman iptal."}</>,
  },
  pricing: {
    title: <>Anlaşılır fiyatlandırma. <span className="text-glow">Tüm ekibinizi koruyun.</span></>,
    sub: <>Çalışan sayınıza uygun paketi seçin. Her planda eksiksiz simülasyon motoru, şablon kütüphanesi, eğitim ve raporlama vardır. <strong className="text-foam">30 gün ücretsiz deneme, kredi kartı gerekmez, istediğiniz zaman iptal.</strong> Fiyatlar ABD doları (USD) cinsindendir.</>,
    compareTitle: "Tüm özellikleri karşılaştırın",
    featureCol: "Özellik",
    moreOrgs: "Birden çok şirketin güvenliğini mi yönetiyorsunuz ya da müşterilerinize mi sunuyorsunuz?",
    contactSales: "İş ortağı programına bakın",
  },
  plans: RETAIL_PLANS_TR,
  matrix: RETAIL_MATRIX_TR,
  tierNames: { starter: "Starter", growth: "Growth", business: "Business", enterprise: "Enterprise" },
  compliance: false,
  how: {
    title: "10 dakikadan kısa sürede kullanıma hazır",
    sub: "BT ekibi gerekmez, haftalarca süren kurulum yok. Kaydolun, ekibinizi içe aktarın ve ilk kampanyanızı başlatın.",
    steps: [
      { title: "Ekibinizi içe aktarın", desc: "CSV yükleyin ya da çalışanları elle ekleyin. Finans, Satış, Yönetim, Operasyon, Depo veya kendi tanımladığınız departmanlara göre düzenleyin." },
      { title: "Yapay zekâ ile kampanya başlatın", desc: "100'den fazla hazır şablondan seçin ya da yapay zekâ ile Türkçe yeni şablonlar üretin. Tekrarlayan kampanyaları otomatik hedef rotasyonuyla planlayın." },
      { title: "Takip edin ve eğitin", desc: "Kimin tıkladığını, kimin kimlik bilgisi girdiğini ve kimin e-postayı bildirdiğini görün. Riskli çalışanları otomatik olarak hedefli eğitim modüllerine kaydedin." },
      { title: "Sonuçları raporlayın", desc: "Kampanya ve eğitim sonuçlarını tek tıkla, yöneticinize ya da denetçinize sunabileceğiniz raporlara dönüştürün." },
    ],
  },
  features: {
    title: "Eksiksiz phishing simülasyon platformu",
    sub: "Ekibiniz için dünya standartlarında bir güvenlik farkındalığı programının ihtiyacı olan her şey, tek bir yerde.",
    items: [
      { title: "Yapay Zekâ Destekli Şablon Motoru", description: "Türkçe, İngilizce ve İspanyolca sınırsız sayıda gerçekçi phishing şablonu üretin. Finans, sağlık, insan kaynakları ve daha fazlası için sektöre özel senaryolar. Yalnızca taklit (lookalike) markalar — asla gerçek bir şirketin logosu değil." },
      { title: "Tasarım Gereği İzinli", description: "Yalnızca kendi doğrulanmış alan adınıza ve kayıtlı çalışanlarınıza simülasyon gönderebilirsiniz. Alan adınızı bir kez doğrulayın; PhishSim, kaydetmediğiniz bir adrese simülasyon göndermez." },
      { title: "Departman Bazlı Hedefleme", description: "Çalışanları Finans, Satış, Yönetim, Operasyon, Depo ya da kendi departmanlarınıza ayırın. Gerçek saldırı kalıplarını taklit eden hedefli kampanyalar yürütün." },
      { title: "Gerçek Zamanlı Analitik", description: "Açılma, tıklama ve kimlik bilgisi girme oranlarını ve departman bazında gelişimi izleyin. En riskli çalışanlarınızı anında görün." },
      { title: "15+ Eğitim Modülü", description: "Kısa güvenlik farkındalığı eğitimleri (%90'ı 5 dakikanın altında): parola hijyeni, sosyal mühendislik ve daha fazlası." },
      { title: "Denetime Hazır Raporlar", description: "Kampanya geçmişini, tıklama oranı trendlerini ve eğitim tamamlama kayıtlarını tarihli raporlar olarak alın; yöneticinize ya da denetçinize kanıt olarak sunun." },
    ],
  },
  speed: {
    title: <>Kurulum <span className="text-glow">10 dakika</span>. Üç hafta değil.</>,
    sub: <>Geleneksel farkındalık platformları size önce bir demo, ardından bir satın alma süreci ve bir kurulum projesi satar. Burada kaydolur, bir CSV yükler ve ilk simülasyonunuzu kahveniz soğumadan gelen kutularına ulaştırırsınız.</>,
    proof: [
      { stat: "10 dk", label: "kayıttan ilk simülasyonun gönderilmesine" },
      { stat: "0", label: "zorunlu kurulum görüşmesi, demo ya da satış adımı" },
      { stat: "30 gün", label: "ücretsiz deneme, kredi kartı gerekmez" },
    ],
    foot: <>Satış görüşmesi yok. Kurulum ücreti yok. Yıllık taahhüt yok. İlk simülasyonunuzu göndermek 10 dakikadan uzun sürerse bunu bilmek isteriz.</>,
  },
  insurance: {
    kicker: "Siber Sigorta Kanıt Paketi",
    title: <>Tek tık.<br /><span className={GRAD}>Sigortacıya hazır kanıt paketi.</span></>,
    body: <>Siber sigorta başvurusunda ya da poliçe yenilemesinde güvenlik farkındalığı programınızın kanıtı istendiğinde hazır olun. <strong className="text-foam">PhishSim AI kanıt PDF'ini otomatik oluşturur</strong>: zaman damgalı kampanya geçmişi, tıklama oranı trendleri, eğitim tamamlama kayıtları ve imzaya hazır bir beyan sayfası.</>,
    bullets: [
      "Zaman damgalı, eksiksiz kampanya kaydı",
      "Tıklama oranındaki gelişimi gösteren trend",
      "Eğitim tamamlama kayıtları",
      "Kendi kurumunuzun markasıyla",
      "60 saniyede hazır; elle dışa aktarma ya da Word belgesi yok",
    ],
    cta: "İlk Kanıt Paketinizi Oluşturun",
    mockTitle: "Örnek A.Ş. — Sigorta Paketi",
    mockRows: [
      { page: "Kapak", desc: "Sigortacıya hitaben kanıt başlığı" },
      { page: "Kontroller", desc: "Farkındalık kontrol noktaları özeti" },
      { page: "Özet", desc: "Örnek: tıklama oranı %34'ten %8'e" },
      { page: "Kampanya Kaydı", desc: "12 kampanya, zaman damgalı" },
      { page: "Beyan", desc: "Sigorta aracısı için imzaya hazır" },
    ],
    generatedIn: "Oluşturma süresi",
    seconds: "60 sn",
    vs: "saatler süren elle çalışma yerine",
  },
  msp: {
    badge: "İş Ortağı / MSSP Programı",
    title: <>Yalnızca bir ekibi değil, müşterileri mi koruyorsunuz?{" "}<span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-glow to-glow">Tüm müşterilerinizi tek portaldan yönetin</span></>,
    body: "MSP ve MSSP'ler, çok sayıda müşteri organizasyonunu tek bir white-label portaldan yönetebilir: yeni kiracıları saniyeler içinde oluşturun, kampanya ve raporlarını tek panelden yürütün, hepsini kendi markanızla sunun. İş ortağı fiyatları ve planları giriş yaptıktan sonra görünür.",
    bullets: [
      "Tam white-label marka: logonuz, renkleriniz ve özel alan adınız",
      "Tek tıkla yeni müşteri organizasyonu oluşturun",
      "Tüm müşterileriniz için birleşik raporlama",
      "Müşterileri anında askıya alın, etkinleştirin veya yükseltin",
      "Tüm iş ortağı işlemleri için eksiksiz denetim kaydı",
      "ConnectWise Manage ve Halo için PSA entegrasyonu: bildirilen gerçek bir phishing e-postası servis masanızda kayıt açabilir; simülasyon bildirimleri asla kayıt açmaz",
      "İş ortağı fiyatlandırması giriş yaptıktan sonra görünür",
    ],
    portalCta: "İş Ortağı Portalına Girin",
    learnMore: "Giriş Yap",
    cards: [
      { title: "Çok Kiracılı Yönetim", desc: "Tek girişle çok sayıda müşteri organizasyonu; kiracılar arasında tam izolasyon." },
      { title: "White-Label Marka", desc: "Müşterileriniz bizim değil, sizin markanızı görür. Özel logo, renkler, destek e-postası ve alan adı." },
      { title: "Birleşik Raporlama", desc: "Tüm müşterilerinizin kampanya performansını ve risk seviyelerini tek bakışta görün." },
      { title: "Anında Kurulum", desc: "Yeni bir müşteri organizasyonunu 60 saniyeden kısa sürede oluşturun. Bekleme, talep ya da yazışma yok." },
    ],
  },
  why: {
    title: "Neden PhishSim AI?",
    items: [
      { title: "Tüm ekibinizi kapsayın", body: "Basit, şirket başına fiyatlandırma, ABD doları cinsinden — tek tek koltuk değil, çalışan sayınıza uygun paketi seçin. Her plan eksiksiz simülasyon motoru, eğitim ve raporlamayı içerir." },
      { title: "10 dakikadan kısa sürede yayında", body: "Güvenlik mühendisi, satın alma incelemesi ya da kurulum toplantısı gerekmez. Listenizi içe aktarın; ilk kampanyanız aynı gün başlasın." },
      { title: "30 gün ücretsiz, kart gerekmez", body: "Deneme boyunca tam erişim: tüm simülasyonlar, tüm raporlar. Kartınızı yalnızca devam etmeye karar verdiğinizde isteriz, öncesinde değil. İstediğiniz zaman iptal." },
    ],
  },
  faq: {
    title: "Sıkça Sorulan Sorular",
    items: HOME_TR_FAQS,
  },
  finalCta: {
    title: <>İhlalin olmasını{" "}<span className={GRAD}>beklemeyin.</span></>,
    body: "Phishing farkındalık programı olmadan geçen her gün, ekibinizin açıkta kaldığı bir gündür. PhishSim AI'ı 10 dakikada başlatın: ücretsiz deneme, kredi kartı gerekmez.",
    cta: "Ücretsiz Denemenizi Başlatın",
    foot: "Kredi kartı gerekmez · 30 gün ücretsiz deneme · İstediğiniz zaman iptal",
  },
  footer: {
    tagline: "Şirketler için yapay zekâ destekli phishing simülasyonu ve güvenlik farkındalığı platformu.",
    address: US_HQ_ADDRESS,
    phones: [US_PHONE, TR_SUPPORT_PHONE],
    productTitle: "Ürün",
    product: [
      { label: "Özellikler", href: "#features" },
      { label: "Fiyatlandırma", href: "#pricing" },
      { label: "İş Ortakları", href: "#msp" },
      { label: "Ücretsiz Deneme", href: "/trial" },
      { label: "English", href: "/" },
    ],
    complianceTitle: "",
    compliance: [],
    companyTitle: "Şirket",
    company: [
      { label: "İş Ortağı Portalı", href: "/msp" },
      { label: "İletişim", href: "mailto:info@phishsimai.com" },
      { label: "Satış", href: "mailto:sales@phishsimai.com" },
      { label: "Destek", href: "mailto:support@phishsimai.com" },
      { label: "Gizlilik Politikası (İngilizce)", href: "/privacy" },
      { label: "Kullanım Koşulları (İngilizce)", href: "/terms" },
    ],
    rights: "PhishSim AI. Tüm hakları saklıdır.",
    privacy: "Gizlilik Politikası",
    terms: "Kullanım Koşulları",
    support: "Destek",
  },
};

export const isTrPath = (pathname: string) => pathname === "/tr" || pathname.startsWith("/tr/");
export const homeCopyFor = (pathname: string): HomeCopy => (isTrPath(pathname) ? HOME_TR : HOME_EN);
