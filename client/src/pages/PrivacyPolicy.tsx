import { Shield, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/Seo";
import { seoForPath } from "@/lib/seoMeta";
import { useLocale } from "@/i18n";
import { isTrPath } from "@/content/homeCopy";

// PS-TR-LEGAL (2026-12-03): the Privacy Policy is served in English at /privacy and in Turkish at
// /tr/privacy. A Turkish visitor who arrives via /tr (locale cached "tr") also sees Turkish at
// /privacy. The Turkish text is a faithful translation of the English — same obligations, same
// claims — it does not add or change any legal term. EN output is unchanged.

interface Para { lead?: string; text: string }
interface Section { h: string; paras?: Para[]; contact?: true }
interface Copy {
  back: string;
  title: string;
  updated: string; // "Last updated:" / "Son güncelleme:"
  dateLocale: string;
  sections: Section[];
  contactIntro: string;
  emailLabel: string;
  phoneLabel: string;
  websiteLabel: string;
}

const EMAIL = "privacy@phishsimai.com";
const PHONE = "443-594-1184";
const WEBSITE = "www.phishsimai.com";

const EN: Copy = {
  back: "Back to Home",
  title: "Privacy Policy",
  updated: "Last updated:",
  dateLocale: "en-US",
  contactIntro: "If you have questions about this Privacy Policy, please contact us at:",
  emailLabel: "Email:",
  phoneLabel: "Phone:",
  websiteLabel: "Website:",
  sections: [
    {
      h: "1. Introduction",
      paras: [{ text: 'PhishSim AI ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our phishing simulation and security awareness platform at www.phishsimai.com (the "Service"). Please read this policy carefully. If you disagree with its terms, please discontinue use of the Service.' }],
    },
    {
      h: "2. Information We Collect",
      paras: [
        { lead: "Account Information:", text: "When you register, we collect your name, email address, organization name, and authentication credentials." },
        { lead: "Employee / Target Data:", text: "Organizations using our platform may upload employee names, email addresses, and department assignments for the purpose of running phishing simulations. This data is processed solely on behalf of the subscribing organization and is not used for any other purpose." },
        { lead: "Campaign Data:", text: "We collect data about phishing simulation campaigns including send times, email open events, link click events, and credential submission events. This data is used exclusively to generate security awareness reports for your organization." },
        { lead: "Usage Data:", text: "We automatically collect certain information about how you interact with the Service, including IP addresses, browser type, pages visited, and time spent on pages, for the purpose of improving the platform." },
      ],
    },
    {
      h: "3. How We Use Your Information",
      paras: [{ text: "We use the information we collect to: (a) provide, operate, and maintain the Service; (b) generate phishing simulation reports and compliance documentation for your organization; (c) send administrative communications such as account confirmations and security alerts; (d) comply with legal obligations; and (e) improve and personalize the Service. We do not sell, trade, or rent your personal information to third parties." }],
    },
    {
      h: "4. Data Retention",
      paras: [{ text: "We retain your account and campaign data for as long as your subscription is active. Upon account termination, we will delete your data within 90 days unless a longer retention period is required by law. Employee simulation data (opens, clicks, submissions) is retained for up to 3 years to support compliance reporting requirements under HIPAA, GLBA, CMMC, and similar frameworks." }],
    },
    {
      h: "5. Data Security",
      paras: [{ text: "We implement industry-standard security measures including TLS encryption in transit, AES-256 encryption at rest, role-based access controls, and regular security audits. However, no method of transmission over the internet is 100% secure. We cannot guarantee absolute security but are committed to protecting your data using commercially reasonable means." }],
    },
    {
      h: "6. HIPAA Compliance",
      paras: [{ text: "If your organization is a HIPAA-covered entity or business associate, PhishSim AI can execute a Business Associate Agreement (BAA) upon request. Employee simulation data does not constitute Protected Health Information (PHI) under HIPAA. Contact us at privacy@phishsimai.com to request a BAA." }],
    },
    {
      h: "7. MSP and Reseller Partners",
      paras: [{ text: "Managed Service Providers (MSPs) using the PhishSim AI white-label portal are considered data processors acting on behalf of their customer organizations. MSPs are responsible for ensuring their customers are informed about data collection practices and for maintaining appropriate data processing agreements with their customers." }],
    },
    {
      h: "8. Your Rights",
      paras: [{ text: "Depending on your jurisdiction, you may have the right to access, correct, delete, or port your personal data. To exercise these rights, contact us at privacy@phishsimai.com. We will respond to all requests within 30 days." }],
    },
    { h: "9. Contact Us", contact: true },
  ],
};

const TR: Copy = {
  back: "Ana Sayfaya Dön",
  title: "Gizlilik Politikası",
  updated: "Son güncelleme:",
  dateLocale: "tr-TR",
  contactIntro: "Bu Gizlilik Politikası hakkında sorularınız varsa lütfen bize ulaşın:",
  emailLabel: "E-posta:",
  phoneLabel: "Telefon:",
  websiteLabel: "Web sitesi:",
  sections: [
    {
      h: "1. Giriş",
      paras: [{ text: 'PhishSim AI ("biz", "bizim" veya "bize"), gizliliğinizi korumaya kararlıdır. Bu Gizlilik Politikası, www.phishsimai.com adresindeki phishing (oltalama) simülasyonu ve güvenlik farkındalığı platformumuzu ("Hizmet") kullandığınızda bilgilerinizi nasıl topladığımızı, kullandığımızı, açıkladığımızı ve koruduğumuzu açıklar. Lütfen bu politikayı dikkatlice okuyun. Koşullarını kabul etmiyorsanız lütfen Hizmet’i kullanmayı bırakın.' }],
    },
    {
      h: "2. Topladığımız Bilgiler",
      paras: [
        { lead: "Hesap Bilgileri:", text: "Kayıt olduğunuzda adınızı, e-posta adresinizi, kurum adınızı ve kimlik doğrulama bilgilerinizi toplarız." },
        { lead: "Çalışan / Hedef Verileri:", text: "Platformumuzu kullanan kurumlar, phishing simülasyonları çalıştırmak amacıyla çalışan adlarını, e-posta adreslerini ve departman atamalarını yükleyebilir. Bu veriler yalnızca abone olan kurum adına işlenir ve başka hiçbir amaçla kullanılmaz." },
        { lead: "Kampanya Verileri:", text: "Phishing simülasyonu kampanyaları hakkında; gönderim zamanları, e-posta açılma olayları, bağlantı tıklama olayları ve kimlik bilgisi girme olayları dâhil olmak üzere veri toplarız. Bu veriler yalnızca kurumunuz için güvenlik farkındalığı raporları oluşturmak amacıyla kullanılır." },
        { lead: "Kullanım Verileri:", text: "Platformu iyileştirmek amacıyla, Hizmet ile nasıl etkileşim kurduğunuza ilişkin IP adresleri, tarayıcı türü, ziyaret edilen sayfalar ve sayfalarda geçirilen süre gibi belirli bilgileri otomatik olarak toplarız." },
      ],
    },
    {
      h: "3. Bilgilerinizi Nasıl Kullanırız",
      paras: [{ text: "Topladığımız bilgileri şu amaçlarla kullanırız: (a) Hizmet’i sağlamak, işletmek ve sürdürmek; (b) kurumunuz için phishing simülasyonu raporları ve uyumluluk belgeleri oluşturmak; (c) hesap onayları ve güvenlik uyarıları gibi idari bildirimler göndermek; (d) yasal yükümlülüklere uymak; ve (e) Hizmet’i iyileştirmek ve kişiselleştirmek. Kişisel bilgilerinizi üçüncü taraflara satmaz, takas etmez veya kiralamayız." }],
    },
    {
      h: "4. Veri Saklama",
      paras: [{ text: "Hesap ve kampanya verilerinizi, aboneliğiniz etkin olduğu sürece saklarız. Hesabınızın kapatılması üzerine, daha uzun bir saklama süresi yasa gereği zorunlu olmadıkça verilerinizi 90 gün içinde sileriz. Çalışan simülasyon verileri (açılmalar, tıklamalar, gönderimler), HIPAA, GLBA, CMMC ve benzeri çerçeveler kapsamındaki uyumluluk raporlama gereksinimlerini desteklemek için en fazla 3 yıl boyunca saklanır." }],
    },
    {
      h: "5. Veri Güvenliği",
      paras: [{ text: "Aktarım sırasında TLS şifrelemesi, beklemede AES-256 şifrelemesi, rol tabanlı erişim denetimleri ve düzenli güvenlik denetimleri dâhil olmak üzere sektör standardı güvenlik önlemleri uygularız. Ancak internet üzerinden hiçbir aktarım yöntemi %100 güvenli değildir. Mutlak güvenliği garanti edemeyiz, ancak verilerinizi ticari açıdan makul yöntemlerle korumaya kararlıyız." }],
    },
    {
      h: "6. HIPAA Uyumluluğu",
      paras: [{ text: "Kurumunuz HIPAA kapsamındaki bir kuruluş (covered entity) veya iş ortağı (business associate) ise, PhishSim AI talep üzerine bir İş Ortağı Sözleşmesi (BAA) imzalayabilir. Çalışan simülasyon verileri, HIPAA kapsamında Korunan Sağlık Bilgisi (PHI) niteliği taşımaz. Bir BAA talep etmek için privacy@phishsimai.com adresinden bize ulaşın." }],
    },
    {
      h: "7. MSP ve Bayi İş Ortakları",
      paras: [{ text: "PhishSim AI markasız (white-label) portalını kullanan Yönetilen Hizmet Sağlayıcılar (MSP’ler), müşteri kurumları adına hareket eden veri işleyenler olarak kabul edilir. MSP’ler, müşterilerinin veri toplama uygulamaları hakkında bilgilendirilmesini sağlamaktan ve müşterileriyle uygun veri işleme sözleşmelerini sürdürmekten sorumludur." }],
    },
    {
      h: "8. Haklarınız",
      paras: [{ text: "Bulunduğunuz yargı bölgesine bağlı olarak; kişisel verilerinize erişme, bunları düzeltme, silme veya taşıma hakkına sahip olabilirsiniz. Bu hakları kullanmak için privacy@phishsimai.com adresinden bize ulaşın. Tüm talepleri 30 gün içinde yanıtlarız." }],
    },
    { h: "9. Bize Ulaşın", contact: true },
  ],
};

export default function PrivacyPolicy() {
  const [location] = useLocation();
  const { locale } = useLocale();
  const tr = isTrPath(location) || locale === "tr";
  const c = tr ? TR : EN;
  const home = tr ? "/tr" : "/";
  const dateStr = new Date().toLocaleDateString(c.dateLocale, { year: "numeric", month: "long", day: "numeric" });
  const meta = seoForPath(tr ? "/tr/privacy" : "/privacy");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo title={meta.title} description={meta.description} path={meta.path} lang={meta.lang} alternates={meta.alternates} />
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-glow/20 border border-glow/30 flex items-center justify-center">
              <Shield className="w-4 h-4 text-glow" />
            </div>
            <span className="font-bold text-lg tracking-tight">PhishSim AI</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => window.location.href = home}>
            <ArrowLeft className="w-4 h-4 mr-2" /> {c.back}
          </Button>
        </div>
      </header>
      <main className="container max-w-3xl py-16">
        <h1 className="text-4xl font-black mb-2">{c.title}</h1>
        <p className="text-muted-foreground mb-10">{c.updated} {dateStr}</p>

        <div className="prose prose-invert max-w-none space-y-8 text-sm text-muted-foreground leading-relaxed">
          {c.sections.map((s) => (
            <section key={s.h}>
              <h2 className="text-xl font-bold text-foreground mb-3">{s.h}</h2>
              {s.contact ? (
                <p>{c.contactIntro}<br />
                <strong className="text-foreground">PhishSim AI</strong><br />
                {c.emailLabel} {EMAIL}<br />
                {c.phoneLabel} {PHONE}<br />
                {c.websiteLabel} {WEBSITE}</p>
              ) : (
                s.paras!.map((p, i) => (
                  <p key={i} className={i < s.paras!.length - 1 ? "mb-3" : undefined}>
                    {p.lead ? <><strong className="text-foreground">{p.lead}</strong> {p.text}</> : p.text}
                  </p>
                ))
              )}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
