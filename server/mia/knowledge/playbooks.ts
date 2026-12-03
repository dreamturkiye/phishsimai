/**
 * PS-MIA-KB — step-by-step how-to playbooks, two tracks (retail admin / MSP-MSSP partner), EN + TR.
 * TR steps name Turkish menu items exactly as the catalog renders them; EN steps use the English ones.
 * Every click named here exists in the UI (see sections.ts for the source of each fact).
 */
import type { Playbook } from './types'

export const PLAYBOOKS: Playbook[] = [
  // ─── Retail admin track ────────────────────────────────────────────────────
  {
    id: 'r-first-10-minutes',
    track: 'retail',
    title: { en: 'Your first 10 minutes', tr: 'İlk 10 dakikanız' },
    routes: ['/dashboard', '/setup', '/settings', '/targets', '/campaigns'],
    keywords: {
      en: ['first 10 minutes', 'getting started', 'where to start', 'setup', 'onboarding', 'new admin', 'quick start', 'begin'],
      tr: ['ilk 10 dakika', 'nereden başlamalıyım', 'başlangıç', 'kurulum', 'yeni yönetici', 'hızlı başlangıç', 'ilk adımlar', 'nasıl başlarım', 'başlayalım'],
    },
    steps: {
      en: [
        'Create your organization (Create Organization) if you have not yet.',
        'Settings → Domains → Verified Domains: add your company domain, publish the DNS TXT record, click "Check verification".',
        'Same tab → Inbox delivery (allowlisting): follow the Microsoft 365 Advanced Delivery steps and click "I\'ve configured this" (or "Skip for now").',
        'Targets → "Add Employee" or "Import CSV": add your employees on the verified domain (the CSV template is downloadable in the import dialog; Turkish or English headers, comma or semicolon).',
        'Either AI → AI Autopilot → confirm domain → pick a posture → "Turn on Autopilot", or Campaigns → "New Campaign" → Basics → Template → Targets → "Create Campaign" → open it → "Launch".',
        'Results: open the campaign (Individual Results) and Analytics; evidence under Compliance.',
      ],
      tr: [
        'Henüz yapmadıysanız kuruluşunuzu oluşturun ("Kuruluş Oluştur").',
        'Ayarlar → Alan Adları → Verified Domains: şirket alan adınızı ekleyin, DNS TXT kaydını yayımlayın, "Check verification" düğmesine tıklayın.',
        'Aynı sekmede Inbox delivery (allowlisting): Microsoft 365 Advanced Delivery adımlarını uygulayın ve "I\'ve configured this" (ya da "Skip for now") deyin.',
        'Hedefler → "Çalışan Ekle" ya da "CSV İçe Aktar": doğrulanmış alan adındaki çalışanlarınızı ekleyin (CSV şablonu içe aktarma penceresinden indirilebilir; Türkçe veya İngilizce başlıklar, virgül veya noktalı virgül).',
        'Ya Yapay Zekâ → Yapay Zekâ Otopilot → alan adını onaylayın → tempo seçin → "Otopilot\'u aç"; ya da Kampanyalar → "Yeni Kampanya" → Temel → Şablon → Hedefler → "Kampanya Oluştur" → kampanyayı açın → "Başlat".',
        'Sonuçlar: kampanyayı açın (Bireysel Sonuçlar) ve Analitik; kanıt için Uyumluluk.',
      ],
    },
  },
  {
    id: 'r-autopilot-on',
    track: 'retail',
    title: { en: 'Turn on AI Autopilot', tr: 'Yapay Zekâ Otopilot\'u açma' },
    routes: ['/ai', '/ai/autopilot', '/dashboard'],
    keywords: {
      en: ['turn on autopilot', 'enable autopilot', 'set up autopilot', 'autopilot setup', 'automate'],
      tr: ['otopilotu aç', 'otopilot kur', 'otopilot kurulumu', 'otomatikleştir', 'otopilot nasıl açılır', 'otopilotu etkinleştir'],
    },
    steps: {
      en: [
        'Make sure at least one domain is verified (Settings → Domains); Autopilot cannot start without it.',
        'AI → AI Autopilot → "Set up Autopilot".',
        'Step 1 — consent: confirm the enrolled domain(s) → "Continue".',
        'Step 2 — posture: Gentle / Standard (recommended) / Intensive → "Turn on Autopilot".',
        'Watch "What the AI did and why"; adjust options (vishing approval, micro-training triggers, auto-convert reports, builder may launch) under "Posture and options".',
        'To stop everything at once: "Pause Autopilot (emergency stop)".',
      ],
      tr: [
        'En az bir alan adının doğrulandığından emin olun (Ayarlar → Alan Adları); Otopilot bu olmadan açılamaz.',
        'Yapay Zekâ → Yapay Zekâ Otopilot → "Otopilot\'u kurun".',
        '1. adım — onay: kayıtlı alan ad(lar)ını onaylayın → "Devam".',
        '2. adım — tempo: Yumuşak / Standart (önerilen) / Yoğun → "Otopilot\'u aç".',
        '"Yapay zekâ ne yaptı ve neden" bölümünü izleyin; seçenekleri (sesli oltalama onayı, mikro eğitim tetikleyicileri, bildirilen e-postaları otomatik dönüştürme, Oluşturucu hemen başlatabilir) "Tempo ve seçenekler" altından ayarlayın.',
        'Her şeyi tek seferde durdurmak için: "Otopilot\'u duraklat (acil durdurma)".',
      ],
    },
  },
  {
    id: 'r-first-campaign',
    track: 'retail',
    title: { en: 'Launch your first campaign (manual wizard)', tr: 'İlk kampanyanızı başlatma (klasik sihirbaz)' },
    routes: ['/campaigns', '/campaigns/:id'],
    keywords: {
      en: ['first campaign', 'launch campaign', 'create campaign', 'send simulation', 'new campaign', 'run a test'],
      tr: ['ilk kampanya', 'kampanya başlat', 'kampanya oluştur', 'simülasyon gönder', 'yeni kampanya', 'test gönder', 'kampanyamı başlat', 'oltalama testi yap'],
    },
    steps: {
      en: [
        'Prerequisites: a verified domain, allowlisting confirmed or skipped (Settings → Domains), employees under Targets.',
        'Campaigns → "New Campaign".',
        'Basics: Campaign Name, Language, Sender Name, Sender E-mail; optionally enable "Simulate Credential Capture" and pick a Login Page Template → "Next".',
        'Template: search and select one (500 Turkish lookalike templates are built in) → "Next".',
        'Targets: tick employees or "Select all" → "Create Campaign".',
        'Open the new draft and click "Launch"; confirm the dialog. The campaign turns Active and results start arriving.',
      ],
      tr: [
        'Ön koşullar: doğrulanmış alan adı, onaylanmış ya da atlanmış izin listesi adımı (Ayarlar → Alan Adları), Hedefler altında çalışanlar.',
        'Kampanyalar → "Yeni Kampanya".',
        'Temel: Kampanya Adı, Dil, Gönderen Adı, Gönderen E-posta; isterseniz "Kimlik Bilgisi Yakalamayı Simüle Et" ve Giriş Sayfası Şablonu → "İleri".',
        'Şablon: arayıp seçin (500 Türkçe taklit-marka şablonu yerleşiktir) → "İleri".',
        'Hedefler: çalışanları işaretleyin ya da "Tümünü seç" → "Kampanya Oluştur".',
        'Oluşan taslağı açın ve "Başlat" düğmesine tıklayın; onay penceresini onaylayın. Kampanya Aktif olur ve sonuçlar gelmeye başlar.',
      ],
    },
  },
  {
    id: 'r-read-results',
    track: 'retail',
    title: { en: 'Read the results', tr: 'Sonuçları okuma' },
    routes: ['/campaigns/:id', '/analytics', '/ai/risk'],
    keywords: {
      en: ['read results', 'understand results', 'who clicked', 'interpret', 'click rate meaning', 'see results', 'report results'],
      tr: ['sonuçları oku', 'sonuçları anla', 'kim tıkladı', 'yorumla', 'tıklama oranı ne demek', 'sonuçları gör', 'sonuç raporu', 'kampanya sonuçları'],
    },
    steps: {
      en: [
        'Campaigns → open the campaign: Emails Sent, Opened, Clicked Link, Submitted Credentials; the Engagement Funnel; Delivery (delivered / bounced).',
        'Scroll to "Individual Results" to see per employee: Opened / Clicked / Submitted / Reported. Reporting is the behaviour you want more of.',
        'Analytics: trend over time, funnel bottlenecks, click rate by department, Department Risk Summary, Overall Security Posture.',
        'AI → Human Risk: 0–100 per employee with the factors, the top-risk 20%, and "Export insurance-ready evidence".',
      ],
      tr: [
        'Kampanyalar → kampanyayı açın: Gönderilen E-posta, Açıldı, Bağlantıya Tıkladı, Kimlik Bilgisi Girdi; Etkileşim Hunisi; Teslimat (teslim / geri döndü).',
        '"Bireysel Sonuçlar" bölümünde çalışan başına Açıldı / Tıklandı / Girildi / Bildirildi görünür. Bildirme, daha fazlasını istediğiniz davranıştır.',
        'Analitik: zaman içinde trend, huni darboğazları, departmana göre tıklama oranı, Departman Risk Özeti, Genel Güvenlik Duruşu.',
        'Yapay Zekâ → İnsan Riski: çalışan başına 0–100 puan ve etkenler, en riskli %20 ve "Sigortaya hazır kanıt dışa aktar".',
      ],
    },
  },
  {
    id: 'r-training',
    track: 'retail',
    title: { en: 'Training: automatic enrollment and follow-up', tr: 'Eğitim: otomatik kayıt ve takip' },
    routes: ['/training', '/ai/micro-training', '/settings'],
    keywords: {
      en: ['assign training', 'training after click', 'who completed training', 'follow up training', 'enroll employees', 'track training'],
      tr: ['eğitim ata', 'tıklayana eğitim', 'eğitimi kim tamamladı', 'eğitim takibi', 'çalışanları eğit', 'eğitim nasıl verilir', 'eğitim süreci'],
    },
    steps: {
      en: [
        'Keep Settings → Features → "Security Awareness Training" on (default).',
        'Nothing to assign manually: an employee who clicks or submits is enrolled automatically and lands on the lesson page immediately.',
        'Training: review the 20 built-in modules (Key Takeaways, Quick Check, "Mark as Complete") and progress.',
        'With Autopilot on, AI → Micro-Training shows the personalized 60–90 s modules generated after each click/submit, their status and the auto-trigger settings.',
        'Completion shows per employee as "Reported"/training events in Human Risk factors (training gap).',
      ],
      tr: [
        'Ayarlar → Özellikler → "Güvenlik Farkındalığı Eğitimi" açık kalsın (varsayılan).',
        'Elle atama gerekmez: tıklayan ya da bilgi giren çalışan otomatik kaydedilir ve hemen ders sayfasına düşer.',
        'Eğitim: 20 yerleşik modülü (Önemli Çıkarımlar, Hızlı Kontrol, "Tamamlandı Olarak İşaretle") ve ilerlemeyi inceleyin.',
        'Otopilot açıkken Yapay Zekâ → Mikro Eğitim, her tıklama/giriş sonrası üretilen 60–90 saniyelik kişiye özel modülleri, durumlarını ve otomatik tetikleme ayarlarını gösterir.',
        'Tamamlama, İnsan Riski etkenlerinde (eğitim açığı) çalışan bazında izlenir.',
      ],
    },
  },
  {
    id: 'r-evidence',
    track: 'retail',
    title: { en: 'Evidence for KVKK / ISO 27001 / cyber insurance', tr: 'KVKK / ISO 27001 / siber sigorta için kanıt' },
    routes: ['/compliance', '/ai/risk'],
    keywords: {
      en: ['evidence', 'kvkk evidence', 'audit evidence', 'insurance evidence', 'compliance report', 'prove', 'documentation for auditor', 'download report'],
      tr: ['kanıt', 'kvkk kanıtı', 'denetim kanıtı', 'sigorta kanıtı', 'uyumluluk raporu', 'ispat', 'denetçiye belge', 'rapor indir', 'kurula belge', 'denetime hazırlık'],
    },
    steps: {
      en: [
        'Compliance → choose the framework (Turkish interface: KVKK, ISO/IEC 27001:2022, BİGR).',
        'Tick the Compliance Procedures you have completed; check the Reporting Requirements.',
        '"Download Compliance Report" and "Download Compliance Evidence Pack" — print to PDF.',
        'AI → Human Risk → "Export insurance-ready evidence" for per-employee behaviour data.',
        'Present them as evidence that supports compliance — never as a certificate; PhishSim does not certify.',
      ],
      tr: [
        'Uyumluluk → çerçeveyi seçin (Türkçe arayüzde KVKK, ISO/IEC 27001:2022, BİGR).',
        'Tamamladığınız Uyumluluk Prosedürlerini işaretleyin; Raporlama Gereksinimlerini kontrol edin.',
        '"Uyumluluk Raporunu İndir" ve "Uyum Kanıt Paketini İndir" — PDF\'e yazdırın.',
        'Çalışan bazlı davranış verisi için Yapay Zekâ → İnsan Riski → "Sigortaya hazır kanıt dışa aktar".',
        'Bunları uyumu destekleyen kanıt olarak sunun — asla sertifika olarak değil; PhishSim belgelendirme yapmaz.',
      ],
    },
  },
  {
    id: 'r-invite-colleague',
    track: 'retail',
    title: { en: 'Invite a colleague', tr: 'Meslektaş davet etme' },
    routes: ['/settings', '/invite/:token'],
    keywords: {
      en: ['invite colleague', 'add user', 'add admin', 'invite member', 'team member', 'give access', 'second admin'],
      tr: ['meslektaş davet', 'kullanıcı ekle', 'yönetici ekle', 'üye davet', 'ekip üyesi', 'erişim ver', 'ikinci yönetici', 'arkadaşımı ekle', 'it ekibini ekle'],
    },
    steps: {
      en: [
        'Settings → Members → "Invite Member".',
        'Enter the e-mail address and pick the role: Member (view campaigns and results) or Admin (full access).',
        '"Create Invite Link" → "Copy Link" and send it (valid 7 days). It also appears under Pending Invites.',
        'The colleague signs in (or starts a trial account with that e-mail) and clicks "Accept invite" on the invite page.',
      ],
      tr: [
        'Ayarlar → Üyeler → "Üye Davet Et".',
        'E-posta adresini girin ve rolü seçin: Üye (kampanyaları ve sonuçları görüntüler) ya da Yönetici (tam erişim).',
        '"Davet Bağlantısı Oluştur" → "Bağlantıyı Kopyala" ve gönderin (7 gün geçerli). Bekleyen Davetler altında da görünür.',
        'Meslektaşınız giriş yapar (ya da o e-postayla deneme hesabı açar) ve davet sayfasında "Daveti kabul et" düğmesine tıklar.',
      ],
    },
  },
  {
    id: 'r-change-language',
    track: 'retail',
    title: { en: 'Change the interface language', tr: 'Arayüz dilini değiştirme' },
    routes: ['/dashboard'],
    keywords: {
      en: ['change language', 'switch to turkish', 'switch to english', 'language toggle'],
      tr: ['dili değiştir', 'türkçeye geç', 'ingilizceye geç', 'dil anahtarı', 'dil nasıl değişir', 'ingilizce yap'],
    },
    steps: {
      en: [
        'Click EN or TR in the top-right corner of any app page.',
        'The choice is saved to your account and applies on every device; Mia switches language and voice with it.',
        'Simulation e-mail language is chosen per campaign (Language field).',
      ],
      tr: [
        'Herhangi bir uygulama sayfasının sağ üst köşesinde EN ya da TR düğmesine tıklayın.',
        'Seçim hesabınıza kaydedilir ve her cihazda geçerli olur; Mia da dilini ve sesini buna göre değiştirir.',
        'Simülasyon e-postasının dili kampanya başına seçilir (Dil alanı).',
      ],
    },
  },
  {
    id: 'r-one-sentence-campaign',
    track: 'retail',
    title: { en: 'Build a campaign from one sentence', tr: 'Tek cümleyle kampanya oluşturma' },
    routes: ['/ai/campaign-builder'],
    keywords: {
      en: ['one sentence campaign', 'ai campaign', 'generate campaign', 'describe campaign', 'quick campaign'],
      tr: ['tek cümleyle kampanya', 'yapay zekâ kampanya', 'kampanya üret', 'kampanyayı tarif et', 'hızlı kampanya', 'cümle yaz'],
    },
    steps: {
      en: [
        'AI → Campaign Builder.',
        'Write one sentence (who, pretext, tone, difficulty); optionally tick SMS version / vishing script → "Generate".',
        'Review E-mail, Landing page and the lookalike brand badge.',
        'Choose recipients (Top-risk employees or All enrolled), optional schedule → "Launch now", "Schedule campaign", "Create as draft" or "Save as template".',
      ],
      tr: [
        'Yapay Zekâ → Kampanya Oluşturucu.',
        'Tek cümle yazın (kime, bahane, ton, zorluk); isterseniz SMS sürümü / sesli oltalama senaryosu işaretleyin → "Oluştur".',
        'E-posta, Açılış sayfası ve taklit-marka rozetini inceleyin.',
        'Alıcıları seçin (En yüksek riskli çalışanlar ya da Tüm kayıtlı çalışanlar), isteğe bağlı zamanlama → "Şimdi başlat", "Kampanyayı zamanla", "Taslak olarak oluştur" ya da "Şablon olarak kaydet".',
      ],
    },
  },
  {
    id: 'r-ai-template',
    track: 'retail',
    title: { en: 'Generate a template with AI', tr: 'Yapay zekâ ile şablon üretme' },
    routes: ['/templates'],
    keywords: {
      en: ['generate template', 'ai template', 'custom template', 'own template', 'write template'],
      tr: ['şablon üret', 'yapay zekâ şablon', 'özel şablon', 'kendi şablonum', 'şablon yaz', 'yeni şablon'],
    },
    steps: {
      en: [
        'Templates → "Generate with AI".',
        'Pick Industry, Attack Type, Language, Difficulty; add optional context (e.g. "pretend to be IT asking for a password reset").',
        '"Generate Template" → review subject and HTML with the live preview → "Save Template".',
        'Or "New Template" → "Create Manually" to paste your own HTML.',
      ],
      tr: [
        'Şablonlar → "Yapay Zekâ ile Üret".',
        'Sektör, Saldırı Türü, Dil, Zorluk seçin; isteğe bağlı Ek Bağlam yazın (örn. "BT departmanıymış gibi davranıp parola sıfırlama isteyin").',
        '"Şablon Üret" → konu ve HTML gövdeyi canlı önizlemeyle inceleyin → "Şablonu Kaydet".',
        'Ya da "Yeni Şablon" → "Elle Oluştur" ile kendi HTML\'inizi yapıştırın.',
      ],
    },
  },
  {
    id: 'r-mia-voice',
    track: 'retail',
    title: { en: 'Mia voice on/off and push-to-talk', tr: 'Mia sesini açma/kapama ve bas-konuş' },
    routes: [],
    keywords: {
      en: ['mute mia', 'turn off voice', 'stop talking', 'voice off', 'talk to mia', 'microphone'],
      tr: ['mia sesini kapat', 'sesi kapat', 'konuşmayı durdur', 'sessize al', 'mia ile konuş', 'mikrofon', 'sesli sor', 'ses nasıl kapanır'],
    },
    steps: {
      en: [
        'Open the Mia panel (click the round Mia button, bottom-right).',
        'Tap the speaker control to mute or unmute; the setting is remembered in this browser. Each reply also has play / stop.',
        'To ask by voice: press and hold the round Mia button while speaking, release to send.',
      ],
      tr: [
        'Mia panelini açın (sağ alttaki yuvarlak Mia düğmesine tıklayın).',
        'Hoparlör kontrolüne dokunarak sesi kapatın ya da açın; ayar bu tarayıcıda hatırlanır. Her yanıtın yanında seslendir / durdur da vardır.',
        'Sesli sormak için: yuvarlak Mia düğmesini konuşurken basılı tutun, bırakınca gönderilir.',
      ],
    },
  },
  {
    id: 'r-after-trial',
    track: 'retail',
    title: { en: 'When the trial ends: subscribing', tr: 'Deneme bitince: abonelik' },
    routes: ['/settings', '/pricing'],
    keywords: {
      en: ['trial ends', 'subscribe', 'upgrade', 'buy', 'purchase', 'billing', 'choose plan', 'keep using'],
      tr: ['deneme bitince', 'abone ol', 'yükselt', 'satın al', 'faturalandırma', 'plan seç', 'kullanmaya devam', 'ödeme yap'],
    },
    steps: {
      en: [
        'The trial banner shows the days left; at the end the organization drops to free limits (1 campaign, 10 targets, no exports) until a subscription is active.',
        'Tiers are by user count (50 / 100 / 250, custom above); monthly or annual (annual = 10 months). See the pricing section on the website.',
        'Settings → Billing → "Subscription Plans": Monthly / Annual, then the plan action; "Manage current subscription" afterwards. No credit card during the trial; cancel anytime.',
        'For a custom offer or questions: sales@phishsimai.com.',
      ],
      tr: [
        'Deneme şeridi kalan günü gösterir; sürenin sonunda abonelik etkin olana kadar kuruluş ücretsiz sınırlara iner (1 kampanya, 10 hedef, dışa aktarma yok).',
        'Kademeler kullanıcı sayısına göredir (50 / 100 / 250, üstü özel teklif); aylık ya da yıllık (yıllık = 10 ay). Web sitesindeki fiyatlandırma bölümüne bakın.',
        'Ayarlar → Faturalandırma → "Abonelik Planları": Aylık / Yıllık, ardından plan işlemi; sonrasında "Mevcut aboneliği yönet". Deneme süresince kredi kartı yok; istediğiniz zaman iptal.',
        'Özel teklif ya da sorular için: sales@phishsimai.com.',
      ],
    },
  },
  {
    id: 'r-connect-microsoft365',
    track: 'retail',
    title: { en: 'Connect Microsoft 365 / Entra ID to auto-populate employees', tr: 'Çalışanları otomatik eklemek için Microsoft 365 / Entra ID bağlama' },
    routes: ['/targets', '/settings'],
    keywords: {
      en: ['microsoft 365', 'm365', 'entra', 'azure ad', 'directory sync', 'connect tenant', 'auto import employees', 'office 365', 'sync employees'],
      tr: ['microsoft 365', 'm365', 'entra', 'azure ad', 'dizin eşitleme', 'kiracı bağla', 'çalışanları otomatik ekle', 'office 365', 'çalışan eşitle'],
    },
    steps: {
      en: [
        'Settings → Domains: add and verify the company domain your employees\' e-mail uses (publish the DNS TXT record, "Check verification"). Only verified domains are imported.',
        'Targets → Employees: on the "Microsoft 365 / Entra ID directory" card click "Connect Microsoft 365" (admins only). If the card says "not configured yet", the integration is not set up on this deployment yet — use Import CSV meanwhile.',
        'You are redirected to Microsoft to sign in and grant read-only directory access (admin consent). Approve, and you return to Targets; the first import runs automatically.',
        'The roster then stays current on its own (a daily resync) and you can press "Sync now" any time. Employees on unverified domains are shown as skipped; leavers are deactivated, not deleted. "Disconnect" stops auto-updates but keeps the people already imported.',
      ],
      tr: [
        'Ayarlar → Alan Adları: çalışanlarınızın e-postasının kullandığı şirket alan adını ekleyin ve doğrulayın (DNS TXT kaydını yayımlayın, "Check verification"). Yalnızca doğrulanmış alan adları içe aktarılır.',
        'Hedefler → Çalışanlar: "Microsoft 365 / Entra ID dizini" kartında "Microsoft 365\'i bağla" düğmesine tıklayın (yalnızca yöneticiler). Kart "henüz yapılandırılmadı" diyorsa entegrasyon bu kurulumda henüz ayarlı değildir — bu arada CSV İçe Aktar\'ı kullanın.',
        'Oturum açıp salt-okunur dizin erişimini (yönetici onamı) vermek için Microsoft\'a yönlendirilirsiniz. Onaylayın; Hedefler\'e dönersiniz ve ilk içe aktarma otomatik çalışır.',
        'Liste bundan sonra kendiliğinden güncel kalır (günlük yeniden eşitleme) ve istediğiniz an "Şimdi eşitle" diyebilirsiniz. Doğrulanmamış alan adındaki çalışanlar atlanmış görünür; ayrılanlar silinmez, devre dışı bırakılır. "Bağlantıyı kes" otomatik güncellemeyi durdurur ama önceden içe aktarılan kişileri korur.',
      ],
    },
  },
  {
    id: 'r-connect-google-workspace',
    track: 'retail',
    title: { en: 'Connect Google Workspace to auto-populate employees', tr: 'Çalışanları otomatik eklemek için Google Workspace bağlama' },
    routes: ['/targets', '/settings'],
    keywords: {
      en: ['google workspace', 'google', 'gsuite', 'g suite', 'directory sync', 'connect workspace', 'auto import employees', 'sync employees', 'admin sdk'],
      tr: ['google workspace', 'google', 'gsuite', 'dizin eşitleme', 'workspace bağla', 'çalışanları otomatik ekle', 'çalışan eşitle', 'admin sdk'],
    },
    steps: {
      en: [
        'Settings → Domains: add and verify the company domain your employees\' e-mail uses (publish the DNS TXT record, "Check verification"). Only verified domains are imported.',
        'Targets → Employees: on the "Google Workspace directory" card click "Connect Google Workspace" (admins only). If the card says "not configured yet", the integration is not set up on this deployment yet — use Import CSV meanwhile.',
        'Sign in with a Google Workspace ADMIN account and grant read-only directory access. A non-admin account cannot read the directory and the card will say so. Approve, and you return to Targets; the first import runs automatically.',
        'The roster then stays current on its own (a daily resync) and you can press "Sync now" any time. Employees on unverified domains are shown as skipped; leavers (suspended/removed) are deactivated, not deleted. "Disconnect" stops auto-updates but keeps the people already imported.',
      ],
      tr: [
        'Ayarlar → Alan Adları: çalışanlarınızın e-postasının kullandığı şirket alan adını ekleyin ve doğrulayın (DNS TXT kaydını yayımlayın, "Check verification"). Yalnızca doğrulanmış alan adları içe aktarılır.',
        'Hedefler → Çalışanlar: "Google Workspace dizini" kartında "Google Workspace\'i bağla" düğmesine tıklayın (yalnızca yöneticiler). Kart "henüz yapılandırılmadı" diyorsa entegrasyon bu kurulumda henüz ayarlı değildir — bu arada CSV İçe Aktar\'ı kullanın.',
        'Bir Google Workspace YÖNETİCİ hesabıyla oturum açın ve salt-okunur dizin erişimini verin. Yönetici olmayan bir hesap dizini okuyamaz ve kart bunu belirtir. Onaylayın; Hedefler\'e dönersiniz ve ilk içe aktarma otomatik çalışır.',
        'Liste bundan sonra kendiliğinden güncel kalır (günlük yeniden eşitleme) ve istediğiniz an "Şimdi eşitle" diyebilirsiniz. Doğrulanmamış alan adındaki çalışanlar atlanmış görünür; ayrılanlar (askıya alınan/silinen) silinmez, devre dışı bırakılır. "Bağlantıyı kes" otomatik güncellemeyi durdurur ama önceden içe aktarılan kişileri korur.',
      ],
    },
  },
  // ─── MSP / MSSP partner track ──────────────────────────────────────────────
  {
    id: 'm-register-partner',
    track: 'mssp',
    title: { en: 'Register as an MSP/MSSP partner', tr: 'MSP/MSSP iş ortağı olarak kaydolma' },
    routes: ['/msp'],
    keywords: {
      en: ['become partner', 'register msp', 'partner account', 'msp signup', 'how to become mssp'],
      tr: ['iş ortağı ol', 'msp kaydı', 'iş ortağı hesabı', 'msp kaydol', 'mssp nasıl olunur', 'partner ol', 'bayi ol'],
    },
    steps: {
      en: [
        'Sign in with your own account (start a trial if you have none) and create your own organization.',
        'Go to the MSP Portal (/msp) → "Become a PhishSim AI Partner" → Company Name, Contact E-mail, optional Phone / Website → "Register as MSP Partner".',
        'The "MSP Portal" item now appears at the bottom of the sidebar with the partner pricing and tabs.',
      ],
      tr: [
        'Kendi hesabınızla giriş yapın (yoksa deneme başlatın) ve kendi kuruluşunuzu oluşturun.',
        'MSP Portalı → "PhishSim AI İş Ortağı Olun" → Şirket Adı, İletişim E-postası, isteğe bağlı Telefon / Web Sitesi → "MSP İş Ortağı Olarak Kaydol".',
        'Artık sol menünün altında "MSP Portalı" görünür; iş ortağı fiyatlandırması ve sekmeler buradadır.',
      ],
    },
  },
  {
    id: 'm-onboard-client',
    track: 'mssp',
    title: { en: 'Onboard a client tenant', tr: 'Müşteri kiracısı hazırlama' },
    routes: ['/msp'],
    keywords: {
      en: ['onboard client', 'add client', 'new customer', 'provision customer', 'client tenant', 'create client org', 'customer organization'],
      tr: ['müşteri ekle', 'yeni müşteri', 'müşteri hazırla', 'müşteri kiracısı', 'müşteri kuruluşu oluştur', 'müşteri onboarding', 'müşteri aç', 'müşteri kaydı'],
    },
    steps: {
      en: [
        'MSP Portal → Customers → "Provision Customer".',
        'Organization Name, URL Slug (lowercase, no spaces), Admin E-mail, Plan (Starter / Professional / Enterprise), optional Notes → provision.',
        'The client organization is created and linked to your partner account; it shows under Customers with status Active.',
        'An invitation e-mail is sent automatically to the Admin E-mail: the client admin opens the link, signs in (or registers) and joins the workspace as an administrator (link valid 7 days). Your own partner account is not added automatically — ask the client admin to invite you from Settings → Members if you need to work inside.',
        'Then, inside the client workspace: verify the client\'s domain, set up allowlisting, add employees, launch or turn on Autopilot — same steps as a direct customer.',
      ],
      tr: [
        'MSP Portalı → Müşteriler → "Müşteri Hazırla".',
        'Kuruluş Adı, URL Kısa Adı (küçük harf, boşluksuz), Yönetici E-postası, Plan (Başlangıç / Profesyonel / Kurumsal), isteğe bağlı Notlar → hazırlayın.',
        'Müşteri kuruluşu oluşturulur ve iş ortağı hesabınıza bağlanır; Müşteriler altında Aktif durumunda görünür.',
        'Yönetici E-postasına davet e-postası otomatik olarak gönderilir: müşteri yöneticisi bağlantıyı açar, giriş yapar (ya da kaydolur) ve çalışma alanına yönetici olarak katılır (bağlantı 7 gün geçerlidir). Kendi iş ortağı hesabınız otomatik eklenmez — içeride çalışmanız gerekiyorsa müşteri yöneticisinden Ayarlar → Üyeler üzerinden davet isteyin.',
        'Ardından müşteri çalışma alanında: müşterinin alan adını doğrulayın, izin listesini kurun, çalışan ekleyin, başlatın ya da Otopilot\'u açın — doğrudan müşteriyle aynı adımlar.',
      ],
    },
  },
  {
    id: 'm-whitelabel',
    track: 'mssp',
    title: { en: 'Set up white-label branding', tr: 'Markaya özel (beyaz etiket) markalamayı kurma' },
    routes: ['/msp'],
    keywords: {
      en: ['set up white-label', 'brand the portal', 'my logo', 'my colors', 'custom domain setup'],
      tr: ['beyaz etiket kur', 'portalı markala', 'logom', 'renklerim', 'özel alan adı kur', 'kendi markamla sun', 'markaya özel kurulum'],
    },
    steps: {
      en: [
        'Partner-wide brand: MSP Portal → White-Label. Fill Brand Name, Logo URL, Primary Brand Color, Support E-mail, Custom Domain; check the White-Label Preview; "Save Branding". For the custom domain, contact us afterwards for the DNS setup (sales@phishsimai.com).',
        'Per client: MSP Portal → Customers → the client\'s "Branding" button → set that client\'s own Brand Name, Logo URL and colour → "Save Branding". That client\'s reports and certificates then carry its own brand, and the app shell shows it while you manage the client.',
        'Fallback order on any deliverable: the client\'s own brand → your partner brand → "PhishSim AI". The numbers never change — only the brand.',
      ],
      tr: [
        'Tüm iş ortağını kapsayan marka: MSP Portalı → Markaya Özel. Marka Adı, Logo URL\'si, Birincil Marka Rengi, Destek E-postası, Özel Alan Adı alanlarını doldurun; Markaya Özel Önizleme\'yi kontrol edin; "Markalamayı Kaydet". Özel alan adı için ardından DNS ayarlarını bizimle yapın (sales@phishsimai.com).',
        'Müşteri bazında: MSP Portalı → Müşteriler → müşterinin "Marka" düğmesi → o müşterinin kendi Marka Adını, Logo URL\'sini ve rengini ayarlayın → "Markalamayı Kaydet". O müşterinin raporları ve sertifikaları kendi markasını taşır; müşteriyi yönetirken uygulama arayüzü de o markayı gösterir.',
        'Her belgede yedekleme sırası: müşterinin kendi markası → iş ortağı markanız → "PhishSim AI". Sayılar asla değişmez — yalnızca marka.',
      ],
    },
  },
  {
    id: 'm-run-campaigns-per-client',
    track: 'mssp',
    title: { en: 'Run campaigns per client', tr: 'Müşteri bazında kampanya yürütme' },
    routes: ['/msp', '/campaigns'],
    keywords: {
      en: ['campaign for client', 'run campaign per client', 'client campaign', 'on behalf of client', 'manage client campaign'],
      tr: ['müşteri için kampanya', 'müşteri adına kampanya', 'müşteri kampanyası', 'müşteri bazında kampanya', 'müşterinin kampanyasını yönet'],
    },
    steps: {
      en: [
        'Be a member of the client organization (see "Onboard a client tenant"); use "Switch Organization" at the top of the sidebar to enter it.',
        'MSP Portal → Customers → "Manage" shows the "Managing customer" banner; "Return to MSP Portal" leaves it.',
        'Inside the client org: Campaigns → "New Campaign" (or AI → Campaign Builder / AI Autopilot). Push shared templates first from MSP Portal → Template Library → "Push to All".',
        'Every launch passes the same consent gates: verified client domain, allowlist step, enrolled employees only.',
      ],
      tr: [
        'Müşteri kuruluşuna üye olun (bkz. "Müşteri kiracısı hazırlama"); sol menünün üstündeki "Switch Organization" ile o kuruluşa geçin.',
        'MSP Portalı → Müşteriler → "Yönet", "Yönetilen müşteri" şeridini açar; "MSP Portalına dön" ile çıkılır.',
        'Müşteri kuruluşunun içinde: Kampanyalar → "Yeni Kampanya" (ya da Yapay Zekâ → Kampanya Oluşturucu / Yapay Zekâ Otopilot). Ortak şablonları önce MSP Portalı → Şablon Kütüphanesi → "Tümüne Gönder" ile dağıtın.',
        'Her başlatma aynı onay kapılarından geçer: doğrulanmış müşteri alan adı, izin listesi adımı, yalnızca kayıtlı çalışanlar.',
      ],
    },
  },
  {
    id: 'm-cross-client-reporting',
    track: 'mssp',
    title: { en: 'Cross-client reporting', tr: 'Müşteriler arası raporlama' },
    routes: ['/msp', '/analytics', '/compliance'],
    keywords: {
      en: ['cross-client reporting', 'report across clients', 'all clients', 'consolidated report', 'portfolio view', 'monthly report for clients'],
      tr: ['müşteriler arası raporlama', 'tüm müşteriler raporu', 'birleştirilmiş rapor', 'portföy görünümü', 'aylık müşteri raporu', 'toplu rapor'],
    },
    steps: {
      en: [
        'MSP Portal → Overview: the cross-client roll-up — totals (Campaigns, Avg Click Rate, At-Risk Clients, Outstanding Training) and a per-client table (status, campaigns, click rate, report rate, open training) with "Manage" to drill in. Live from real results.',
        'For the detailed numbers of one client: switch into the organization → Dashboard and Analytics; Campaigns → open a campaign for Individual Results.',
        'Download per-client documents (they carry the client\'s white-label brand): Compliance → "Download Compliance Report" / "Download Compliance Evidence Pack"; AI → Human Risk → "Export insurance-ready evidence".',
        'Use the Activity Log in the MSP Portal as your partner-side audit trail.',
      ],
      tr: [
        'MSP Portalı → Genel Bakış: müşteriler-arası özet — toplamlar (Kampanyalar, Ort. Tıklama Oranı, Riskli Müşteriler, Bekleyen Eğitim) ve müşteri başına tablo (durum, kampanyalar, tıklama oranı, bildirim oranı, açık eğitim), ayrıntı için "Yönet". Gerçek sonuçlardan canlı.',
        'Tek bir müşterinin ayrıntılı sayıları için: kuruluşa geçin → Panel ve Analitik; Bireysel Sonuçlar için Kampanyalar → kampanyayı açın.',
        'Müşteri bazında belge indirin (müşterinin beyaz etiket markasını taşır): Uyumluluk → "Uyumluluk Raporunu İndir" / "Uyum Kanıt Paketini İndir"; Yapay Zekâ → İnsan Riski → "Sigortaya hazır kanıt dışa aktar".',
        'İş ortağı tarafındaki izleme kaydı olarak MSP Portalı → Etkinlik Günlüğü\'nü kullanın.',
      ],
    },
  },
  {
    id: 'm-psa-connect',
    track: 'mssp',
    title: { en: 'Connect ConnectWise Manage or Halo PSA', tr: 'ConnectWise Manage ya da Halo PSA bağlama' },
    routes: ['/msp'],
    keywords: {
      en: ['connect connectwise', 'connect halo', 'psa setup', 'psa connection', 'tickets from reports', 'integrate psa'],
      tr: ['connectwise bağla', 'halo bağla', 'psa kurulumu', 'psa bağlantısı', 'bildirimden bilet', 'psa entegre et', 'ticket açılsın'],
    },
    steps: {
      en: [
        'MSP Portal → Integrations.',
        'ConnectWise Manage: API base URL, CW Company ID, Service Board ID (optional Priority ID, Ticket Type), Public Key, Private Key, Client ID → enable → save; or Halo PSA: Halo base URL (optional Ticket Type ID, Team ID), Client ID, Client Secret → enable → save.',
        'Test the connection; stored credentials show as "•••• stored".',
        'Company mapping: pick each PhishSim client org, load companies, map it to the ConnectWise company / Halo client. Tickets are created for a client only after this mapping exists.',
      ],
      tr: [
        'MSP Portalı → Entegrasyonlar.',
        'ConnectWise Manage: API base URL, CW Company ID, Service Board ID (isteğe bağlı Priority ID, Ticket Type), Public Key, Private Key, Client ID → etkinleştirin → kaydedin; ya da Halo PSA: Halo base URL (isteğe bağlı Ticket Type ID, Team ID), Client ID, Client Secret → etkinleştirin → kaydedin.',
        'Bağlantıyı test edin; kaydedilen kimlik bilgileri "•••• stored" olarak görünür.',
        'Company mapping: her PhishSim müşteri kuruluşunu seçin, şirketleri yükleyin ve ConnectWise şirketi / Halo müşterisiyle eşleyin. Bir müşteri için bilet yalnızca bu eşleme varsa oluşturulur.',
      ],
    },
  },
  {
    id: 'm-partner-pricing',
    track: 'mssp',
    title: { en: 'See partner pricing', tr: 'İş ortağı fiyatlandırmasını görme' },
    routes: ['/msp'],
    keywords: {
      en: ['see partner pricing', 'partner price list', 'mssp plans', 'where is partner pricing'],
      tr: ['iş ortağı fiyatlarını gör', 'iş ortağı fiyat listesi', 'mssp planları', 'partner fiyatı nerede', 'bayi fiyat listesi'],
    },
    steps: {
      en: [
        'Sign in and open the MSP Portal; the "Partner (MSSP) Pricing" table is shown there (not on the public site).',
        'Flat monthly pricing per partner, not per seat; 30-day free trial, no credit card, cancel anytime.',
        'More than 20 client organizations or a custom deal: "Contact sales" → sales@phishsimai.com.',
      ],
      tr: [
        'Giriş yapın ve MSP Portalı\'nı açın; "İş Ortağı (MSSP) Fiyatlandırması" tablosu orada görünür (herkese açık sitede değil).',
        'İş ortağı başına sabit aylık fiyat, kullanıcı başına değil; 30 gün ücretsiz deneme, kredi kartı yok, istediğiniz zaman iptal.',
        '20\'den fazla müşteri kuruluşu ya da özel anlaşma: "Satış ekibiyle iletişime geçin" → sales@phishsimai.com.',
      ],
    },
  },
  {
    id: 'm-hand-results',
    track: 'mssp',
    title: { en: 'Hand results to the client', tr: 'Sonuçları müşteriye teslim etme' },
    routes: ['/compliance', '/ai/risk', '/campaigns/:id'],
    keywords: {
      en: ['hand results', 'deliver results', 'client deliverable', 'send report to client', 'share results', 'client meeting'],
      tr: ['sonuçları teslim et', 'müşteriye rapor gönder', 'müşteri teslimatı', 'sonuçları paylaş', 'müşteri toplantısı', 'müşteriye sunum', 'müşteriye kanıt', 'müşteriye sun', 'uyum kanıtını sun', 'müşteriye belge'],
    },
    steps: {
      en: [
        'In the client organization: Compliance → "Download Compliance Evidence Pack" and "Download Compliance Report" (print to PDF).',
        'AI → Human Risk → "Export insurance-ready evidence" for per-employee behaviour.',
        'Campaigns → open the campaign → Individual Results for the who-clicked detail; Analytics for trends and department risk.',
        'Or invite the client admin as a Member of their organization so they see everything live (Settings → Members → Invite Member).',
        'Word it as evidence that supports compliance — PhishSim does not certify.',
      ],
      tr: [
        'Müşteri kuruluşunda: Uyumluluk → "Uyum Kanıt Paketini İndir" ve "Uyumluluk Raporunu İndir" (PDF\'e yazdırın).',
        'Çalışan bazlı davranış için Yapay Zekâ → İnsan Riski → "Sigortaya hazır kanıt dışa aktar".',
        'Kim tıkladı ayrıntısı için Kampanyalar → kampanyayı açın → Bireysel Sonuçlar; trend ve departman riski için Analitik.',
        'Ya da müşteri yöneticisini kendi kuruluşuna Üye olarak davet edin, her şeyi canlı görsün (Ayarlar → Üyeler → Üye Davet Et).',
        'Uyumu destekleyen kanıt olarak ifade edin — PhishSim belgelendirme yapmaz.',
      ],
    },
  },
  {
    id: 'm-push-template',
    track: 'mssp',
    title: { en: 'Push an MSP template to all clients', tr: 'MSP şablonunu tüm müşterilere gönderme' },
    routes: ['/msp'],
    keywords: {
      en: ['push template to clients', 'share template with clients', 'distribute template', 'template to all customers'],
      tr: ['şablonu müşterilere gönder', 'şablonu müşterilerle paylaş', 'şablon dağıt', 'tüm müşterilere şablon'],
    },
    steps: {
      en: [
        'MSP Portal → Template Library → "New MSP Template": name, subject, attack type, industry, tags, HTML body → "Save MSP Template".',
        'On the template card click "Push to All (n)". It is copied into every client organization and logged in the Activity Log.',
      ],
      tr: [
        'MSP Portalı → Şablon Kütüphanesi → "Yeni MSP Şablonu": ad, konu, saldırı türü, sektör, etiketler, HTML gövde → "MSP Şablonunu Kaydet".',
        'Şablon kartında "Tümüne Gönder (n)" düğmesine tıklayın. Her müşteri kuruluşuna kopyalanır ve Etkinlik Günlüğü\'ne kaydedilir.',
      ],
    },
  },
  {
    id: 'm-connect-client-microsoft365',
    track: 'mssp',
    title: { en: "Connect a client's Microsoft 365 / Entra ID directory", tr: 'Bir müşterinin Microsoft 365 / Entra ID dizinini bağlama' },
    routes: ['/targets', '/settings', '/msp'],
    keywords: {
      en: ['client microsoft 365', 'client entra', 'client azure ad', 'onboard client directory', 'sync client employees', 'client tenant', 'mssp directory sync'],
      tr: ['müşteri microsoft 365', 'müşteri entra', 'müşteri azure ad', 'müşteri dizinini bağla', 'müşteri çalışanlarını eşitle', 'müşteri kiracısı', 'mssp dizin eşitleme'],
    },
    steps: {
      en: [
        'MSP Portal → Customers: open (manage) the client organization so you are acting inside that org — the banner shows "Managing customer".',
        "Settings → Domains: add and verify that client's company domain (DNS TXT → \"Check verification\"). The directory import only ever brings in that client's verified-domain employees.",
        'Targets → Employees → "Microsoft 365 / Entra ID directory" card → "Connect Microsoft 365". You (as the client\'s admin) grant read-only directory access at Microsoft; the client\'s roster imports automatically. Each client connects its own tenant — connections never cross between clients.',
        'It stays current with a daily resync and a "Sync now" button; leavers are deactivated, unverified-domain users are skipped. Repeat per client. "Disconnect" stops auto-updates but keeps the imported people.',
      ],
      tr: [
        'MSP Portalı → Müşteriler: müşteri kuruluşunu açın (yönetin); böylece o kuruluşun içinde çalışırsınız — şeritte "Müşteriyi yönetiyorsunuz" görünür.',
        'Ayarlar → Alan Adları: o müşterinin şirket alan adını ekleyin ve doğrulayın (DNS TXT → "Check verification"). Dizin içe aktarması yalnızca o müşterinin doğrulanmış alan adındaki çalışanlarını getirir.',
        'Hedefler → Çalışanlar → "Microsoft 365 / Entra ID dizini" kartı → "Microsoft 365\'i bağla". Müşterinin yöneticisi olarak Microsoft\'ta salt-okunur dizin erişimi verirsiniz; müşterinin listesi otomatik içe aktarılır. Her müşteri kendi kiracısını bağlar — bağlantılar müşteriler arasında asla karışmaz.',
        'Günlük yeniden eşitleme ve "Şimdi eşitle" düğmesiyle güncel kalır; ayrılanlar devre dışı bırakılır, doğrulanmamış alan adındaki kullanıcılar atlanır. Her müşteri için tekrarlayın. "Bağlantıyı kes" otomatik güncellemeyi durdurur ama içe aktarılan kişileri korur.',
      ],
    },
  },
  {
    id: 'm-connect-client-google-workspace',
    track: 'mssp',
    title: { en: "Connect a client's Google Workspace directory", tr: 'Bir müşterinin Google Workspace dizinini bağlama' },
    routes: ['/targets', '/settings', '/msp'],
    keywords: {
      en: ['client google workspace', 'client google', 'client gsuite', 'onboard client directory', 'sync client employees', 'client workspace', 'mssp directory sync'],
      tr: ['müşteri google workspace', 'müşteri google', 'müşteri gsuite', 'müşteri dizinini bağla', 'müşteri çalışanlarını eşitle', 'müşteri workspace', 'mssp dizin eşitleme'],
    },
    steps: {
      en: [
        'MSP Portal → Customers: open (manage) the client organization so you are acting inside that org — the banner shows "Managing customer".',
        "Settings → Domains: add and verify that client's company domain (DNS TXT → \"Check verification\"). The directory import only ever brings in that client's verified-domain employees.",
        'Targets → Employees → "Google Workspace directory" card → "Connect Google Workspace". The client\'s Workspace ADMIN grants read-only directory access at Google; the client\'s roster imports automatically. Each client connects its own Workspace — connections never cross between clients.',
        'It stays current with a daily resync and a "Sync now" button; leavers are deactivated, unverified-domain users are skipped. Repeat per client. "Disconnect" stops auto-updates but keeps the imported people.',
      ],
      tr: [
        'MSP Portalı → Müşteriler: müşteri kuruluşunu açın (yönetin); böylece o kuruluşun içinde çalışırsınız — şeritte "Müşteriyi yönetiyorsunuz" görünür.',
        'Ayarlar → Alan Adları: o müşterinin şirket alan adını ekleyin ve doğrulayın (DNS TXT → "Check verification"). Dizin içe aktarması yalnızca o müşterinin doğrulanmış alan adındaki çalışanlarını getirir.',
        'Hedefler → Çalışanlar → "Google Workspace dizini" kartı → "Google Workspace\'i bağla". Müşterinin Workspace YÖNETİCİSİ Google\'da salt-okunur dizin erişimi verir; müşterinin listesi otomatik içe aktarılır. Her müşteri kendi Workspace\'ini bağlar — bağlantılar müşteriler arasında asla karışmaz.',
        'Günlük yeniden eşitleme ve "Şimdi eşitle" düğmesiyle güncel kalır; ayrılanlar devre dışı bırakılır, doğrulanmamış alan adındaki kullanıcılar atlanır. Her müşteri için tekrarlayın. "Bağlantıyı kes" otomatik güncellemeyi durdurur ama içe aktarılan kişileri korur.',
      ],
    },
  },
]

export const PLAYBOOK_BY_ID: Record<string, Playbook> = Object.fromEntries(PLAYBOOKS.map((p) => [p.id, p]))
