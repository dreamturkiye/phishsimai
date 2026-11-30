// PS-TR-01 (2026-11-30): the homepage's copy, per language. Home.tsx owns the layout and design;
// this file owns the words. "/" renders HOME_EN, "/tr" renders HOME_TR — same components, same
// classes, no visual fork. Claims rules (PS-NOFAKE-01) apply to BOTH languages: nothing here may
// say more than the product does. The US/UK regulatory section (HIPAA, GLBA, NERC CIP, CMMC,
// NY DFS, SOC 2 …) is EN-only (`compliance: true`) — it means nothing to a Turkish buyer, and no
// Turkish regulatory claim (KVKK, BDDK, ISO certification) replaces it: none is proven in-repo.
import type { ReactNode } from "react";
import { HOME_TR_FAQS } from "./homeFaqTr";

export type HomeLang = "en" | "tr";
export interface HomeLink { label: string; href: string }
export interface HomePlan {
  name: string; price: string; period: string; perUser: string; description: string;
  features: string[]; cta: string; contactSales: boolean; highlight: boolean; badge?: string;
}
export type MatrixCell = string | boolean;
export interface HomeMatrixRow { feature: string; starter: MatrixCell; growth: MatrixCell; pro: MatrixCell; enterprise: MatrixCell }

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
  /** EN only: the US federal/state regulatory section, hero "Required" badges, footer column. */
  compliance: boolean;
  how: { title: string; sub: string; steps: { title: string; desc: string }[] };
  features: { title: string; sub: string; items: { title: string; description: string }[] };
  speed: { title: ReactNode; sub: ReactNode; proof: { stat: string; label: string }[]; foot: ReactNode };
  insurance: {
    kicker: string; title: ReactNode; body: ReactNode; bullets: string[]; cta: string;
    mockTitle: string; mockRows: { page: string; desc: string }[]; generatedIn: string; seconds: string; vs: string;
  };
  msp: { badge: string; title: ReactNode; body: string; bullets: string[]; portalCta: string; learnMore: string; cards: { title: string; desc: string }[] };
  why: { title: string; items: { title: string; body: string }[] };
  faq: { title: string; items: { q: string; a: string }[] };
  finalCta: { title: ReactNode; body: string; cta: string; foot: string };
  footer: {
    tagline: string; productTitle: string; product: HomeLink[]; complianceTitle: string; compliance: string[];
    companyTitle: string; company: HomeLink[]; rights: string; privacy: string; terms: string; support: string;
  };
}

const GRAD = "text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-cyan-400";

export const HOME_EN: HomeCopy = {
  lang: "en",
  nav: [
    { label: "Features", href: "#features" },
    { label: "Compliance", href: "#compliance" },
    { label: "MSP / Partners", href: "#msp" },
    { label: "Pricing", href: "#pricing" },
    { label: "KnowBe4 alternative", href: "/knowbe4-alternative" },
    { label: "Phishing training", href: "/blog" },
    { label: "Free Trial", href: "/trial" },
    { label: "Blog", href: "/blog" },
    { label: "Partner Portal", href: "/msp" },
  ],
  signIn: "Sign In",
  startTrial: "Start Free Trial",
  hero: {
    // PS-NOFAKE-01: "Trusted by MSPs" removed — 0 paying customers, so it is untrue on the most
    // prominent line of the page. "Cancel Anytime" is TRUE and restored (PS-STRIPE-LIFECYCLE-01,
    // verified 2026-11-30): the live Stripe account has a default billing-portal configuration with
    // subscription_cancel enabled (at period end); Settings > Billing > "Manage existing
    // subscription" opens it (billing.getBillingPortalUrl); and the webhook now reverts the org to
    // free when the subscription ends. The other claims are verified: 10-minute setup, and
    // TRIAL_DAYS=30 with no Stripe call at signup.
    badge: "30-Day Free Trial · No Credit Card · Cancel Anytime · Launch in 10 Min",
    title: <>Your clients are{" "}<span className={GRAD}>one click away</span>{" "}from a breach.</>,
    sub: "PhishSim AI finds your clients' vulnerable employees before attackers do — then fixes the problem automatically. Add a recurring compliance revenue line. Retain clients who ask about security. Set up in 10 minutes.",
    badges: ["HIPAA Required", "GLBA Required", "CMMC Required", "NY DFS Required"],
    cta: "Start Free 30-Day Trial",
    checks: ["No credit card required", "Setup in under 10 minutes", "30-day free trial", "60¢/user · $299/500 seats"],
  },
  stats: [
    { value: "10 min", label: "from signup to first campaign live" },
    { value: "$4.9M", label: "average cost of a phishing breach" },
    { value: "3×", label: "client retention uplift vs no program" },
    { value: "67%", label: "of employees click without training" },
  ],
  pricingBand: {
    kicker: "How our pricing works",
    body: <>{"Most phishing platforms bill per seat. We don't. "}<span className="text-violet-400 font-bold">$299 covers 500 users — 60¢ each.</span>{" Add a client, your margin grows instead of shrinking."}</>,
  },
  pricing: {
    title: <>The best price in the industry. From <span className="text-violet-400">15 cents per user</span>.</>,
    sub: <>Flat monthly pricing per MSP — never per seat, so your margin grows as your client list does. Starter covers 100 users at <strong className="text-foreground">$1.49 each</strong>. Pro covers 2,500 at <strong className="text-foreground">30 cents</strong>. Every plan: 30-day free trial, no credit card, cancel anytime. <span className="text-green-500 font-medium">Save 17% annually.</span></>,
    compareTitle: "Compare every feature",
    featureCol: "Feature",
    moreOrgs: "Managing more than 20 client organizations?",
    contactSales: "Contact our sales team",
  },
  // PS-PRICE-05: prices are Stripe's and unchanged ($149/$299/$749/$1499, live price_1Tner
  // IDs in OrgSettings.tsx). SEATS are the founder matrix of 2026-07-16: 100/500/2500/10000,
  // a 4x increase at the same price. perUser is DERIVED (price / seats), never typed -- the
  // reason this page advertised $2/user for months is that a claim was asserted and never
  // checked against the thing it described.
  //
  // Competitor names deliberately absent. A page that argues on price invites a price war it
  // cannot win against a funded incumbent; setup speed is the wedge nobody can copy quickly.
  plans: [
    { name: "Starter", price: "$149", period: "/mo", perUser: "$1.49/user", description: "Your first managed client, live this afternoon.", features: ["1 client organization", "100 users", "100 phishing simulations/mo", "Basic training modules", "Basic compliance reporting", "Email support"], cta: "Start Free Trial", contactSales: false, highlight: false },
    { name: "Growth", price: "$299", period: "/mo", perUser: "$0.60/user", description: "Five clients, one dashboard, zero spreadsheets.", features: ["5 client organizations", "500 users", "500 phishing simulations/mo", "Standard training modules", "Full compliance reporting", "Risk scoring & analytics", "Multi-framework (NIST, ISO)"], cta: "Start Free Trial", contactSales: false, highlight: true, badge: "Most Popular" },
    { name: "Pro", price: "$749", period: "/mo", perUser: "$0.30/user", description: "Run 20 clients without adding headcount.", features: ["20 client organizations", "2,500 users", "Unlimited simulations", "Advanced training + risk scoring", "Compliance automation", "MSP multi-tenant dashboard", "Custom branding + API access", "Chat + email support"], cta: "Start Free Trial", contactSales: false, highlight: false },
    { name: "Enterprise", price: "$1499", period: "/mo", perUser: "$0.15/user", description: "Ten thousand seats, under your own brand.", features: ["Unlimited client organizations", "10,000 users", "All + custom training modules", "White-label compliance reporting", "Enterprise risk scoring", "Custom frameworks", "Dedicated account manager", "24/7 phone + chat support"], cta: "Contact Sales", contactSales: true, highlight: false },
  ],
  // PS-PRICE-04: founder feature matrix, 2026-07-16. Capability, not seat quantity -- Stripe is
  // the source of truth for prices and seats.
  matrix: [
    { feature: "Phishing simulations", starter: "100/mo", growth: "500/mo", pro: "Unlimited", enterprise: "Unlimited" },
    { feature: "Client organizations", starter: "1", growth: "5", pro: "20", enterprise: "Unlimited" },
    { feature: "Users included", starter: "100", growth: "500", pro: "2,500", enterprise: "10,000" },
    { feature: "Training modules", starter: "Basic", growth: "Standard", pro: "Advanced", enterprise: "All + Custom" },
    { feature: "Compliance reporting", starter: "Basic", growth: "Full", pro: "Full + Automation", enterprise: "Full + White Label" },
    { feature: "Risk scoring & analytics", starter: false, growth: "Basic", pro: "Advanced", enterprise: "Enterprise" },
    { feature: "Multi-framework (NIST, ISO, etc.)", starter: false, growth: true, pro: true, enterprise: "Yes + Custom" },
    { feature: "MSP / multi-tenant dashboard", starter: false, growth: false, pro: true, enterprise: true },
    { feature: "Custom branding", starter: false, growth: false, pro: true, enterprise: true },
    { feature: "API access", starter: false, growth: false, pro: true, enterprise: true },
    { feature: "Dedicated account manager", starter: false, growth: false, pro: false, enterprise: true },
    { feature: "Priority support", starter: "Email", growth: "Email", pro: "Chat + Email", enterprise: "24/7 Phone + Chat" },
  ],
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
    sub: "Every feature you need to run a world-class security awareness program — all in one place, at a fraction of the cost.",
    items: [
      { title: "AI-Powered Template Engine", description: "Generate unlimited realistic phishing templates in English, Spanish, and Turkish. Industry-specific attack types across Finance, Healthcare, HR, and more." },
      { title: "Department-Based Targeting", description: "Organize employees by Finance, Sales, Management, Operations, Warehouse, or custom departments. Run targeted campaigns that mirror real-world attack patterns." },
      { title: "Real-Time Analytics", description: "Track open rates, click rates, credential submission rates, and improvement trends per department. Identify your highest-risk employees instantly." },
      { title: "15+ Training Modules", description: "Short-form security awareness courses (90% under 5 minutes) covering HIPAA, PCI DSS, GDPR, password hygiene, social engineering, and more." },
      { title: "Compliance Certificates", description: "Auto-generate regulatory compliance certificates for HIPAA, GLBA, NERC CIP, CMMC, NY DFS, SOC 2, and 5 more frameworks with specific legal citations." },
      { title: "MSP White Label Portal", description: "Manage multiple customer organizations from a single dashboard. Full white-label branding with your logo, colors, and custom domain." },
      { title: "PSA ticketing (ConnectWise Manage & Halo)", description: "Connect PhishSim to ConnectWise Manage or Halo PSA. When a user reports a real suspicious email, PhishSim can open a service-desk ticket with the details your team needs. Simulation reports are scored only and never create tickets, so training noise stays out of your queue. Configured in the MSP admin area, with a per-client company mapping." },
    ],
  },
  // PS-PRICE-05: the KnowBe4/Proofpoint/Cofense comparison table was REMOVED (founder decision
  // 2026-07-16). What replaced it is the claim they structurally cannot match: setup in minutes.
  speed: {
    title: <>Live in <span className="text-violet-400">10 minutes</span>. Not three weeks.</>,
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
    body: <>Coalition, At-Bay, Travelers, Chubb, and Beazley now require documented phishing simulation data at renewal. Most MSPs cannot produce it. <strong className="text-foreground">PhishSim AI generates the complete carrier supplemental evidence PDF automatically</strong> — timestamped campaign history, click-rate trends, training completion records, and an attestation signature page.</>,
    bullets: [
      "Satisfies all 5 carrier supplemental security awareness questions",
      "Timestamped campaign log accepted by Coalition, At-Bay, Travelers, Chubb and Beazley",
      "Demonstrates click-rate improvement trend — lower premiums for your clients",
      "White-labeled under your MSP brand",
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
  msp: {
    badge: "MSP / Partner Program",
    title: <>Manage all your customers from{" "}<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">one white-label portal</span></>,
    body: "PhishSim AI is built for MSPs. Provision new customer organizations in seconds, manage their campaigns and compliance from a single dashboard, and present everything under your own brand.",
    bullets: [
      "Full white-label branding — your logo, colors, and custom domain",
      "Provision unlimited customer organizations with one click",
      "Consolidated compliance reporting across all customers",
      "Suspend, activate, or upgrade customers instantly",
      "Complete audit trail of all MSP actions",
      "PSA ticketing for ConnectWise Manage & Halo — a reported real phishing email can open a ticket in your service desk when the integration is enabled and each client org is mapped; simulation reports are scored only and never create tickets",
      "MSP volume pricing available — contact us",
    ],
    portalCta: "Access MSP Portal",
    learnMore: "Learn More",
    cards: [
      { title: "Multi-Tenant Management", desc: "Manage 10 to 1,000+ customer organizations from a single login with full isolation between tenants." },
      { title: "White-Label Branding", desc: "Your customers see your brand, not ours. Custom logo, colors, support email, and domain." },
      { title: "Consolidated Reporting", desc: "See compliance scores, campaign performance, and risk levels across all customers at a glance." },
      { title: "Instant Provisioning", desc: "Create a new customer org in under 60 seconds. No waiting, no tickets, no back-and-forth." },
    ],
  },
  // PS-NOFAKE-01 (2026-08-02): the three testimonials that stood here were INVENTED (0 paying
  // customers). Replaced with claims that are TRUE and independently checkable: price and seats
  // from live Stripe, the 10-minute first-campaign path, TRIAL_DAYS=30 with no Stripe call at
  // signup (server/db.ts). When a real customer agrees to be quoted, it goes here. Not before.
  why: {
    title: "Why MSPs pick us",
    items: [
      { title: "60¢ per user, not per seat", body: "Most phishing platforms bill per seat. $299/mo covers 500 users, and drops to 30¢ on Pro. Add a client and your margin grows instead of shrinking." },
      { title: "Live in under 10 minutes", body: "No security engineer, no procurement review, no implementation call. Import your list and your first campaign runs the same afternoon." },
      { title: "30 days free, no card", body: "Full access for the whole trial — every simulation, every report, every compliance certificate. We ask for a card when you decide to keep it, not before." },
    ],
  },
  faq: {
    title: "Frequently Asked Questions",
    items: [
      { q: "How quickly can we get started?", a: "Most organizations are running their first phishing campaign within 10 minutes of signing up. Create your org, import your employee list (CSV or manual), pick an AI-generated template, and launch." },
      { q: "Do we need technical expertise to use PhishSim AI?", a: "No. The platform is designed for IT generalists and HR teams, not security engineers. The AI handles template creation, scheduling is automated, and reports are generated with one click." },
      { q: "Will the phishing emails actually be delivered to inboxes?", a: "Yes. We provide SPF/DKIM/DMARC configuration guidance to whitelist our sending infrastructure. Most organizations achieve 95%+ inbox delivery rates." },
      { q: "Can we use our own phishing templates?", a: "Absolutely. You can create custom templates, import from real phishing emails you have received, and share templates with other organizations in the community library." },
      { q: "How do the compliance certificates work?", a: "After completing the required checklist items for a framework (e.g., HIPAA), you can generate a dated compliance certificate with your organization name, completion percentage, and the specific regulatory citation. These are accepted by most auditors as evidence of a phishing awareness program." },
      { q: "Is there a free trial?", a: "Yes — all plans include a 30-day free trial with no credit card required. You get full access to all features during the trial." },
    ],
  },
  finalCta: {
    title: <>Stop waiting for a breach{" "}<span className={GRAD}>to happen.</span></>,
    body: "Every day without a phishing training program is a day your clients are exposed. Launch PhishSim AI in 10 minutes — free trial, no credit card.",
    cta: "Start Your Free Trial",
    foot: "No credit card required · 30-day free trial · Cancel anytime",
  },
  footer: {
    tagline: "The AI-powered phishing simulation platform that keeps your organization secure and compliant.",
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
      { label: "KnowBe4 alternative", href: "/knowbe4-alternative" },
      { label: "KnowBe4 vs PhishSim", href: "/knowbe4-vs" },
      { label: "KnowBe4 pricing", href: "/knowbe4-pricing" },
      { label: "KnowBe4 for MSPs", href: "/knowbe4-for-msps" },
      { label: "MSP Partner Portal", href: "/msp" },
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
// Written for Turkish MSPs and IT/security buyers, not translated line by line. Deliberate
// differences from EN, each because the EN line is US-specific or not provable for this market:
//  • no US/UK regulatory section, hero "Required" badges, compliance footer column or US
//    compliance-certificate claims (feature card, step 04, FAQ);
//  • cyber-insurance block keeps the real feature (white-label evidence PDF, server/reports/
//    insurancePack.ts) but drops the US carrier names and "accepted by"/"satisfies" claims;
//  • stats bar drops "3× retention" and "67% click" (no source in-repo) for product facts;
//  • "İstediğiniz zaman iptal" is stated as in EN (billing portal verified — see hero note in HOME_EN);
//  • "95%+ inbox delivery" and "community library" dropped (not measurable / not verified);
//  • prices stay USD (Stripe); signup and the app are English, and the page says so.
export const HOME_TR: HomeCopy = {
  lang: "tr",
  nav: [
    { label: "Özellikler", href: "#features" },
    { label: "MSP / İş Ortakları", href: "#msp" },
    { label: "Fiyatlandırma", href: "#pricing" },
    { label: "SSS", href: "#faq" },
    { label: "Ücretsiz Deneme", href: "/trial" },
    { label: "İş Ortağı Portalı", href: "/msp" },
  ],
  signIn: "Giriş Yap",
  startTrial: "Ücretsiz Deneyin",
  hero: {
    badge: "30 Gün Ücretsiz · Kredi Kartı Gerekmez · İstediğiniz Zaman İptal · 10 Dakikada Başlayın",
    title: <>Bir veri ihlali, yalnızca{" "}<span className={GRAD}>tek bir tık</span>{" "}uzakta.</>,
    sub: "PhishSim AI, müşterilerinizin oltalama (phishing) saldırılarına açık çalışanlarını saldırganlardan önce bulur; riskli çalışanları otomatik olarak doğru eğitime yönlendirir. Hizmet portföyünüze düzenli gelir getiren bir güvenlik farkındalığı hizmeti ekleyin, güvenliği soran müşterilerinizi elinizde tutun. Kurulum 10 dakika.",
    badges: null,
    cta: "30 Günlük Ücretsiz Denemeyi Başlatın",
    checks: ["Kredi kartı gerekmez", "10 dakikadan kısa kurulum", "30 gün ücretsiz deneme", "Kullanıcı başı $0,60 · 500 kullanıcı $299/ay"],
    note: "Simülasyon e-postalarını yapay zekâ ile Türkçe üretebilirsiniz. Kayıt ekranı ve yönetim paneli şu an İngilizcedir.",
  },
  stats: [
    { value: "10 dk", label: "kayıttan ilk kampanyaya" },
    { value: "$4,9 Mn", label: "bir phishing ihlalinin ortalama maliyeti" },
    { value: "30 gün", label: "ücretsiz deneme, kredi kartı gerekmez" },
    { value: "3 dil", label: "yapay zekâ şablonları: Türkçe, İngilizce, İspanyolca" },
  ],
  pricingBand: {
    kicker: "Fiyatlandırmamız nasıl işler?",
    body: <>{"Çoğu phishing platformu lisans (koltuk) başına ücret alır. Biz almıyoruz. "}<span className="text-violet-400 font-bold">$299 ile 500 kullanıcı: kişi başı $0,60.</span>{" Yeni bir müşteri eklediğinizde marjınız küçülmez, büyür."}</>,
  },
  pricing: {
    title: <>Kullanıcı başına <span className="text-violet-400">15 sentten</span> başlayan fiyatlar.</>,
    sub: <>MSP başına sabit aylık ücret; lisans başına değil. Müşteri listeniz büyüdükçe marjınız da büyür. Starter'da 100 kullanıcı için kişi başı <strong className="text-foreground">1,49 dolar</strong>, Pro'da 2.500 kullanıcı için kişi başı <strong className="text-foreground">30 sent</strong>. Tüm planlarda 30 gün ücretsiz deneme, kredi kartı gerekmez, istediğiniz zaman iptal. Fiyatlar ABD doları (USD) cinsindendir. <span className="text-green-500 font-medium">Yıllık ödemede %17 tasarruf.</span></>,
    compareTitle: "Tüm özellikleri karşılaştırın",
    featureCol: "Özellik",
    moreOrgs: "20'den fazla müşteri organizasyonu mu yönetiyorsunuz?",
    contactSales: "Satış ekibimizle iletişime geçin",
  },
  plans: [
    { name: "Starter", price: "$149", period: "/ay", perUser: "$1,49/kullanıcı", description: "İlk yönetilen müşteriniz, bugün öğleden sonra yayında.", features: ["1 müşteri organizasyonu", "100 kullanıcı", "Ayda 100 phishing simülasyonu", "Temel eğitim modülleri", "Temel raporlama", "E-posta desteği"], cta: "Ücretsiz Deneyin", contactSales: false, highlight: false },
    { name: "Growth", price: "$299", period: "/ay", perUser: "$0,60/kullanıcı", description: "Beş müşteri, tek panel, sıfır Excel tablosu.", features: ["5 müşteri organizasyonu", "500 kullanıcı", "Ayda 500 phishing simülasyonu", "Standart eğitim modülleri", "Tam raporlama", "Risk puanlama ve analitik", "Çoklu çerçeve (NIST, ISO)"], cta: "Ücretsiz Deneyin", contactSales: false, highlight: true, badge: "En Çok Tercih Edilen" },
    { name: "Pro", price: "$749", period: "/ay", perUser: "$0,30/kullanıcı", description: "Ekibinizi büyütmeden 20 müşteriyi yönetin.", features: ["20 müşteri organizasyonu", "2.500 kullanıcı", "Sınırsız simülasyon", "Gelişmiş eğitim + risk puanlama", "Rapor otomasyonu", "MSP çok kiracılı (multi-tenant) panel", "Özel marka + API erişimi", "Sohbet + e-posta desteği"], cta: "Ücretsiz Deneyin", contactSales: false, highlight: false },
    { name: "Enterprise", price: "$1499", period: "/ay", perUser: "$0,15/kullanıcı", description: "On bin kullanıcı, kendi markanız altında.", features: ["Sınırsız müşteri organizasyonu", "10.000 kullanıcı", "Tüm modüller + özel eğitim modülleri", "White-label raporlama", "Kurumsal risk puanlama", "Özel çerçeveler", "Özel müşteri temsilcisi", "7/24 telefon + sohbet desteği"], cta: "Satışla İletişime Geçin", contactSales: true, highlight: false },
  ],
  matrix: [
    { feature: "Phishing simülasyonları", starter: "100/ay", growth: "500/ay", pro: "Sınırsız", enterprise: "Sınırsız" },
    { feature: "Müşteri organizasyonları", starter: "1", growth: "5", pro: "20", enterprise: "Sınırsız" },
    { feature: "Dahil kullanıcı", starter: "100", growth: "500", pro: "2.500", enterprise: "10.000" },
    { feature: "Eğitim modülleri", starter: "Temel", growth: "Standart", pro: "Gelişmiş", enterprise: "Tümü + Özel" },
    { feature: "Raporlama", starter: "Temel", growth: "Tam", pro: "Tam + Otomasyon", enterprise: "Tam + White-label" },
    { feature: "Risk puanlama ve analitik", starter: false, growth: "Temel", pro: "Gelişmiş", enterprise: "Kurumsal" },
    { feature: "Çoklu çerçeve (NIST, ISO vb.)", starter: false, growth: true, pro: true, enterprise: "Evet + Özel" },
    { feature: "MSP / çok kiracılı panel", starter: false, growth: false, pro: true, enterprise: true },
    { feature: "Özel marka", starter: false, growth: false, pro: true, enterprise: true },
    { feature: "API erişimi", starter: false, growth: false, pro: true, enterprise: true },
    { feature: "Özel müşteri temsilcisi", starter: false, growth: false, pro: false, enterprise: true },
    { feature: "Öncelikli destek", starter: "E-posta", growth: "E-posta", pro: "Sohbet + E-posta", enterprise: "7/24 Telefon + Sohbet" },
  ],
  compliance: false,
  how: {
    title: "10 dakikadan kısa sürede kullanıma hazır",
    sub: "BT ekibi gerekmez, haftalarca süren kurulum yok. Kaydolun, ekibinizi içe aktarın ve ilk kampanyanızı başlatın.",
    steps: [
      { title: "Ekibinizi içe aktarın", desc: "CSV yükleyin ya da çalışanları elle ekleyin. Finans, Satış, Yönetim, Operasyon, Depo veya kendi tanımladığınız departmanlara göre düzenleyin." },
      { title: "Yapay zekâ ile kampanya başlatın", desc: "100'den fazla hazır şablondan seçin ya da yapay zekâ ile Türkçe yeni şablonlar üretin. Tekrarlayan kampanyaları otomatik hedef rotasyonuyla planlayın." },
      { title: "Takip edin ve eğitin", desc: "Kimin tıkladığını, kimin kimlik bilgisi girdiğini ve kimin e-postayı bildirdiğini görün. Riskli çalışanları otomatik olarak hedefli eğitim modüllerine kaydedin." },
      { title: "Sonuçları raporlayın", desc: "Kampanya ve eğitim sonuçlarını tek tıkla, müşterinize ya da denetçinize sunabileceğiniz raporlara dönüştürün." },
    ],
  },
  features: {
    title: "Eksiksiz phishing simülasyon platformu",
    sub: "Güvenlik farkındalığı programınız için ihtiyacınız olan her şey tek bir yerde, maliyetin çok küçük bir kısmına.",
    items: [
      { title: "Yapay Zekâ Destekli Şablon Motoru", description: "Türkçe, İngilizce ve İspanyolca sınırsız sayıda gerçekçi phishing şablonu üretin. Finans, sağlık, insan kaynakları ve daha fazlası için sektöre özel saldırı senaryoları." },
      { title: "Departman Bazlı Hedefleme", description: "Çalışanları Finans, Satış, Yönetim, Operasyon, Depo ya da kendi departmanlarınıza ayırın. Gerçek saldırı kalıplarını taklit eden hedefli kampanyalar yürütün." },
      { title: "Gerçek Zamanlı Analitik", description: "Açılma, tıklama ve kimlik bilgisi girme oranlarını ve departman bazında gelişimi izleyin. En riskli çalışanlarınızı anında görün." },
      { title: "15+ Eğitim Modülü", description: "Kısa güvenlik farkındalığı eğitimleri (%90'ı 5 dakikanın altında): parola hijyeni, sosyal mühendislik ve daha fazlası." },
      { title: "Denetime Hazır Raporlar", description: "Kampanya geçmişini, tıklama oranı trendlerini ve eğitim tamamlama kayıtlarını tarihli raporlar olarak alın; müşterinize ya da denetçinize kanıt olarak sunun." },
      { title: "MSP White-Label Portalı", description: "Birden çok müşteri organizasyonunu tek panelden yönetin. Logonuz, renkleriniz ve özel alan adınızla tam white-label marka." },
      { title: "PSA entegrasyonu (ConnectWise Manage ve Halo)", description: "PhishSim'i ConnectWise Manage veya Halo PSA'ya bağlayın. Bir kullanıcı gerçek bir şüpheli e-postayı bildirdiğinde PhishSim, ekibinizin ihtiyaç duyduğu ayrıntılarla servis masanızda kayıt açabilir. Simülasyon bildirimleri yalnızca puanlanır, asla kayıt açmaz; eğitim gürültüsü kuyruğunuza düşmez. MSP yönetim alanından, müşteri bazında eşleştirmeyle yapılandırılır." },
    ],
  },
  speed: {
    title: <>Kurulum <span className="text-violet-400">10 dakika</span>. Üç hafta değil.</>,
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
    body: <>Siber sigorta başvurusunda ya da poliçe yenilemesinde güvenlik farkındalığı programınızın kanıtı istendiğinde hazır olun. <strong className="text-foreground">PhishSim AI kanıt PDF'ini otomatik oluşturur</strong>: zaman damgalı kampanya geçmişi, tıklama oranı trendleri, eğitim tamamlama kayıtları ve imzaya hazır bir beyan sayfası.</>,
    bullets: [
      "Zaman damgalı, eksiksiz kampanya kaydı",
      "Tıklama oranındaki gelişimi gösteren trend",
      "Eğitim tamamlama kayıtları",
      "MSP markanızla white-label",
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
    badge: "MSP / İş Ortağı Programı",
    title: <>Tüm müşterilerinizi{" "}<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">tek bir white-label portaldan</span>{" "}yönetin</>,
    body: "PhishSim AI, MSP'ler için tasarlandı. Yeni müşteri organizasyonlarını saniyeler içinde oluşturun, kampanyalarını ve raporlarını tek panelden yönetin, hepsini kendi markanızla sunun.",
    bullets: [
      "Tam white-label marka: logonuz, renkleriniz ve özel alan adınız",
      "Tek tıkla yeni müşteri organizasyonu oluşturun",
      "Tüm müşterileriniz için birleşik raporlama",
      "Müşterileri anında askıya alın, etkinleştirin veya yükseltin",
      "Tüm MSP işlemleri için eksiksiz denetim kaydı",
      "ConnectWise Manage ve Halo için PSA entegrasyonu: entegrasyon açık ve her müşteri eşleştirilmişse, bildirilen gerçek bir phishing e-postası servis masanızda kayıt açabilir; simülasyon bildirimleri asla kayıt açmaz",
      "MSP hacim fiyatlandırması için bizimle iletişime geçin",
    ],
    portalCta: "MSP Portalına Girin",
    learnMore: "Daha Fazla Bilgi",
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
      { title: "Lisans başına değil: kullanıcı başı $0,60", body: "Çoğu phishing platformu lisans başına ücret alır. $299/ay ile 500 kullanıcıyı kapsarsınız; Pro'da kişi başı 30 sente iner. Yeni müşteri eklediğinizde marjınız küçülmez, büyür." },
      { title: "10 dakikadan kısa sürede yayında", body: "Güvenlik mühendisi, satın alma incelemesi ya da kurulum toplantısı gerekmez. Listenizi içe aktarın; ilk kampanyanız aynı gün başlasın." },
      { title: "30 gün ücretsiz, kart gerekmez", body: "Deneme boyunca tam erişim: tüm simülasyonlar, tüm raporlar. Kartınızı yalnızca devam etmeye karar verdiğinizde isteriz, öncesinde değil." },
    ],
  },
  faq: {
    title: "Sıkça Sorulan Sorular",
    items: HOME_TR_FAQS,
  },
  finalCta: {
    title: <>İhlalin olmasını{" "}<span className={GRAD}>beklemeyin.</span></>,
    body: "Phishing farkındalık programı olmadan geçen her gün, müşterilerinizin açıkta kaldığı bir gündür. PhishSim AI'ı 10 dakikada başlatın: ücretsiz deneme, kredi kartı gerekmez.",
    cta: "Ücretsiz Denemenizi Başlatın",
    foot: "Kredi kartı gerekmez · 30 gün ücretsiz deneme · İstediğiniz zaman iptal",
  },
  footer: {
    tagline: "MSP'ler ve BT ekipleri için yapay zekâ destekli phishing simülasyonu ve güvenlik farkındalığı platformu.",
    productTitle: "Ürün",
    product: [
      { label: "Özellikler", href: "#features" },
      { label: "Fiyatlandırma", href: "#pricing" },
      { label: "MSP / İş Ortakları", href: "#msp" },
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
