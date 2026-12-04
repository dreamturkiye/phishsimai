/**
 * PS-MIA-KB — knowledge sections, one per product area, EN + TR.
 *
 * SOURCE RULE: every fact below was read from the repo on 2026-12-01 — App.tsx routes, AppLayout nav,
 * catalog.ts labels (TR menu/button names are the catalog's exact strings), the pages/components,
 * server/ai/*, server/lib/allowlistGate.ts, server/lib/entitlements.ts, server/email/tracker.ts,
 * server/routers.ts (msp/psa), docs/PHISHSIM-YETENEKLER-TR.md. Where the UI is honest about a gap
 * (Google Workspace allowlist not published, no consolidated MSP report screen)
 * the KB says so — Mia must never promise a screen that does not exist.
 *
 * PRICING RULE (PS-PRICE-RETAIL-SYNC pending, owner Kaan): NO price numbers anywhere in this file.
 * Mia states the policy and points to the pricing section / Billing tab.
 */
import type { KbSection } from './types'

export const SECTIONS: KbSection[] = [
  // ─── Setup & onboarding ────────────────────────────────────────────────────
  {
    id: 'setup-register',
    area: 'setup',
    title: { en: 'Sign-up, sign-in and creating your organization', tr: 'Kayıt, giriş ve kuruluş oluşturma' },
    routes: ['/register', '/signup', '/trial', '/login', '/setup', '/invite/:token'],
    navKeys: [],
    keywords: {
      en: ['sign up', 'register', 'trial', 'login', 'sign in', 'password', 'organization', 'create org', 'first steps', 'getting started', 'onboarding', 'account', 'invite link'],
      tr: ['kayıt', 'kaydol', 'üye ol', 'deneme', 'giriş', 'oturum aç', 'parola', 'şifre', 'kuruluş oluştur', 'başlangıç', 'ilk adım', 'hesap', 'davet bağlantısı', 'nasıl başlarım', 'yeni başladım', 'nereden başlamalıyım', 'başla', 'ilk 10 dakika'],
    },
    audience: 'all',
    facts: {
      en: [
        'Sign-up is a 30-day free trial: work e-mail + password (8+ chars); name and company are optional. No credit card, no e-mail verification needed to start, cancel anytime.',
        'Sign-in uses e-mail + password at the Login page. After the first sign-in, a user with no organization is taken to "Create Organization" (organization name only).',
        'A colleague who received an invite link signs in, then clicks "Accept invite" on the invite page to join the existing organization.',
        'A user who belongs to more than one organization gets a "Switch Organization" control at the top of the sidebar.',
        'Recommended first 10 minutes: create the organization → verify your domain (Settings → Domains) → set up inbox allowlisting → add employees (Targets) → launch the first campaign, or turn on AI Autopilot and let it run the program.',
      ],
      tr: [
        'Kayıt 30 günlük ücretsiz denemedir: iş e-postası + parola (en az 8 karakter); ad ve şirket isteğe bağlıdır. Kredi kartı gerekmez, başlamak için e-posta doğrulaması gerekmez, istediğiniz zaman iptal edebilirsiniz.',
        'Giriş, Giriş Yap sayfasında e-posta + parola ile yapılır. İlk girişte kuruluşu olmayan kullanıcı "Kuruluş Oluştur" ekranına yönlendirilir (yalnızca Kuruluş Adı istenir).',
        'Davet bağlantısı alan bir meslektaşınız önce giriş yapar, ardından davet sayfasında "Daveti kabul et" düğmesine tıklayarak mevcut kuruluşa katılır.',
        'Birden fazla kuruluşa üye olan kullanıcı, sol menünün üst kısmında "Switch Organization" (kuruluş değiştir) seçeneğini görür.',
        'Önerilen ilk 10 dakika: kuruluşu oluşturun → alan adınızı doğrulayın (Ayarlar → Alan Adları) → gelen kutusu izin listesini kurun → Hedefler altında çalışan ekleyin → ilk kampanyayı başlatın ya da Yapay Zekâ Otopilot\'u açıp programı ona bırakın.',
      ],
    },
  },
  {
    id: 'setup-domain',
    area: 'setup',
    title: { en: 'Verified domains (consent gate)', tr: 'Doğrulanmış alan adları (onay kapısı)' },
    routes: ['/settings'],
    navKeys: ['nav.settings'],
    keywords: {
      en: ['domain', 'verify domain', 'verified domains', 'dns', 'txt record', 'check verification', 'consent', 'enrolled domain', 'own domain', 'not a verified enrolled domain'],
      tr: ['alan adı', 'alan adı doğrulama', 'doğrulanmış alan adı', 'dns', 'txt kaydı', 'doğrulamayı kontrol et', 'onay', 'kayıtlı alan adı', 'domain', 'etki alanı', 'doğrulanmamış'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → Domains → "Verified Domains": type your company domain (e.g. acme.com) under "Add domain", add the generated DNS TXT record (Name + Value shown, with copy buttons) at your DNS provider, then click "Check verification". Admins only.',
        'Simulations can only be sent to domains you have verified — this is enforced in the database and cannot be bypassed. Adding an employee whose e-mail is on an unverified domain is rejected, so verify the domain BEFORE adding employees.',
        'A verified domain is also the consent gate for AI Autopilot: Autopilot cannot be turned on until at least one domain is verified. Employees added later on the same domain are covered automatically.',
      ],
      tr: [
        'Ayarlar → Alan Adları → "Verified Domains" bölümünde "Add domain" alanına şirket alan adınızı (örn. sirketiniz.com) yazın, üretilen DNS TXT kaydını (Name ve Value, kopyala düğmeleriyle) DNS sağlayıcınıza ekleyin, ardından "Check verification" düğmesine tıklayın. Yalnızca yöneticiler yapabilir.',
        'Simülasyonlar yalnızca doğruladığınız alan adlarına gönderilebilir — bu kural veritabanında zorlanır, atlanamaz. Doğrulanmamış bir alan adındaki e-postaya sahip çalışan eklenemez; bu yüzden alan adını çalışan eklemeden ÖNCE doğrulayın.',
        'Doğrulanmış alan adı aynı zamanda Yapay Zekâ Otopilot\'un onay kapısıdır: en az bir alan adı doğrulanmadan Otopilot açılamaz. Aynı alan adına sonradan eklenen çalışanlar otomatik kapsanır.',
      ],
    },
  },
  {
    id: 'setup-allowlist',
    area: 'setup',
    title: { en: 'Inbox delivery: allowlisting wizard (Microsoft 365), SPF/DKIM/DMARC', tr: 'Gelen kutusu teslimatı: izin listesi sihirbazı (Microsoft 365), SPF/DKIM/DMARC' },
    routes: ['/settings'],
    navKeys: ['nav.settings'],
    keywords: {
      en: ['allowlist', 'whitelist', 'spam', 'junk', 'inbox', 'delivery', 'microsoft 365', 'm365', 'advanced delivery', 'defender', 'spf', 'dkim', 'dmarc', 'google workspace', 'gmail', 'sending ip', 'not delivered', 'allowlist step incomplete', 'precondition'],
      tr: ['izin listesi', 'beyaz liste', 'spam', 'gereksiz', 'gelen kutusu', 'teslimat', 'microsoft 365', 'm365', 'advanced delivery', 'defender', 'spf', 'dkim', 'dmarc', 'google workspace', 'gmail', 'gönderen ip', 'ulaşmıyor', 'gelmiyor', 'teslim edilmedi', 'izin listesi adımı'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → Domains → "Inbox delivery (allowlisting)" card → "Set up allowlisting". Simulated phishing looks like phishing by design, so it lands in spam even though our sending domain passes SPF/DKIM/DMARC; allowlisting lets the first campaign reach the inbox.',
        'Microsoft 365 path shown in the wizard: Microsoft Defender portal (security.microsoft.com) → Email & collaboration → Policies & rules → Threat policies → Advanced delivery → Phishing simulation tab → Edit. Enter the sending domain sim.phishsimai.com and the simulation URLs the wizard shows (copy buttons). Leave "Sending IPs" empty — we send from a shared provider pool, so no fixed IPs are published.',
        'Finish with "I\'ve configured this" (recorded as "Admin confirmed — not verified by us": no vendor API lets us verify your tenant) or "Skip for now" (recorded; simulations may land in spam). A campaign cannot launch until this step is confirmed or skipped — the launch error reads "Allowlist step incomplete".',
        'Google Workspace instructions are NOT published yet: Google keys its allowlist on sending IPs, which we cannot supply. Google Workspace tenants can still skip the step; delivery to the inbox is then not guaranteed.',
      ],
      tr: [
        'Ayarlar → Alan Adları → "Inbox delivery (allowlisting)" kartı → "Set up allowlisting". Simüle oltalama tasarımı gereği oltalamaya benzer; gönderim alan adımız SPF/DKIM/DMARC\'tan geçse bile spam\'e düşer. İzin listesi, ilk kampanyanın gelen kutusuna ulaşmasını sağlar.',
        'Sihirbazdaki Microsoft 365 yolu: Microsoft Defender portalı (security.microsoft.com) → Email & collaboration → Policies & rules → Threat policies → Advanced delivery → Phishing simulation sekmesi → Edit. Gönderim alan adı sim.phishsimai.com ve sihirbazın gösterdiği simülasyon URL\'lerini girin (kopyala düğmeleri var). "Sending IPs" alanını boş bırakın — paylaşımlı sağlayıcı havuzundan gönderdiğimiz için sabit IP yayımlanmaz.',
        '"I\'ve configured this" ile bitirin ("Admin confirmed — not verified by us" olarak kaydedilir: kiracınızın ayarını doğrulayabilen bir API yoktur) ya da "Skip for now" deyin (kaydedilir; simülasyonlar spam\'e düşebilir). Bu adım onaylanmadan veya atlanmadan kampanya başlatılamaz — hata metni "Allowlist step incomplete" olur.',
        'Google Workspace yönergeleri HENÜZ yayımlanmadı: Google izin listesini gönderen IP\'ye göre tutar, biz bunu sağlayamıyoruz. Google Workspace kullanan kuruluşlar adımı atlayabilir; bu durumda gelen kutusuna teslimat garanti edilmez.',
      ],
    },
  },
  // ─── Targets ───────────────────────────────────────────────────────────────
  {
    id: 'targets',
    area: 'targets',
    title: { en: 'Targets: employees and departments', tr: 'Hedefler: çalışanlar ve departmanlar' },
    routes: ['/targets'],
    navKeys: ['nav.targets'],
    keywords: {
      en: ['targets', 'employees', 'add employee', 'import', 'csv', 'bulk', 'department', 'users', 'staff', 'people', 'recipients', 'remove employee'],
      tr: ['hedef', 'çalışan', 'çalışan ekle', 'personel', 'kullanıcı', 'içe aktar', 'csv', 'toplu', 'departman', 'bölüm', 'kişi', 'alıcı', 'çalışan sil', 'çalışan kaldır', 'excel'],
    },
    audience: 'all',
    facts: {
      en: [
        'Targets has two tabs: "Employees" and "Departments". "Add Employee" asks for First name, Last name, E-mail, Department and optional Title; "Add Department" asks for a name. Employees can be searched and removed from the list.',
        'Import CSV on Targets is live: upload a CSV of employees — comma or semicolon separated, UTF-8 with or without BOM, English or Turkish headers (email/e-posta, first+last name or one full-name column, title/unvan, department/departman); Excel exports work as-is. Rows are validated before anything is imported (e-mail format, duplicates, employees already in the list, unverified domains) with a per-row error summary, and a downloadable CSV template is provided in the dialog.',
        'An employee\'s e-mail must be on a verified domain (Settings → Domains), otherwise the add is rejected. Every campaign, the AI screens and vishing only ever pick from these enrolled employees.',
      ],
      tr: [
        'Hedefler sayfasında iki sekme vardır: "Çalışanlar" ve "Departmanlar". "Çalışan Ekle" Ad, Soyad, E-posta, Departman ve isteğe bağlı Unvan ister; "Departman Ekle" yalnızca Departman Adı ister. Çalışanlar aranabilir ve listeden kaldırılabilir.',
        '"CSV İçe Aktar" artık kullanılabilir: çalışan CSV dosyanız virgül veya noktalı virgül ayraçlı olabilir, UTF-8 BOM sorun değildir; Türkçe veya İngilizce başlıklar (e-posta/email, ad+soyad ya da tek isim sütunu, unvan, departman) tanınır — Excel dışa aktarımları olduğu gibi çalışır. Satırlar içe aktarılmadan önce doğrulanır (e-posta biçimi, yinelenenler, listede zaten olan çalışanlar, doğrulanmamış alan adları) ve satır bazlı hata özeti gösterilir; pencereden indirilebilir bir CSV şablonu da vardır.',
        'Çalışanın e-postası doğrulanmış bir alan adında olmalıdır (Ayarlar → Alan Adları); aksi hâlde ekleme reddedilir. Tüm kampanyalar, Yapay Zekâ ekranları ve sesli oltalama yalnızca bu kayıtlı çalışanlar arasından seçim yapar.',
      ],
    },
  },
  // ─── Microsoft 365 / Entra ID directory sync (PS-ENTRA-DIRSYNC-01) ───────────
  {
    id: 'directory-sync',
    area: 'targets',
    title: { en: 'Microsoft 365 / Entra ID directory sync', tr: 'Microsoft 365 / Entra ID dizin eşitlemesi' },
    routes: ['/targets'],
    navKeys: [],
    keywords: {
      en: ['microsoft 365', 'm365', 'entra', 'entra id', 'azure ad', 'azure active directory', 'directory sync', 'sso', 'connect tenant', 'auto import', 'graph', 'roster sync', 'office 365'],
      tr: ['microsoft 365', 'm365', 'entra', 'entra id', 'azure ad', 'dizin eşitleme', 'dizin senkronizasyonu', 'kiracı bağla', 'otomatik içe aktarma', 'graph', 'office 365', 'çalışan senkronu'],
    },
    audience: 'all',
    facts: {
      en: [
        'On Targets (Employees tab) there is a "Microsoft 365 / Entra ID directory" card. An admin can connect the organization\'s Microsoft 365 tenant so the employee roster is populated and kept current automatically, instead of manual CSV upload.',
        'Connecting uses Microsoft admin consent (OAuth): the admin is redirected to Microsoft to grant read-only Graph directory access, then returns and an initial import runs. It stays current three ways — the initial import, a "Sync now" button, and a scheduled daily resync. Leavers (disabled or removed in Entra) are deactivated, not deleted; re-runs never create duplicates.',
        'The SAME compliance floor as CSV applies: only employees whose e-mail is on a verified/enrolled domain (Settings → Domains) are imported; anyone on an unverified domain is counted as skipped and never added. The card shows the tenant, last sync time, imported/skipped/removed counts and the covered domains.',
        'If this deployment has not been configured for Microsoft 365 yet (the Azure app credentials are not set), the card shows an honest "not configured yet" state and does nothing — no connection is possible until an operator sets it up.',
      ],
      tr: [
        'Hedefler sayfasında (Çalışanlar sekmesi) bir "Microsoft 365 / Entra ID dizini" kartı vardır. Yönetici, kuruluşun Microsoft 365 kiracısını bağlayabilir; böylece çalışan listesi elle CSV yüklemek yerine otomatik olarak oluşturulur ve güncel kalır.',
        'Bağlantı, Microsoft yönetici onamıyla (OAuth) kurulur: yönetici salt-okunur Graph dizin erişimini vermek için Microsoft\'a yönlendirilir, geri döner ve ilk içe aktarma çalışır. Güncel kalması üç yolla olur — ilk içe aktarma, "Şimdi eşitle" düğmesi ve günlük zamanlanmış yeniden eşitleme. Ayrılanlar (Entra\'da devre dışı bırakılan veya silinen) silinmez, devre dışı bırakılır; tekrar çalıştırmak asla yinelenen kayıt oluşturmaz.',
        'CSV ile AYNI uyumluluk zemini geçerlidir: yalnızca e-postası doğrulanmış/kayıtlı bir alan adında olan çalışanlar (Ayarlar → Alan Adları) içe aktarılır; doğrulanmamış alan adındaki herkes atlanmış sayılır ve asla eklenmez. Kart; kiracıyı, son eşitleme zamanını, içe aktarılan/atlanan/çıkarılan sayılarını ve kapsanan alan adlarını gösterir.',
        'Bu kurulum henüz Microsoft 365 için yapılandırılmadıysa (Azure uygulama kimlik bilgileri ayarlı değilse) kart dürüst bir "henüz yapılandırılmadı" durumu gösterir ve hiçbir şey yapmaz — bir operatör kurmadan bağlantı mümkün değildir.',
      ],
    },
  },
  // ─── Google Workspace directory sync (PS-GOOGLE-DIRSYNC-01) ──────────────────
  {
    id: 'google-directory-sync',
    area: 'targets',
    title: { en: 'Google Workspace directory sync', tr: 'Google Workspace dizin eşitlemesi' },
    routes: ['/targets'],
    navKeys: [],
    keywords: {
      en: ['google workspace', 'google', 'gsuite', 'g suite', 'workspace directory', 'admin sdk', 'directory sync', 'connect workspace', 'auto import', 'roster sync', 'gmail directory'],
      tr: ['google workspace', 'google', 'gsuite', 'workspace dizini', 'admin sdk', 'dizin eşitleme', 'dizin senkronizasyonu', 'workspace bağla', 'otomatik içe aktarma', 'çalışan senkronu', 'gmail dizini'],
    },
    audience: 'all',
    facts: {
      en: [
        'On Targets (Employees tab) there is a "Google Workspace directory" card next to the Microsoft 365 one. An admin can connect the organization\'s Google Workspace so the employee roster is populated and kept current automatically from the Google Admin SDK Directory API, instead of manual CSV upload.',
        'Connecting uses Google admin consent (OAuth with offline access): the admin is redirected to Google to grant read-only directory access, then returns and an initial import runs. Reading the full directory requires a Google Workspace administrator account — if a non-admin connects, the card says so plainly instead of failing silently. It stays current three ways — the initial import, a "Sync now" button, and a scheduled daily resync. Leavers (suspended or removed in Workspace) are deactivated, not deleted; re-runs never create duplicates.',
        'The SAME compliance floor as CSV applies: only employees whose e-mail is on a verified/enrolled domain (Settings → Domains) are imported; anyone on an unverified domain is counted as skipped and never added. The card shows the workspace domain, last sync time, imported/skipped/removed counts and the covered domains.',
        'If this deployment has not been configured for Google Workspace yet (the Google OAuth client credentials are not set), the card shows an honest "not configured yet" state and does nothing — no connection is possible until an operator sets it up. Unlike the Microsoft integration, registering the Google app needs no legal entity or D-U-N-S number.',
      ],
      tr: [
        'Hedefler sayfasında (Çalışanlar sekmesi), Microsoft 365 kartının yanında bir "Google Workspace dizini" kartı vardır. Yönetici, kuruluşun Google Workspace\'ini bağlayabilir; böylece çalışan listesi elle CSV yüklemek yerine Google Admin SDK Directory API üzerinden otomatik olarak oluşturulur ve güncel kalır.',
        'Bağlantı, Google yönetici onamıyla (çevrimdışı erişimli OAuth) kurulur: yönetici salt-okunur dizin erişimini vermek için Google\'a yönlendirilir, geri döner ve ilk içe aktarma çalışır. Tüm dizini okumak bir Google Workspace yönetici hesabı gerektirir — yönetici olmayan biri bağlanırsa kart bunu sessizce başarısız olmak yerine açıkça belirtir. Güncel kalması üç yolla olur — ilk içe aktarma, "Şimdi eşitle" düğmesi ve günlük zamanlanmış yeniden eşitleme. Ayrılanlar (Workspace\'te askıya alınan veya silinen) silinmez, devre dışı bırakılır; tekrar çalıştırmak asla yinelenen kayıt oluşturmaz.',
        'CSV ile AYNI uyumluluk zemini geçerlidir: yalnızca e-postası doğrulanmış/kayıtlı bir alan adında olan çalışanlar (Ayarlar → Alan Adları) içe aktarılır; doğrulanmamış alan adındaki herkes atlanmış sayılır ve asla eklenmez. Kart; workspace alan adını, son eşitleme zamanını, içe aktarılan/atlanan/çıkarılan sayılarını ve kapsanan alan adlarını gösterir.',
        'Bu kurulum henüz Google Workspace için yapılandırılmadıysa (Google OAuth istemci kimlik bilgileri ayarlı değilse) kart dürüst bir "henüz yapılandırılmadı" durumu gösterir ve hiçbir şey yapmaz — bir operatör kurmadan bağlantı mümkün değildir. Microsoft entegrasyonundan farklı olarak, Google uygulamasını kaydetmek için tüzel kişilik veya D-U-N-S numarası gerekmez.',
      ],
    },
  },
  // ─── Campaigns ─────────────────────────────────────────────────────────────
  {
    id: 'campaigns',
    area: 'campaigns',
    title: { en: 'Campaigns: create and launch a simulation', tr: 'Kampanyalar: simülasyon oluşturma ve başlatma' },
    routes: ['/campaigns'],
    navKeys: ['nav.campaigns', 'nav.phishing'],
    keywords: {
      en: ['campaign', 'new campaign', 'launch', 'send', 'simulation', 'wizard', 'sender name', 'sender email', 'credential capture', 'login page', 'start', 'phishing test', 'schedule', 'first campaign', 'attack type', 'difficulty', 'delete campaign'],
      tr: ['kampanya', 'yeni kampanya', 'başlat', 'gönder', 'simülasyon', 'sihirbaz', 'gönderen adı', 'gönderen e-posta', 'kimlik bilgisi yakalama', 'giriş sayfası', 'oltalama testi', 'zamanla', 'ilk kampanya', 'saldırı türü', 'zorluk', 'kampanya sil', 'tatbikat'],
    },
    audience: 'all',
    facts: {
      en: [
        'Campaigns (first item in the sidebar) → "New Campaign" opens a 3-step wizard: Basics (Campaign Name, Language EN/ES/TR, Sender Name, Sender E-mail, optional "Simulate Credential Capture" with a Login Page Template: Microsoft-style, Google-style, Okta-style or a brand-less Generic IT Portal) → Template (search the library, or "No template (custom)") → Targets (tick employees, "Select all") → "Create Campaign".',
        'Creating a campaign makes a Draft. Open it and click "Launch" — a confirmation dialog warns that a real simulation e-mail goes to every assigned target and cannot be undone. Launch requires: a template, at least one target, and the allowlist step confirmed or skipped (Settings → Domains).',
        'Attack types: Link Click, Attachment, Vishing (voice), Smishing (SMS), Pretexting; difficulty Easy / Medium / Hard. Campaign status: Draft → Scheduled / Active → Completed ("Mark Complete").',
        'Scheduling a campaign for a later time is done from AI → Campaign Builder ("Schedule campaign"); the classic wizard launches immediately. There is now a real SMS channel — configure a gateway under Settings → SMS (Netgsm or İleti Merkezi); see the SMS section. An autonomous Autopilot plan that picks the SMS channel is still delivered by e-mail (honest downgrade).',
        'After the trial, a free-expired organization is limited to 1 campaign and 10 targets, no scheduling and no exports; launching more shows an "Upgrade" dialog.',
        'Campaign type (Basics step) can be "Email phishing" or "USB drop". A USB-drop campaign needs no template: on launch it generates one bait HTML file per enrolled target (same verified-domain compliance gate, same tracking token). Download each file from the campaign page and copy it onto a USB stick; when a user opens it the open is logged and the person sees the training page. The bait file is a tracking document only — no macro, no payload, no credential capture.',
      ],
      tr: [
        'Kampanyalar (sol menüde ilk sırada) → "Yeni Kampanya" üç adımlı sihirbazı açar: Temel (Kampanya Adı, Dil İngilizce/İspanyolca/Türkçe, Gönderen Adı, Gönderen E-posta, isteğe bağlı "Kimlik Bilgisi Yakalamayı Simüle Et" ve Giriş Sayfası Şablonu: Microsoft tarzı, Google tarzı, Okta tarzı ya da markasız Genel BT Portalı) → Şablon (kütüphanede arayın ya da "Şablon yok (özel)") → Hedefler (çalışanları işaretleyin, "Tümünü seç") → "Kampanya Oluştur".',
        'Oluşturulan kampanya Taslak olur. Kampanyayı açıp "Başlat" düğmesine tıklayın — onay penceresi, atanmış her hedefe gerçek bir simülasyon e-postası gideceğini ve geri alınamayacağını hatırlatır. Başlatmak için gerekenler: bir şablon, en az bir hedef ve izin listesi adımının onaylanmış ya da atlanmış olması (Ayarlar → Alan Adları).',
        'Saldırı türleri: Bağlantı Tıklama, Ek Dosya, Vishing (Sesli), Smishing (SMS), Bahane (Pretexting); zorluk Kolay / Orta / Zor. Kampanya durumu: Taslak → Planlandı / Aktif → Tamamlandı ("Tamamlandı İşaretle").',
        'Kampanyayı ileri bir tarihe zamanlamak Yapay Zekâ → Kampanya Oluşturucu ekranındaki "Kampanyayı zamanla" ile yapılır; klasik sihirbaz hemen başlatır. Artık gerçek bir SMS kanalı var — Ayarlar → SMS\'ten kendi ağ geçidinizi (Netgsm veya İleti Merkezi) tanımlayın; SMS bölümüne bakın. Otopilot kendi başına çalışırken SMS kanalını seçen bir plan yine e-posta ile iletilir (dürüst geri düşüş).',
        'Deneme bittikten sonra ücretsiz durumdaki kuruluş 1 kampanya ve 10 hedef ile sınırlıdır; zamanlama ve dışa aktarma kapalıdır; daha fazlası için "Yükselt" penceresi açılır.',
        'Kampanya türü (Temel adımı) "E-posta oltalama" ya da "USB bırakma" olabilir. USB bırakma kampanyası şablon gerektirmez: başlatmada kayıtlı her hedef için bir yem HTML dosyası oluşturur (aynı doğrulanmış alan adı onay kapısı, aynı izleme belirteci). Her dosyayı kampanya sayfasından indirip bir USB belleğe kopyalayın; kullanıcı dosyayı açtığında açılma kaydedilir ve kişiye eğitim sayfası gösterilir. Yem dosyası yalnızca bir izleme belgesidir — makro yok, yük yok, kimlik bilgisi yakalama yok.',
      ],
    },
  },
  {
    id: 'campaign-results',
    area: 'campaigns',
    title: { en: 'Campaign detail: results and what happens on a click', tr: 'Kampanya ayrıntısı: sonuçlar ve tıklamada ne olur' },
    routes: ['/campaigns/:id'],
    navKeys: ['nav.campaigns'],
    keywords: {
      en: ['results', 'opened', 'clicked', 'submitted', 'reported', 'funnel', 'individual results', 'delivery', 'bounced', 'who clicked', 'landing page', 'lesson', 'report button', 'campaign detail', 'read results'],
      tr: ['sonuç', 'açıldı', 'tıklandı', 'tıklayan', 'girdi', 'bildirdi', 'huni', 'bireysel sonuçlar', 'teslimat', 'geri döndü', 'kim tıkladı', 'açılış sayfası', 'ders', 'bildir düğmesi', 'kampanya ayrıntısı', 'sonuçları oku', 'rapor'],
    },
    audience: 'all',
    facts: {
      en: [
        'Open a campaign to see Emails Sent, Opened, Clicked Link, Submitted Credentials; an Engagement Funnel (Not Opened → Opened → Clicked → Submitted); Delivery ("delivered · bounced of sent"); Campaign Details (template, targets, language, sender, credential capture, created, recurring, notes); and "Individual Results" per target: Opened / Clicked / Submitted / Reported.',
        'What happens on a click: the click is recorded, the employee is auto-enrolled in the matching training module, and they land on a lesson page about the exact lure they received (sender/subject + red flags) — plus a personalized 60–90 s micro-training when Autopilot is on. The lesson page has a "Report" control and a completion action.',
        'Credential-harvest templates show a fake login page only when "Simulate Credential Capture" was enabled; the "Sign in" post records that a submission happened and redirects to the same lesson. Real passwords are never read, logged or stored.',
      ],
      tr: [
        'Bir kampanyayı açtığınızda: Gönderilen E-posta, Açıldı, Bağlantıya Tıkladı, Kimlik Bilgisi Girdi; Etkileşim Hunisi (Açılmadı → Açıldı → Tıklandı → Girildi); Teslimat ("teslim · geri döndü / gönderim"); Kampanya Ayrıntıları (şablon, hedefler, dil, gönderen, kimlik bilgisi yakalama, oluşturulma, tekrarlı, notlar) ve hedef başına "Bireysel Sonuçlar": Açıldı / Tıklandı / Girildi / Bildirildi.',
        'Tıklamada ne olur: tıklama kaydedilir, çalışan ilgili eğitim modülüne otomatik kaydedilir ve aldığı yeme özel (gönderen/konu + kaçırılan ipuçları) bir ders sayfasına düşer — Otopilot açıksa ayrıca kişiye özel 60–90 saniyelik mikro eğitim gösterilir. Ders sayfasında "Bildir" kontrolü ve tamamlama işlemi vardır.',
        'Kimlik bilgisi toplama şablonlarında sahte giriş sayfası yalnızca "Kimlik Bilgisi Yakalamayı Simüle Et" açıkken gösterilir; "Giriş" düğmesi yalnızca bir girişin gerçekleştiğini kaydeder ve aynı derse yönlendirir. Girilen gerçek parolalar asla okunmaz, kaydedilmez, saklanmaz.',
      ],
    },
  },
  // ─── Templates ─────────────────────────────────────────────────────────────
  {
    id: 'templates',
    area: 'templates',
    title: { en: 'Template library, 500 Turkish lookalike templates, AI template generator', tr: 'Şablon Kütüphanesi, 500 Türkçe taklit-marka şablonu, yapay zekâ şablon üreticisi' },
    routes: ['/templates'],
    navKeys: ['nav.templates'],
    keywords: {
      en: ['template', 'templates', 'library', 'built-in', 'community', 'my templates', 'ai generate', 'generate template', 'create template', 'html', 'subject', 'preview', 'lookalike', 'brand', 'turkish templates', 'industry', 'tags', 'load content', 'seed'],
      tr: ['şablon', 'kütüphane', 'yerleşik', 'topluluk', 'şablonlarım', 'yapay zekâ ile üret', 'şablon üret', 'şablon oluştur', 'html', 'konu', 'önizle', 'taklit', 'marka', 'türkçe şablon', 'sektör', 'etiket', 'hazır içerik', 'e-posta tasarımı', 'senaryo'],
    },
    audience: 'all',
    facts: {
      en: [
        'Templates → "Template Library": filter by Source (All / Built-in / My Templates / Community), Attack Type, Difficulty, Industry and Language; search by name, subject or tag; each card has "Preview" and "Use" (Use opens the campaign wizard with that template).',
        'The built-in set includes 500 Turkish lookalike templates (cargo, bank, e-government, corporate IT, HR, invoice, cloud storage, social media, corporate announcement, VPN/remote access, survey/reward, security alert…). All use invented, lookalike brands — no real brand name or logo is copied. If the library is empty, the Dashboard offers "Load Built-in Content".',
        '"Generate with AI": choose Industry, Attack Type, Language, Difficulty and optional extra context → "Generate Template" → review the subject and HTML body with live preview → "Save Template". "New Template" / "Create Manually" lets you paste or write HTML with a live preview and tags.',
        'AI → Report-to-Simulation also produces templates from reported e-mails; converted ones appear under Templates. Templates generated in your workspace are private to it and never shared with the community.',
      ],
      tr: [
        'Şablonlar → "Şablon Kütüphanesi": Kaynak (Tüm Şablonlar / Yerleşik / Şablonlarım / Topluluk), Saldırı Türü, Zorluk, Sektör ve Dil filtreleri; ada, konuya veya etikete göre arama; her kartta "Önizle" ve "Kullan" ("Kullan" kampanya sihirbazını o şablonla açar).',
        'Yerleşik set 500 Türkçe taklit-marka şablonu içerir (kargo, banka, e-devlet, kurumsal BT, İK, fatura, bulut depolama, sosyal medya, kurumsal duyuru, VPN/uzaktan erişim, anket/ödül, güvenlik uyarısı…). Hepsi kurgusal, benzeşen markalar kullanır — gerçek marka adı veya logosu kopyalanmaz. Kütüphane boşsa Panel\'de "Hazır İçeriği Yükle" düğmesi görünür.',
        '"Yapay Zekâ ile Üret": Sektör, Saldırı Türü, Dil, Zorluk ve isteğe bağlı Ek Bağlam seçin → "Şablon Üret" → konu ve HTML gövdeyi canlı önizlemeyle inceleyin → "Şablonu Kaydet". "Yeni Şablon" / "Elle Oluştur" ile HTML yapıştırıp canlı önizleme ve etiketlerle kendiniz yazabilirsiniz.',
        'Yapay Zekâ → Rapordan Simülasyon da bildirilen e-postalardan şablon üretir; dönüştürülenler Şablonlar altında görünür. Çalışma alanınızda üretilen şablonlar size özeldir, toplulukla asla paylaşılmaz.',
      ],
    },
  },
  // ─── Training & gamification ───────────────────────────────────────────────
  {
    id: 'training',
    area: 'training',
    title: { en: 'Training modules and automatic enrollment', tr: 'Eğitim modülleri ve otomatik kayıt' },
    routes: ['/training'],
    navKeys: ['nav.training'],
    keywords: {
      en: ['training', 'module', 'awareness', 'course', 'quiz', 'complete', 'progress', 'auto-enroll', 'assign training', 'who completed', 'lesson', 'education', 'learning'],
      tr: ['eğitim', 'modül', 'farkındalık', 'kurs', 'test', 'quiz', 'tamamla', 'ilerleme', 'otomatik kayıt', 'eğitim ata', 'kim tamamladı', 'ders', 'öğrenme', 'eğitim takibi'],
    },
    audience: 'all',
    facts: {
      en: [
        'Training (under Phishing) lists the security awareness modules — 20 Turkish and 20 English built-in modules — with "Your Training Progress" (x of y completed). Each module has Key Takeaways, a Quick Check quiz and "Mark as Complete"; completed ones show "Review".',
        'Automatic enrollment: an employee who clicks a simulated link or submits credentials is enrolled in the matching module automatically and lands on the lesson page right away; completing it is a deliberate action on that page.',
        'Training can be switched off per organization under Settings → Features → "Security Awareness Training" (on by default). Personalized post-click micro-training lives under AI → Micro-Training.',
      ],
      tr: [
        'Eğitim (Oltalama grubu altında) güvenlik farkındalığı modüllerini listeler — 20 Türkçe ve 20 İngilizce yerleşik modül — ve "Eğitim İlerlemeniz" (y modülden x tamamlandı) gösterir. Her modülde Önemli Çıkarımlar, Hızlı Kontrol testi ve "Tamamlandı Olarak İşaretle" vardır; tamamlananlarda "Gözden Geçir" görünür.',
        'Otomatik kayıt: simüle bağlantıya tıklayan ya da kimlik bilgisi giren çalışan ilgili modüle otomatik kaydedilir ve hemen ders sayfasına düşer; tamamlama o sayfada bilinçli bir işlemdir.',
        'Eğitim, kuruluş bazında Ayarlar → Özellikler → "Güvenlik Farkındalığı Eğitimi" anahtarıyla kapatılabilir (varsayılan açık). Tıklama sonrası kişiye özel mikro eğitim Yapay Zekâ → Mikro Eğitim altındadır.',
      ],
    },
  },
  {
    id: 'gamification',
    area: 'training',
    title: { en: 'Leaderboard and gamification', tr: 'Lider Tablosu ve oyunlaştırma' },
    routes: ['/gamification'],
    navKeys: ['nav.leaderboard'],
    keywords: {
      en: ['leaderboard', 'gamification', 'points', 'badges', 'ranking', 'security score', 'top performers', 'at risk', 'department risk', 'champions'],
      tr: ['lider tablosu', 'oyunlaştırma', 'puan', 'rozet', 'sıralama', 'güvenlik puanı', 'en iyi performans', 'riskli çalışan', 'departman risk', 'şampiyon', 'yarışma'],
    },
    audience: 'all',
    facts: {
      en: [
        'Leaderboard (under Phishing) shows Organization Security Score, Top Performers, At-Risk Employees, Avg. Improvement, the Employee Leaderboard and Department Risk Scores (low / medium / high).',
        'Turn it on under Settings → Features → "Gamification & Leaderboards" (off by default). Scores come from real simulation and training behaviour.',
      ],
      tr: [
        'Lider Tablosu (Oltalama grubu altında) Kuruluş Güvenlik Puanı, En İyi Performans, Riskli Çalışanlar, Ort. Gelişim, Çalışan Lider Tablosu ve Departman Risk Puanları (düşük / orta / yüksek risk) gösterir.',
        'Ayarlar → Özellikler → "Oyunlaştırma ve Lider Tabloları" anahtarıyla açılır (varsayılan kapalı). Puanlar gerçek simülasyon ve eğitim davranışından gelir.',
      ],
    },
  },
  // ─── Dashboard & analytics ─────────────────────────────────────────────────
  {
    id: 'dashboard',
    area: 'analytics',
    title: { en: 'Dashboard', tr: 'Panel' },
    routes: ['/dashboard'],
    navKeys: ['nav.dashboard'],
    keywords: {
      en: ['dashboard', 'overview', 'home', 'quick actions', 'recent campaigns', 'human risk score', 'security score', 'checklist', 'first value', 'where do i start'],
      tr: ['panel', 'genel bakış', 'ana sayfa', 'hızlı işlemler', 'son kampanyalar', 'insan risk puanı', 'güvenlik puanı', 'kontrol listesi', 'ilk değer', 'nereden başlarım', 'özet'],
    },
    audience: 'all',
    facts: {
      en: [
        'Dashboard: welcome + active campaign count; during the trial a "first value is 3 clicks away" card (1. add employees · 2. pick a template · 3. launch) and the "Turn on AI Autopilot" card (or its status: posture, autonomous actions in 24 h, sent today, vishing awaiting approval).',
        'Tiles: Human Risk Score (honest "Not enough data yet" until campaigns run), Emails Sent, Avg. Click Rate, Credential Submissions, Security Score, Click Rate Trend, Quick Actions (Create Campaign, Add Employees, Browse Templates, View Analytics, Start Training), Recent Campaigns, and "Load Built-in Content" when the library is empty.',
      ],
      tr: [
        'Panel: karşılama + aktif kampanya sayısı; deneme sırasında "ilk değer 3 tık uzakta" kartı (1. Hedefler\'den çalışan ekleyin · 2. Bir şablon seçin · 3. Başlatın) ve "Yapay Zekâ Otopilot\'u açın" kartı (ya da durumu: tempo, son 24 saatteki otonom işlem, bugün gönderilen, onay bekleyen sesli oltalama).',
        'Kutular: İnsan Risk Puanı (kampanya çalışmadan dürüstçe "Henüz yeterli veri yok"), Gönderilen E-posta, Ort. Tıklama Oranı, Kimlik Bilgisi Girişi, Güvenlik Puanı, Tıklama Oranı Trendi, Hızlı İşlemler (Kampanya Oluştur, Çalışan Ekle, Şablonlara Göz At, Analitiği Görüntüle, Eğitime Başla), Son Kampanyalar ve kütüphane boşsa "Hazır İçeriği Yükle".',
      ],
    },
  },
  {
    id: 'analytics',
    area: 'analytics',
    title: { en: 'Analytics', tr: 'Analitik' },
    routes: ['/analytics'],
    navKeys: ['nav.analytics'],
    keywords: {
      en: ['analytics', 'click rate', 'open rate', 'trend', 'department', 'funnel', 'bottleneck', 'posture', 'report', 'export', 'metrics', 'statistics', 'kpi', 'sample data', 'demo data'],
      tr: ['analitik', 'tıklama oranı', 'açılma oranı', 'trend', 'departman', 'huni', 'darboğaz', 'duruş', 'rapor', 'dışa aktar', 'metrik', 'istatistik', 'örnek veri', 'grafik', 'performans'],
    },
    audience: 'all',
    facts: {
      en: [
        'Analytics: Emails Sent, Open Rate, Click Rate, Credential Submissions; "Campaign Performance Over Time" (shows sample data, clearly labelled, until your campaigns produce real data); "Funnel Conversion & Bottlenecks"; "Click Rate by Department"; "Department Risk Summary" (High / Medium / Low); "Overall Security Posture" based on campaign results and training completion.',
        'Per-employee risk, factors and the evidence export are under AI → Human Risk; per-campaign detail is under Campaigns → open a campaign. Analytics/CSV export is a paid/trial entitlement (off after the trial).',
      ],
      tr: [
        'Analitik: Gönderilen E-posta, Açılma Oranı, Tıklama Oranı, Kimlik Bilgisi Girişi; "Zaman İçinde Kampanya Performansı" (kampanyalarınız gerçek veri üretene kadar açıkça etiketlenmiş Örnek Veri gösterir); "Huni Dönüşümü ve Darboğazlar"; "Departmana Göre Tıklama Oranı"; "Departman Risk Özeti" (Yüksek / Orta / Düşük); kampanya sonuçları ve eğitim tamamlamaya dayalı "Genel Güvenlik Duruşu".',
        'Çalışan bazlı risk, etkenler ve kanıt dışa aktarımı Yapay Zekâ → İnsan Riski altındadır; kampanya bazlı ayrıntı Kampanyalar → kampanyayı açın. Analitik/CSV dışa aktarma deneme ve ücretli planlarda açıktır (deneme bitince kapanır).',
      ],
    },
  },
  // ─── Compliance ────────────────────────────────────────────────────────────
  {
    id: 'compliance',
    area: 'compliance',
    title: { en: 'Compliance Center: KVKK, ISO 27001, BİGR (evidence, never a certificate)', tr: 'Uyumluluk Merkezi: KVKK, ISO 27001, BİGR (kanıt, asla sertifika değil)' },
    routes: ['/compliance'],
    navKeys: ['nav.compliance'],
    keywords: {
      en: ['compliance', 'kvkk', 'iso 27001', 'bigr', 'evidence', 'audit', 'auditor', 'report', 'certificate', 'framework', 'hipaa', 'soc 2', 'pci', 'nist', 'glba', 'cmmc', 'regulation', 'legal basis', 'consent', 'insurance', 'cyber insurance', 'documentation'],
      tr: ['uyumluluk', 'kvkk', 'iso 27001', 'iso', 'bigr', 'kanıt', 'denetim', 'denetçi', 'rapor', 'sertifika', 'belge', 'çerçeve', 'mevzuat', 'hukuki dayanak', 'açık rıza', 'meşru menfaat', 'aydınlatma', 'sigorta', 'siber sigorta', 'idari tedbir', 'uyum kanıt paketi', 'dokümantasyon', 'kurul'],
    },
    audience: 'all',
    facts: {
      en: [
        'Compliance Center documents awareness training as evidence. Turkish interface: KVKK (Law 6698 — awareness training is an administrative measure in the KVKK Personal Data Security Guide), ISO/IEC 27001:2022 Annex A 6.3 (awareness, education and training), BİGR (public bodies and critical infrastructure). English interface: HIPAA, GLBA, NERC CIP, CMMC/DFARS, NY DFS Part 500, NIST CSF/SP 800-53, SOC 2, FTC Safeguards Rule, PCI DSS v4.0, SEC Cybersecurity Rules.',
        'Per framework: tabs All / Mandatory / Recommended / Industry-specific, a procedures checklist you tick as you complete items, Reporting Requirements, "Download Compliance Report" and "Download Compliance Evidence Pack" (print-ready HTML → PDF).',
        'PhishSim never claims to be "certified" or to certify you: the output is an evidence pack that SUPPORTS compliance and can be shown to auditors, management or a cyber-insurer; it is not a certificate, not an audit opinion and not legal advice.',
        'Legal basis in Türkiye: simulations process employee personal data, so they run under legitimate interest with information notice (aydınlatma) and proportionality — not explicit consent. Insurance-ready behaviour evidence (per-employee risk) is exported from AI → Human Risk.',
      ],
      tr: [
        'Uyumluluk Merkezi, farkındalık eğitimini kanıt olarak belgeler. Türkçe arayüzde: KVKK (6698 — çalışan farkındalık eğitimi, KVKK Kişisel Veri Güvenliği Rehberi\'nde bir idari tedbirdir), ISO/IEC 27001:2022 Ek A 6.3 (farkındalık, eğitim ve öğretim), BİGR (kamu kurumları ve kritik altyapı). İngilizce arayüzde: HIPAA, GLBA, NERC CIP, CMMC/DFARS, NY DFS Part 500, NIST CSF/SP 800-53, SOC 2, FTC Safeguards Rule, PCI DSS v4.0, SEC siber güvenlik kuralları.',
        'Her çerçevede: Tüm Çerçeveler / Zorunlu / Önerilen / Sektöre Özel sekmeleri, tamamladıkça işaretlediğiniz Uyumluluk Prosedürleri listesi, Raporlama Gereksinimleri, "Uyumluluk Raporunu İndir" ve "Uyum Kanıt Paketini İndir" (yazdırmaya hazır HTML → PDF).',
        'PhishSim hiçbir zaman "sertifikalı" olduğunu ya da sizi belgelendirdiğini iddia etmez: çıktı, uyumu DESTEKLEYEN ve denetçiye, yönetime ya da siber sigortacıya sunulabilen bir uyum kanıt paketidir; sertifika, denetim görüşü ya da hukuki danışmanlık değildir.',
        'Türkiye\'de hukuki dayanak: simülasyon çalışan kişisel verisi işlediğinden aydınlatma ve ölçülülükle yürütülen meşru menfaat esastır — açık rıza değil. Sigortaya hazır davranış kanıtı (çalışan bazlı risk) Yapay Zekâ → İnsan Riski ekranından dışa aktarılır.',
      ],
    },
  },
  // ─── AI screens ────────────────────────────────────────────────────────────
  {
    id: 'ai-autopilot',
    area: 'ai',
    title: { en: 'AI Autopilot: 2-step setup, posture, safety rails, kill switch, audit log', tr: 'Yapay Zekâ Otopilot: 2 adımlı kurulum, tempo, güvenlik sınırları, acil durdurma, denetim günlüğü' },
    routes: ['/ai', '/ai/autopilot'],
    navKeys: ['nav.ai', 'nav.aiAutopilot'],
    keywords: {
      en: ['autopilot', 'ai', 'automatic', 'autonomous', 'posture', 'gentle', 'standard', 'intensive', 'aggressive', 'rails', 'kill switch', 'pause', 'turn on', 'audit log', 'what the ai did', 'daily cap', 'weekly cap', 'cooldown', 'budget', 'hands-off', 'set and forget', 'options'],
      tr: ['otopilot', 'yapay zekâ', 'otomatik', 'otonom', 'tempo', 'yumuşak', 'standart', 'yoğun', 'güvenlik sınırı', 'acil durdurma', 'duraklat', 'aç', 'denetim günlüğü', 'ne yaptı', 'günlük sınır', 'haftalık sınır', 'bekleme süresi', 'maliyet sınırı', 'kendi kendine', 'seçenekler', 'kapat'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → AI Autopilot: one switch runs the whole program. Setup is 2 steps: (1) confirm your verified (enrolled) domain — if none, the screen links to Settings → Verified Domains; (2) pick a posture, then "Turn on Autopilot". Everything else starts with safe defaults.',
        'Postures: Gentle = max 5 simulations/day, 15/week, each employee at most once per 21 days; Standard = 20/day, 60/week, once per 14 days; Intensive = 50/day, 200/week, once per 7 days.',
        'When on: the Orchestrator plans and launches adaptive simulations for high-risk employees (daily + event-driven), micro-training is generated after clicks/submits, reported e-mails are converted into templates, risk scores recalculate after every event, and a baseline simulation runs if the org has no history.',
        'Always-on rails: consent gate (verified domains only), daily/weekly caps and per-employee cooldown, lookalike-only brand check on all generated content, no duplicate sends, a daily AI cost cap per workspace, and an explainable audit log ("What the AI did and why") listing every autonomous decision, including decisions NOT to act.',
        'Kill switch: "Pause Autopilot (emergency stop)" stops every autonomous action until you turn it on again; scores keep updating and plans are saved as suggestions. Options: vishing requires my approval before calling (default on), micro-training after click / after credential submit, auto-convert reported e-mails, Campaign Builder may launch immediately.',
      ],
      tr: [
        'Yapay Zekâ → Yapay Zekâ Otopilot: tek bir anahtar tüm programı yürütür. Kurulum 2 adımdır: (1) doğrulanmış (kayıtlı) alan adınızı onaylayın — yoksa ekran sizi Ayarlar → Doğrulanmış Alan Adları\'na yönlendirir; (2) temponuzu seçin, ardından "Otopilot\'u aç". Diğer her şey güvenli varsayılanlarla başlar.',
        'Tempolar: Yumuşak = günde en fazla 5, haftada 15 simülasyon, her çalışana en fazla 21 günde bir; Standart = günde 20, haftada 60, 14 günde bir; Yoğun = günde 50, haftada 200, 7 günde bir.',
        'Açıkken: Orkestratör yüksek riskli çalışanlara uyarlanabilir simülasyonları planlar ve başlatır (günlük + olay bazlı), tıklama/giriş sonrası mikro eğitim üretilir, bildirilen e-postalar şablona dönüştürülür, risk puanları her olaydan sonra yeniden hesaplanır ve geçmişi olmayan kurumda bir temel ölçüm simülasyonu çalışır.',
        'Her zaman açık güvenlik sınırları: onay kapısı (yalnızca doğrulanmış alan adları), günlük/haftalık sınırlar ve çalışan başına bekleme süresi, üretilen tüm içerikte yalnızca-taklit-marka denetimi, asla çift gönderim, çalışma alanı başına günlük yapay zekâ maliyet sınırı ve her otonom kararı — harekete geçmeme kararları dâhil — gerekçesiyle listeleyen açıklanabilir denetim günlüğü ("Yapay zekâ ne yaptı ve neden").',
        'Acil durdurma: "Otopilot\'u duraklat (acil durdurma)" siz yeniden açana kadar tüm otonom işlemleri durdurur; puanlar güncellenmeye devam eder, planlar öneri olarak kaydedilir. Seçenekler: sesli oltalama aramadan önce onayımı gerektirir (varsayılan açık), tıklamadan / kimlik bilgisi girişinden sonra mikro eğitim, bildirilen e-postaları otomatik şablona dönüştür, Kampanya Oluşturucu hemen başlatabilir.',
      ],
    },
  },
  {
    id: 'ai-builder',
    area: 'ai',
    title: { en: 'Campaign Builder: one sentence → complete lookalike campaign', tr: 'Kampanya Oluşturucu: tek cümle → eksiksiz taklit-marka kampanyası' },
    routes: ['/ai/campaign-builder'],
    navKeys: ['nav.aiBuilder'],
    keywords: {
      en: ['campaign builder', 'one sentence', 'describe', 'generate campaign', 'landing page', 'sms version', 'vishing script', 'launch now', 'schedule', 'draft', 'save as template', 'top risk', 'invented brand'],
      tr: ['kampanya oluşturucu', 'tek cümle', 'tarif et', 'kampanya üret', 'açılış sayfası', 'sms sürümü', 'sesli senaryo', 'şimdi başlat', 'zamanla', 'taslak', 'şablon olarak kaydet', 'en riskli', 'uydurulmuş marka', 'cümleyle'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → Campaign Builder: describe the simulation in ONE sentence (Turkish or English), optionally tick "Also write an SMS version" / "Also write a vishing script", click "Generate". The AI writes the e-mail and landing page under an invented lookalike brand; a result naming a real company is rejected and nothing is saved.',
        'Review tabs: E-mail (From / Subject), Landing page (sandboxed preview), Vishing script. Then "Convert to campaign": recipients = Top-risk employees (from live risk scores) or All enrolled employees; optional schedule; actions "Launch now", "Schedule campaign", "Create as draft", "Save as template".',
        'With Autopilot on, launches from here count toward today\'s cap and respect the cooldown. Recipients are always only active employees on verified domains; with none, the screen says to add employees under Targets first.',
      ],
      tr: [
        'Yapay Zekâ → Kampanya Oluşturucu: simülasyonu TEK cümleyle tarif edin (Türkçe ya da İngilizce), isterseniz "SMS sürümünü de yaz" / "Sesli oltalama senaryosunu da yaz" seçeneklerini işaretleyin, "Oluştur"a tıklayın. Yapay zekâ e-postayı ve açılış sayfasını uydurulmuş bir taklit markayla yazar; gerçek bir şirket adı içeren sonuç reddedilir ve hiçbir şey kaydedilmez.',
        'İnceleme sekmeleri: E-posta (Gönderen / Konu), Açılış sayfası (korumalı önizleme), Sesli oltalama senaryosu. Ardından "Kampanyaya dönüştürün": Kimler alacak = En yüksek riskli çalışanlar (canlı risk puanlarından) ya da Tüm kayıtlı çalışanlar; isteğe bağlı Zamanlama; işlemler "Şimdi başlat", "Kampanyayı zamanla", "Taslak olarak oluştur", "Şablon olarak kaydet".',
        'Otopilot açıkken buradan yapılan başlatmalar günlük sınıra sayılır ve bekleme süresine uyar. Alıcılar her zaman yalnızca doğrulanmış alan adlarındaki aktif çalışanlardır; hiç yoksa ekran önce Hedefler altında çalışan eklemenizi ister.',
      ],
    },
  },
  {
    id: 'ai-risk',
    area: 'ai',
    title: { en: 'Human Risk: 0–100 per employee, factors, insurance-ready evidence export', tr: 'İnsan Riski: çalışan başına 0–100 puan, etkenler, sigortaya hazır kanıt dışa aktarımı' },
    routes: ['/ai/risk'],
    navKeys: ['nav.aiRisk'],
    keywords: {
      en: ['human risk', 'risk score', 'risky employees', 'factors', 'click probability', 'recalculate', 'evidence export', 'insurance', 'top 20', 'risk band', 'high risk', 'per employee', 'who is most at risk'],
      tr: ['insan riski', 'risk puanı', 'riskli çalışan', 'etken', 'tıklama olasılığı', 'yeniden hesapla', 'kanıt dışa aktar', 'sigorta', 'en riskli %20', 'risk düzeyi', 'yüksek risk', 'çalışan bazlı', 'en riskli kim', 'puanlama'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → Human Risk: a live 0–100 risk score per employee, recalculated after every open / click / submit / report / training event, with the factors behind it (click rate, credential submit rate, report rate — protective, training gap, recent failure), an estimated click probability, last event and next simulation. Bands: High 70–100, Medium 40–69, Low 0–39.',
        'Controls: search, Department filter, risk-band filter, sort (risk / click probability / name / department), "Recalculate", and "Top-risk 20% auto-queued" — the top 20% feed the Orchestrator ("Re-queue top-risk 20%").',
        '"Export insurance-ready evidence": a bilingual record of measured behaviour and risk data, print-to-PDF. It documents your program — it is evidence, not a certification. Scores only exist after the first simulation; the empty state offers "Run Orchestrator now" or "Turn on Autopilot for a baseline".',
      ],
      tr: [
        'Yapay Zekâ → İnsan Riski: çalışan başına canlı 0–100 risk puanı; her açma / tıklama / giriş / bildirim / eğitim olayından sonra yeniden hesaplanır; arkasındaki etkenler (tıklama oranı, kimlik bilgisi girme oranı, bildirim oranı — koruyucu, eğitim açığı, yakın zamanlı hata), tahmini tıklama olasılığı, son olay ve sonraki simülasyon gösterilir. Düzeyler: Yüksek 70–100, Orta 40–69, Düşük 0–39.',
        'Kontroller: arama, Departman filtresi, risk düzeyi filtresi, sıralama (risk / tıklama olasılığı / ad / departman), "Yeniden hesapla" ve "En riskli %20 otomatik sırada" — en riskli %20 Orkestratör\'ü besler ("En riskli %20\'yi yeniden sıraya al").',
        '"Sigortaya hazır kanıt dışa aktar": ölçülen davranışın ve risk verisinin iki dilli kaydı, PDF\'e yazdırılabilir. Programınızı belgeler — kanıttır, sertifika değildir. Puanlar ilk simülasyondan sonra oluşur; boş ekranda "Orkestratör\'ü şimdi çalıştır" ya da "Temel ölçüm için Otopilot\'u aç" seçenekleri vardır.',
      ],
    },
  },
  {
    id: 'ai-orchestrator',
    area: 'ai',
    title: { en: 'Adaptive Orchestrator: next simulation per high-risk employee', tr: 'Uyarlanabilir Orkestratör: yüksek riskli her çalışan için sonraki simülasyon' },
    routes: ['/ai/orchestrator'],
    navKeys: ['nav.aiOrchestrator'],
    keywords: {
      en: ['orchestrator', 'adaptive', 'next simulation', 'run now', 'plan', 'queue', 'auto-execute', 'deferred', 'daily run', 'channel', 'difficulty', 'why', 'awaiting approval'],
      tr: ['orkestratör', 'uyarlanabilir', 'sonraki simülasyon', 'şimdi çalıştır', 'plan', 'sıra', 'otomatik yürüt', 'ertelendi', 'günlük çalışma', 'kanal', 'zorluk', 'neden', 'onay bekliyor', 'kime ne zaman'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → Adaptive Orchestrator decides the next simulation for each high-risk employee — type, difficulty and channel (e-mail / SMS / voice) — and shows why. It runs daily and reacts to events; "Run now" plans (and, with Autopilot on, launches) immediately.',
        'Screen: "Upcoming adaptive simulations" (employee, risk at plan time, next simulation, why, when, status: Planned / Enqueued / Launching / Launched / Awaiting approval / Skipped), "Auto-execute plans" toggle (on = launched on the daily run through the same consent-gated path as the admin Launch button; off = suggestions only), "Recent runs and decisions", counters Launched / Awaiting approval.',
        'Vishing plans are prepared (script + synthetic voice) and wait for your approval under Vishing. The Orchestrator recommends the SMS channel for mid-risk employees, but an autonomous run still delivers that lure by e-mail (honest downgrade — no autonomous SMS rail yet); real SMS goes out through the org\'s configured gateway (Settings → SMS). The run toast reports new plans, launched, and deferred-by-rails counts.',
      ],
      tr: [
        'Yapay Zekâ → Uyarlanabilir Orkestratör, yüksek riskli her çalışan için bir sonraki simülasyona — tür, zorluk ve kanal (e-posta / SMS / sesli) — karar verir ve nedenini gösterir. Günlük çalışır, olaylara anında tepki verir; "Şimdi çalıştır" hemen planlar (Otopilot açıksa başlatır).',
        'Ekran: "Yaklaşan uyarlanabilir simülasyonlar" (çalışan, plan anındaki risk, sonraki simülasyon, neden, ne zaman, sonuç: Planlandı / Sıraya alındı / Başlatılıyor / Başlatıldı / Onay bekliyor / Atlandı), "Planları otomatik yürüt" anahtarı (açık = günlük çalışmada yöneticinin Başlat düğmesiyle aynı onay kapılı yoldan başlatılır; kapalı = yalnızca öneri), "Son çalışmalar ve kararlar", Başlatıldı / Onay bekliyor sayaçları.',
        'Sesli arama planları hazırlanır (senaryo + sentetik ses) ve Sesli Oltalama ekranında onayınızı bekler. Orkestratör orta riskli çalışanlara SMS kanalını önerir, ancak kendi başına çalışırken o yemi yine e-posta ile iletir (dürüst geri düşüş — henüz otonom SMS hattı yok); gerçek SMS, kuruluşun yapılandırdığı ağ geçidinden (Ayarlar → SMS) gönderilir. Çalışma sonucu bildirimi yeni plan, başlatılan ve güvenlik sınırları nedeniyle ertelenen sayılarını verir.',
      ],
    },
  },
  {
    id: 'ai-micro-training',
    area: 'ai',
    title: { en: 'Instant Micro-Training: 60–90 s personalized lesson after a click', tr: 'Anında Mikro Eğitim: tıklama sonrası 60–90 saniyelik kişiye özel ders' },
    routes: ['/ai/micro-training'],
    navKeys: ['nav.aiMicroTraining'],
    keywords: {
      en: ['micro-training', 'micro training', 'instant', 'after click', 'missed cues', 'module generated', 'completion rate', 'auto-trigger', 'personalized lesson', 'coaching'],
      tr: ['mikro eğitim', 'anında', 'tıklama sonrası', 'kaçırdığı ipuçları', 'üretilen modül', 'tamamlanma oranı', 'otomatik tetikleme', 'kişiye özel ders', 'koçluk', 'kısa eğitim'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → Micro-Training: seconds after an employee clicks a simulated link or submits credentials, the AI generates a 60–90 s module in the campaign\'s language about the exact cues they missed, shown on the landing page they reach after the click (Autopilot on).',
        'Screen: Generated modules (employee, trigger: Clicked link / Submitted credentials, module, created, status Delivered / Reviewed), stats (modules generated, marked reviewed, completion rate), "Preview" with "Missed cues", and Auto-trigger settings (after click / after credential submit) — active while Autopilot is on. With Autopilot paused employees still see the standard lesson page.',
      ],
      tr: [
        'Yapay Zekâ → Mikro Eğitim: bir çalışan simüle bağlantıya tıkladıktan ya da kimlik bilgisi girdikten saniyeler sonra yapay zekâ, kampanyanın dilinde, tam olarak kaçırdığı ipuçlarını anlatan 60–90 saniyelik bir modül üretir ve tıklama sonrası ulaştığı açılış sayfasında gösterir (Otopilot açıkken).',
        'Ekran: Üretilen modüller (çalışan, tetikleyici: Bağlantıya tıkladı / Kimlik bilgisi girdi, modül, oluşturulma, durum İletildi / İncelendi), istatistikler (üretilen modül, incelendi olarak işaretlenen, tamamlanma oranı), "Kaçırdığı ipuçları" ile "Önizle" ve Otomatik tetikleme ayarları (tıklamadan sonra / kimlik bilgisi girişinden sonra) — Otopilot açıkken etkindir. Otopilot duraklatıldığında çalışanlar standart ders sayfasını görmeye devam eder.',
      ],
    },
  },
  {
    id: 'ai-report-to-sim',
    area: 'ai',
    title: { en: 'Report-to-Simulation: reported e-mails become lookalike templates', tr: 'Rapordan Simülasyon: bildirilen e-postalar taklit şablonlara dönüşür' },
    routes: ['/ai/report-to-sim'],
    navKeys: ['nav.aiReportToSim'],
    keywords: {
      en: ['report-to-simulation', 'reported email', 'suspicious email', 'paste email', 'analyze', 'tactics', 'ttp', 'threat intel', 'tags', 'convert', 'build campaign', 'real phishing', 'report phishing'],
      tr: ['rapordan simülasyon', 'bildirilen e-posta', 'şüpheli e-posta', 'e-posta yapıştır', 'analiz', 'taktik', 'ttp', 'tehdit istihbaratı', 'etiket', 'dönüştür', 'kampanya oluştur', 'gerçek oltalama', 'oltalama bildir', 'ihbar'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → Report-to-Simulation: paste a reported e-mail (Subject, Sender, Body — remove personal data you do not want analysed) → "Analyze and generate". The AI extracts attack tactics and threat-intel tags and generates a new simulation template that rebuilds the same pattern under an invented lookalike brand — the real brand is never reproduced.',
        'List "Reported e-mails → templates" with status Extracted / Template generated / Converted, confidence, "Impersonated: …", then "Convert to simulation template" (accepted → appears under Templates) or "Build campaign". With Autopilot on, non-simulation reports from employees (the Report control) are converted automatically. Generated templates stay private to your workspace.',
      ],
      tr: [
        'Yapay Zekâ → Rapordan Simülasyon: bildirilen bir e-postayı yapıştırın (Konu, Gönderen, Gövde — analiz edilmesini istemediğiniz kişisel verileri çıkarın) → "Analiz et ve üret". Yapay zekâ saldırı taktiklerini ve tehdit istihbaratı etiketlerini çıkarır, aynı kalıbı uydurulmuş bir taklit markayla yeniden kuran yeni bir simülasyon şablonu üretir — gerçek marka asla yeniden üretilmez.',
        '"Bildirilen e-postalar → şablonlar" listesi: durum Çıkarıldı / Şablon üretildi / Dönüştürüldü, güven yüzdesi, "Taklit edilen: …"; ardından "Simülasyon şablonuna dönüştür" (kabul edilir → Şablonlar altında görünür) ya da "Kampanya oluştur". Otopilot açıkken çalışanların Bildir ile gönderdiği simülasyon dışı raporlar otomatik dönüştürülür. Üretilen şablonlar çalışma alanınıza özeldir.',
      ],
    },
  },
  {
    id: 'ai-vishing',
    area: 'ai',
    title: { en: 'Vishing: synthetic generic voice, human approval gate', tr: 'Sesli Oltalama: jenerik sentetik ses, insan onay kapısı' },
    routes: ['/ai/vishing'],
    navKeys: ['nav.aiVishing'],
    keywords: {
      en: ['vishing', 'voice', 'phone', 'call', 'script', 'synthesize', 'audio', 'approve', 'reject', 'approval gate', 'clone', 'deepfake', 'caller persona'],
      tr: ['sesli oltalama', 'vishing', 'ses', 'telefon', 'arama', 'senaryo', 'sentezle', 'ses önizleme', 'onayla', 'reddet', 'onay kapısı', 'klon', 'deepfake', 'arayan kişiliği', 'sesli arama'],
    },
    audience: 'all',
    facts: {
      en: [
        'AI → Vishing: pick an enrolled employee (only active employees on verified domains are listed), describe the scenario in a sentence → "Generate script and voice": the AI writes the script, a generic synthetic voice is synthesized, you get an audio preview, then the approval gate: "Approve" / "Reject" (who decided is recorded). Statuses: Draft, Script ready, Audio ready, Awaiting approval, Approved, Rejected, Failed.',
        'Rules: no real person\'s voice or face is ever cloned (no deepfake); the caller persona is a lookalike, real brands are rejected; with Autopilot on, vishing is prepared for high-risk employees but never placed without admin approval (default on). There is no phone-dialling infrastructure yet: "Approved" means the asset is released for your authorized internal training call. No video.',
      ],
      tr: [
        'Yapay Zekâ → Sesli Oltalama: kayıtlı bir çalışan seçin (yalnızca doğrulanmış alan adlarındaki aktif çalışanlar listelenir), senaryoyu bir cümleyle tarif edin → "Senaryo ve ses üret": yapay zekâ senaryoyu yazar, jenerik sentetik ses sentezlenir, ses önizlemesi dinlersiniz, ardından onay kapısı: "Onayla" / "Reddet" (kimin karar verdiği kaydedilir). Durumlar: Taslak, Senaryo hazır, Ses hazır, Onay bekliyor, Onaylandı, Reddedildi, Başarısız.',
        'Kurallar: gerçek bir kişinin sesi ya da yüzü asla klonlanmaz (deepfake yok); arayan kişiliği taklittir, gerçek markalar reddedilir; Otopilot açıkken sesli oltalama yüksek riskli çalışanlar için hazırlanır ama yönetici onayı olmadan asla arama yapılmaz (varsayılan açık). Telefon çevirme altyapısı henüz yok: "Onaylandı", ses varlığının yetkili iç eğitim aramanız için kullanıma açıldığı anlamına gelir. Video yoktur.',
      ],
    },
  },
  // ─── Settings ──────────────────────────────────────────────────────────────
  {
    id: 'settings',
    area: 'settings',
    title: { en: 'Settings: General, Members (invites), Features, Domains, Billing', tr: 'Ayarlar: Genel, Üyeler (davetler), Özellikler, Alan Adları, Faturalandırma' },
    routes: ['/settings', '/invite/:token'],
    navKeys: ['nav.settings'],
    keywords: {
      en: ['settings', 'organization settings', 'org name', 'members', 'invite', 'team', 'colleague', 'admin', 'member role', 'remove member', 'pending invites', 'copy link', 'features', 'toggle', 'billing', 'subscription', 'manage subscription'],
      tr: ['ayarlar', 'kuruluş ayarları', 'kuruluş adı', 'üyeler', 'davet', 'ekip', 'meslektaş', 'arkadaş', 'yönetici', 'üye rolü', 'üye kaldır', 'bekleyen davet', 'bağlantıyı kopyala', 'özellikler', 'anahtar', 'faturalandırma', 'abonelik', 'aboneliği yönet', 'yetki'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings tabs: General (Organization Name, Organization ID, created date, "Save Changes"), Members, Features, Domains, Billing.',
        'Members → "Invite Member": enter the colleague\'s e-mail and a role — Member (can view campaigns and results) or Admin (full access to all settings) → "Create Invite Link". Share the link (it expires after 7 days; anyone with it can join); it is also listed under "Pending Invites" with "Copy Link". The colleague signs in and accepts on the invite page. Admins can change roles and remove members.',
        'Features: "Gamification & Leaderboards" (off by default) and "Security Awareness Training" (on by default). Domains: Verified Domains + the Inbox delivery (allowlisting) wizard. Billing: "Subscription Plans" with Monthly / Annual toggle, "Start Free Trial" and "Manage current subscription".',
      ],
      tr: [
        'Ayarlar sekmeleri: Genel (Kuruluş Adı, Kuruluş Kimliği, oluşturulma tarihi, "Değişiklikleri Kaydet"), Üyeler, Özellikler, Alan Adları, Faturalandırma.',
        'Üyeler → "Üye Davet Et": meslektaşınızın e-postasını ve rolünü girin — Üye (kampanyaları ve sonuçları görüntüleyebilir) ya da Yönetici (tüm ayarlara tam erişim) → "Davet Bağlantısı Oluştur". Bağlantıyı paylaşın (7 gün sonra süresi dolar; bağlantıya sahip herkes katılabilir); "Bekleyen Davetler" altında "Bağlantıyı Kopyala" ile de erişilir. Meslektaşınız giriş yapar ve davet sayfasında kabul eder. Yöneticiler rol değiştirebilir ve üye kaldırabilir.',
        'Özellikler: "Oyunlaştırma ve Lider Tabloları" (varsayılan kapalı) ve "Güvenlik Farkındalığı Eğitimi" (varsayılan açık). Alan Adları: Verified Domains + gelen kutusu izin listesi sihirbazı. Faturalandırma: Aylık / Yıllık anahtarıyla "Abonelik Planları", "Ücretsiz Denemeyi Başlat" ve "Mevcut aboneliği yönet".',
      ],
    },
  },
  // ─── Language ──────────────────────────────────────────────────────────────
  {
    id: 'language',
    area: 'language',
    title: { en: 'Changing the language (EN/TR) — saved to your account', tr: 'Dil değiştirme (EN/TR) — hesabınıza kaydedilir' },
    routes: ['/', '/tr'],
    navKeys: [],
    keywords: {
      en: ['language', 'turkish', 'english', 'switch language', 'change language', 'locale', 'translation', 'en/tr', 'toggle'],
      tr: ['dil', 'türkçe', 'ingilizce', 'dil değiştir', 'dili değiştir', 'dil seçimi', 'çeviri', 'en/tr', 'anahtar', 'arayüz dili'],
    },
    audience: 'all',
    facts: {
      en: [
        'The EN / TR toggle sits top-right in the header of every app page. Your choice is saved to your account and follows you across devices and browsers; the whole interface, Mia\'s replies and Mia\'s voice follow it.',
        'The public site opens in Turkish at /tr and in English at /. The language of a simulation e-mail is separate: pick it per campaign (Language field in the campaign wizard, or the Campaign Builder sentence language).',
      ],
      tr: [
        'EN / TR dil anahtarı her uygulama sayfasının sağ üst köşesindedir. Seçiminiz hesabınıza kaydedilir ve cihazlar ile tarayıcılar arasında sizi takip eder; arayüzün tamamı, Mia\'nın yanıtları ve Mia\'nın sesi buna uyar.',
        'Herkese açık site /tr adresiyle Türkçe, / adresiyle İngilizce açılır. Simülasyon e-postasının dili ayrıdır: kampanya başına seçilir (kampanya sihirbazındaki Dil alanı ya da Kampanya Oluşturucu\'da yazdığınız cümlenin dili).',
      ],
    },
  },
  // ─── Mia ───────────────────────────────────────────────────────────────────
  {
    id: 'mia',
    area: 'mia',
    title: { en: 'Mia: what she is, voice on/off, push-to-talk, feedback, reaching a human', tr: 'Mia: ne yapar, ses açma/kapama, bas-konuş, geri bildirim, bir insana ulaşma' },
    routes: [],
    navKeys: [],
    keywords: {
      en: ['mia', 'assistant', 'voice', 'mute', 'unmute', 'speak', 'talk', 'microphone', 'push to talk', 'hold to talk', 'feedback', 'suggestion', 'human', 'support', 'contact', 'sales', 'help', 'who are you', 'bug'],
      tr: ['mia', 'asistan', 'ses', 'sessiz', 'sustur', 'konuş', 'mikrofon', 'bas konuş', 'basılı tut', 'geri bildirim', 'öneri', 'insan', 'destek', 'iletişim', 'satış', 'yardım', 'sen kimsin', 'hata', 'yetkili', 'telefon numarası'],
    },
    audience: 'all',
    facts: {
      en: [
        'Mia is the in-app guide on every screen (bottom-right): product how-to, awareness questions, logging product feedback, and flagging a request to Kaan (the founder) by e-mail — the only in-app support channel. Direct e-mail: sales@phishsimai.com. There is no phone line, live human chat, ticket system or help centre.',
        'Voice: Mia speaks her replies by default. Tap the speaker control to mute ("Voice on — tap to mute" / "Voice off — tap to unmute"; remembered on this browser). Each reply has a play / stop button. Hold the round Mia button to talk (push-to-talk; speech recognition in the interface language); click it to open the panel.',
      ],
      tr: [
        'Mia her ekranın sağ altındaki uygulama içi rehberdir: ürün kullanımı, farkındalık soruları, ürün geri bildirimi kaydı ve bir talebi kurucu Kaan\'a e-postayla iletme — uygulama içindeki tek destek kanalıdır. Doğrudan e-posta: sales@phishsimai.com. Telefon hattı, canlı insan sohbeti, destek bileti sistemi ya da yardım merkezi yoktur.',
        'Ses: Mia yanıtlarını varsayılan olarak seslendirir. Hoparlör kontrolüne dokunarak susturun ("Ses açık — susturmak için dokunun" / "Ses kapalı — açmak için dokunun"; bu tarayıcıda hatırlanır). Her yanıtın yanında seslendir / durdur düğmesi vardır. Yuvarlak Mia düğmesini basılı tutarak konuşun (bas-konuş; konuşma tanıma arayüz dilindedir); tıklayınca panel açılır.',
      ],
    },
  },
  // ─── Trial & billing ───────────────────────────────────────────────────────
  {
    id: 'trial-billing',
    area: 'billing',
    title: { en: 'Trial, subscription and pricing policy (no price numbers quoted)', tr: 'Deneme, abonelik ve fiyat politikası (fiyat rakamı verilmez)' },
    routes: ['/pricing'],
    navKeys: [],
    keywords: {
      en: ['price', 'pricing', 'cost', 'how much', 'plan', 'tier', 'subscription', 'trial', 'trial ends', 'after trial', 'upgrade', 'cancel', 'credit card', 'annual', 'monthly', 'invoice', 'payment', 'discount', 'free', 'seats', 'users', 'limit'],
      tr: ['fiyat', 'ücret', 'ne kadar', 'kaç para', 'maliyet', 'plan', 'kademe', 'paket', 'abonelik', 'deneme', 'deneme bitince', 'deneme süresi', 'yükselt', 'iptal', 'kredi kartı', 'yıllık', 'aylık', 'fatura', 'ödeme', 'indirim', 'ücretsiz', 'kullanıcı sayısı', 'lisans', 'sınır', 'satın al'],
    },
    audience: 'all',
    facts: {
      en: [
        'Policy: 30-day free trial with full access, no credit card, cancel anytime. Tiers are sized by users: 50 / 100 / 250 users, and a custom offer above 250. Billing is monthly or annual — annual equals 10 months (2 months free). Prices are in USD.',
        'Do NOT quote any price number — prices are being finalized. Point to the pricing section of the website (Pricing) and to Settings → Billing; for a custom quote, e-mail sales@phishsimai.com.',
        'After the trial, without a subscription the organization drops to free limits: 1 campaign, 10 targets, 1 custom template, no scheduling, no analytics export, no compliance evidence packs — an "Upgrade" dialog appears when a limit is hit. The trial banner shows days remaining.',
      ],
      tr: [
        'Politika: 30 gün ücretsiz deneme, tam erişim, kredi kartı gerekmez, istediğiniz zaman iptal. Kademeler kullanıcı sayısına göredir: 50 / 100 / 250 kullanıcı ve 250 üstü için özel teklif. Aylık ya da yıllık faturalandırma — yıllık 10 aylık fiyata eşittir (2 ay hediye). Fiyatlar USD cinsindendir.',
        'Hiçbir fiyat rakamı VERMEYİN — fiyatlar netleştirilme aşamasındadır. Web sitesindeki fiyatlandırma bölümüne ve Ayarlar → Faturalandırma sekmesine yönlendirin; özel teklif için sales@phishsimai.com adresine e-posta göndermelerini söyleyin.',
        'Deneme bitince abonelik yoksa kuruluş ücretsiz sınırlara iner: 1 kampanya, 10 hedef, 1 özel şablon; zamanlama, analitik dışa aktarma ve uyum kanıt paketleri kapalı — bir sınıra ulaşıldığında "Yükselt" penceresi açılır. Deneme şeridi kalan günü gösterir.',
      ],
    },
  },
  // ─── Security & consent model ──────────────────────────────────────────────
  {
    id: 'security-consent',
    area: 'security',
    title: { en: 'Security and consent model', tr: 'Güvenlik ve onay modeli' },
    routes: ['/privacy', '/terms'],
    navKeys: [],
    keywords: {
      en: ['security', 'safe', 'consent', 'privacy', 'data', 'password stored', 'credentials', 'malware', 'legal', 'ethical', 'real brand', 'lookalike', 'gdpr', 'terms', 'privacy policy', 'is it safe', 'employee data'],
      tr: ['güvenlik', 'güvenli mi', 'onay', 'gizlilik', 'veri', 'parola saklanıyor mu', 'kimlik bilgisi', 'zararlı yazılım', 'hukuki', 'etik', 'gerçek marka', 'taklit', 'kvkk', 'şartlar', 'gizlilik politikası', 'çalışan verisi', 'yasal mı'],
    },
    audience: 'all',
    facts: {
      en: [
        'Always on: simulations go only to verified (enrolled) domains — enforced by a database trigger; recipient verification; simulation-only (no real malware or payload); real credentials are never read or stored (only "a submission happened"); every generated e-mail, page, SMS and script passes a lookalike-only brand check; all channels (e-mail, SMS, voice) pass the same consent gates; vishing needs human approval; no real person is ever cloned.',
        'Privacy Policy and Terms of Service are linked from the public site (/privacy, /terms). Awareness training in Türkiye is run as an administrative measure under KVKK (legitimate interest + information notice + proportionality).',
      ],
      tr: [
        'Her zaman açık: simülasyonlar yalnızca doğrulanmış (kayıtlı) alan adlarına gider — veritabanı tetikleyicisiyle zorlanır; alıcı doğrulama; simülasyon-yalnız (gerçek zararlı yazılım veya yük yok); gerçek kimlik bilgileri asla okunmaz ve saklanmaz (yalnızca "bir giriş gerçekleşti" kaydı); üretilen her e-posta, sayfa, SMS ve senaryo yalnızca-taklit-marka denetiminden geçer; tüm kanallar (e-posta, SMS, sesli) aynı onay kapılarından geçer; sesli oltalama insan onayı gerektirir; gerçek bir kişi asla klonlanmaz.',
        'Gizlilik Politikası ve Kullanım Şartları herkese açık sitenin alt bilgisinde bağlantılıdır. Türkiye\'de farkındalık eğitimi KVKK kapsamında idari tedbir olarak yürütülür (meşru menfaat + aydınlatma + ölçülülük).',
      ],
    },
  },
  // ─── MSP / MSSP ────────────────────────────────────────────────────────────
  {
    id: 'msp-portal',
    area: 'msp',
    title: { en: 'MSP Portal: register as a partner, provision client tenants, manage status', tr: 'MSP Portalı: iş ortağı kaydı, müşteri kiracısı hazırlama, durum yönetimi' },
    routes: ['/msp'],
    navKeys: ['nav.mspPortal'],
    keywords: {
      en: ['msp', 'mssp', 'partner', 'portal', 'client', 'customer', 'tenant', 'multi-tenant', 'provision', 'onboard client', 'customer limit', 'suspend', 'activate', 'manage customer', 'managed customer', 'return to msp', 'become partner', 'register msp', 'client admin', 'admin email', 'invitation email', 'client access', 'client login'],
      tr: ['msp', 'mssp', 'iş ortağı', 'portal', 'müşteri', 'kiracı', 'çok kiracılı', 'müşteri hazırla', 'müşteri ekle', 'müşteri limiti', 'askıya al', 'aktif yap', 'müşteri yönet', 'yönetilen müşteri', 'msp portalına dön', 'iş ortağı ol', 'msp kaydı', 'bayi', 'hizmet sağlayıcı', 'müşteri yöneticisi', 'yönetici e-postası', 'davet e-postası', 'müşteriye erişim', 'müşteri girişi'],
    },
    audience: 'mssp',
    facts: {
      en: [
        'MSP Portal (/msp): "Become a PhishSim AI Partner" → Register your MSP account (Company Name, Contact E-mail, optional Phone and Website) → "Register as MSP Partner". After that a "MSP Portal" item (badge MSP) appears at the bottom of the sidebar — only registered partners see it.',
        'Portal: KPIs (Total Customers, Active, Suspended, Customer Limit — 10 client organizations by default) and tabs Overview, Customers, Template Library, White-Label, Integrations, Activity Log. Overview is the cross-client roll-up (see cross-client reporting). On the Customers tab, each client has a "Branding" button to set that client\'s own white-label logo/name/colour (see White-Label).',
        '"Provision Customer": Organization Name, URL Slug (lowercase, no spaces), Admin E-mail, Plan (Starter — up to 50 employees / Professional — up to 500 / Enterprise — unlimited), optional Notes. This creates the client\'s own organization linked to your partner account, and an invitation e-mail is sent automatically to the Admin E-mail — the client admin opens the link, signs in (or registers) and joins the workspace as an administrator (link valid 7 days). Your own partner account is NOT added as a member automatically; if you need to work inside the client workspace, have the client admin invite you from Settings → Members.',
        'Per customer: Set Active / Suspend / Set Pending, and "Manage" — it opens a "Managing customer: <name>" banner with "Return to MSP Portal". Your own campaigns run in your own organization; to work inside a client workspace your account must be a member of that organization (then "Switch Organization" appears in the sidebar).',
      ],
      tr: [
        'MSP Portalı: "PhishSim AI İş Ortağı Olun" → MSP Hesabınızı Kaydedin (Şirket Adı, İletişim E-postası, isteğe bağlı Telefon ve Web Sitesi) → "MSP İş Ortağı Olarak Kaydol". Ardından sol menünün altında "MSP Portalı" (MSP rozetli) görünür — yalnızca kayıtlı iş ortakları görür.',
        'Portal: KPI\'lar (Toplam Müşteri, Aktif, Askıya Alınan, Müşteri Limiti — varsayılan 10 müşteri kuruluşu) ve sekmeler Genel Bakış, Müşteriler, Şablon Kütüphanesi, Markaya Özel, Entegrasyonlar, Etkinlik Günlüğü. Genel Bakış, müşteriler-arası özet ekranıdır (müşteriler arası raporlamaya bakın). Müşteriler sekmesinde her müşterinin "Marka" düğmesi vardır; o müşteriye özel beyaz etiket logosu/adı/rengi buradan ayarlanır (Markaya Özel\'e bakın).',
        '"Müşteri Hazırla": Kuruluş Adı, URL Kısa Adı (küçük harf, boşluksuz), Yönetici E-postası, Plan (Başlangıç — 50 çalışana kadar / Profesyonel — 500 çalışana kadar / Kurumsal — sınırsız), isteğe bağlı Notlar. Bu, müşterinin kendi kuruluşunu oluşturur ve iş ortağı hesabınıza bağlar; Yönetici E-postasına davet e-postası otomatik olarak gönderilir — müşteri yöneticisi bağlantıyı açar, giriş yapar (ya da kaydolur) ve çalışma alanına yönetici olarak katılır (bağlantı 7 gün geçerlidir). Kendi iş ortağı hesabınız otomatik olarak üye YAPILMAZ; müşteri çalışma alanının içinde çalışmanız gerekiyorsa müşteri yöneticisinden Ayarlar → Üyeler üzerinden sizi davet etmesini isteyin.',
        'Müşteri başına: Aktif Yap / Askıya Al / Beklemeye Al ve "Yönet" — "Yönetilen müşteri: <ad>" şeridi açılır, "MSP Portalına dön" ile çıkılır. Kendi kampanyalarınız kendi kuruluşunuzda çalışır; bir müşteri çalışma alanının içinde çalışmak için hesabınızın o kuruluşa üye olması gerekir (o zaman sol menüde "Switch Organization" görünür).',
      ],
    },
  },
  {
    id: 'msp-whitelabel',
    area: 'msp',
    title: { en: 'White-label branding', tr: 'Markaya özel (beyaz etiket) markalama' },
    routes: ['/msp'],
    navKeys: ['nav.mspPortal'],
    keywords: {
      en: ['white-label', 'white label', 'branding', 'brand name', 'logo', 'color', 'custom domain', 'support email', 'your brand', 'rebrand'],
      tr: ['beyaz etiket', 'markaya özel', 'markalama', 'marka adı', 'logo', 'renk', 'özel alan adı', 'destek e-postası', 'kendi markam', 'kendi markanız', 'markamla'],
    },
    audience: 'mssp',
    facts: {
      en: [
        'MSP Portal → White-Label tab → "Brand Identity": Brand Name (shown in the portal title instead of "PhishSim AI"), Logo URL (a PNG/JPG shown on reports, certificates and the app shell — leave blank for a text brand), Primary Brand Color, Support E-mail, Custom Domain (e.g. phishing.yourcompany.com — after entering it, contact us for the DNS setup), a live "White-Label Preview", then "Save Branding". This is your partner-wide brand.',
        'PER-CLIENT branding: on the Customers tab each client has a "Branding" button — set that one client\'s own Brand Name, Logo URL and colour. That brand is what appears on the client\'s Insurance Readiness Pack and training/completion certificates, and in the app shell while you are managing that client. Resolution order: the client\'s own brand → your partner brand → "PhishSim AI". Only the brand changes; every factual number on a report or certificate stays the same.',
      ],
      tr: [
        'MSP Portalı → Markaya Özel sekmesi → "Marka Kimliği": Marka Adı (portal başlığında "PhishSim AI" yerine görüntülenir), Logo URL\'si (raporlarda, sertifikalarda ve uygulama arayüzünde görünen PNG/JPG — metin markası için boş bırakın), Birincil Marka Rengi, Destek E-postası, Özel Alan Adı (örn. oltalama.sirketiniz.com — girdikten sonra DNS ayarları için bizimle iletişime geçin), canlı "Markaya Özel Önizleme", ardından "Markalamayı Kaydet". Bu, tüm iş ortağınızı kapsayan markanızdır.',
        'MÜŞTERİYE ÖZEL marka: Müşteriler sekmesinde her müşterinin "Marka" düğmesi vardır — o tek müşterinin kendi Marka Adını, Logo URL\'sini ve rengini ayarlayın. Bu marka, o müşterinin Sigorta Hazırlık Paketi\'nde ve eğitim/başarı sertifikalarında ve o müşteriyi yönetirken uygulama arayüzünde görünür. Öncelik sırası: müşterinin kendi markası → iş ortağı markanız → "PhishSim AI". Yalnızca marka değişir; rapor veya sertifikadaki her gerçek sayı aynı kalır.',
      ],
    },
  },
  {
    id: 'msp-templates',
    area: 'msp',
    title: { en: 'MSP Template Library: private templates pushed to client orgs', tr: 'MSP Şablon Kütüphanesi: müşteri kuruluşlarına gönderilen özel şablonlar' },
    routes: ['/msp'],
    navKeys: ['nav.mspPortal'],
    keywords: {
      en: ['msp template', 'push template', 'push to all', 'private template', 'template library', 'all customers', 'distribute'],
      tr: ['msp şablonu', 'şablon gönder', 'tümüne gönder', 'özel şablon', 'şablon kütüphanesi', 'tüm müşteriler', 'dağıt', 'müşterilere şablon'],
    },
    audience: 'mssp',
    facts: {
      en: [
        'MSP Portal → Template Library: private templates visible only to you. "New MSP Template": Template Name, E-mail Subject Line, attack type, optional Industry, Tags, HTML body with live preview → "Save MSP Template". "Push to All (n)" copies a template into every client organization; the push is logged in the Activity Log.',
      ],
      tr: [
        'MSP Portalı → Şablon Kütüphanesi: yalnızca size görünen özel şablonlar. "Yeni MSP Şablonu": Şablon Adı, E-posta Konu Satırı, saldırı türü, isteğe bağlı Sektör, Etiketler, canlı önizlemeli HTML gövde → "MSP Şablonunu Kaydet". "Tümüne Gönder (n)" şablonu tüm müşteri kuruluşlarına kopyalar; gönderim Etkinlik Günlüğü\'ne kaydedilir.',
      ],
    },
  },
  {
    id: 'msp-psa',
    area: 'msp',
    title: { en: 'PSA integrations: ConnectWise Manage and Halo PSA', tr: 'PSA entegrasyonları: ConnectWise Manage ve Halo PSA' },
    routes: ['/msp'],
    navKeys: ['nav.mspPortal'],
    keywords: {
      en: ['psa', 'connectwise', 'halo', 'ticket', 'integration', 'api key', 'service board', 'company mapping', 'test connection', 'client id', 'client secret', 'ticketing'],
      tr: ['psa', 'connectwise', 'halo', 'bilet', 'ticket', 'entegrasyon', 'api anahtarı', 'service board', 'şirket eşleme', 'bağlantıyı test et', 'client id', 'client secret', 'çağrı kaydı', 'talep'],
    },
    audience: 'mssp',
    facts: {
      en: [
        'MSP Portal → Integrations: ConnectWise Manage (API base URL, CW Company ID, Service Board ID, optional Priority ID and Ticket Type, Public Key, Private Key, Client ID, Enabled toggle) and Halo PSA (Halo base URL, optional Ticket Type ID and Team ID, Client ID, Client Secret, Enabled). Saved credentials show as "•••• stored"; a test-connection action verifies them.',
        'After credentials are stored, the "Company mapping (PhishSim org ↔ ConnectWise company / Halo client)" table appears: pick a client org, load the PSA companies and map it. A client\'s reports create tickets ONLY after its org is mapped. Connections are scoped to your partner tenant.',
      ],
      tr: [
        'MSP Portalı → Entegrasyonlar: ConnectWise Manage (API base URL, CW Company ID, Service Board ID, isteğe bağlı Priority ID ve Ticket Type, Public Key, Private Key, Client ID, etkin anahtarı) ve Halo PSA (Halo base URL, isteğe bağlı Ticket Type ID ve Team ID, Client ID, Client Secret, etkin). Kaydedilen kimlik bilgileri "•••• stored" olarak görünür; bağlantı testi işlemi doğrular.',
        'Kimlik bilgileri kaydedildikten sonra "Company mapping (PhishSim org ↔ ConnectWise company / Halo client)" tablosu görünür: müşteri kuruluşunu seçin, PSA şirketlerini yükleyin ve eşleyin. Bir müşterinin bildirimleri YALNIZCA kuruluşu eşlendikten sonra bilet oluşturur. Bağlantılar iş ortağı kiracınıza özeldir.',
      ],
    },
  },
  {
    id: 'msp-reporting',
    area: 'msp',
    title: { en: 'Cross-client reporting, handing results to a client, activity log', tr: 'Müşteriler arası raporlama, sonuçları müşteriye teslim, etkinlik günlüğü' },
    routes: ['/msp'],
    navKeys: ['nav.mspPortal'],
    keywords: {
      en: ['cross-client', 'consolidated', 'aggregate', 'all clients report', 'hand results', 'client report', 'deliver report', 'qbr', 'activity log', 'audit trail', 'per client', 'overview', 'roll-up', 'rollup', 'at risk', 'at-risk clients', 'which clients', 'risk across clients', 'one screen', 'portfolio', 'client table', 'book of business'],
      tr: ['müşteriler arası', 'birleştirilmiş', 'toplu rapor', 'tüm müşteriler', 'sonuçları teslim', 'müşteri raporu', 'rapor ver', 'müşteriye rapor', 'etkinlik günlüğü', 'izleme kaydı', 'müşteri bazında', 'çeyrek', 'genel bakış', 'özet', 'riskli müşteri', 'hangi müşteri', 'tek ekran', 'portföy', 'müşteri tablosu'],
    },
    audience: 'mssp',
    facts: {
      en: [
        'MSP Portal → Overview is the cross-client roll-up: top-line totals (Campaigns across all clients, Avg Click Rate, At-Risk Clients, Outstanding Training) and a per-client table — each client\'s status, campaign count, click rate, report rate and open-training count, with "Manage" to drill in. The numbers are computed live from each client\'s real campaign results; nothing is invented.',
        'Formal downloadable reports are still per client organization: Dashboard / Analytics / open a campaign for the numbers, Compliance Center for the "Compliance Report" and "Compliance Evidence Pack", and AI → Human Risk for the insurance-ready Insurance Readiness Pack (print to PDF) — the Pack and training certificates carry the client\'s white-label brand. Hand those to the client, or invite the client\'s admin into their organization so they see them live.',
        'MSP Portal → Activity Log records every partner action: provisioning, status changes, "Manage" access, template pushes, client branding changes.',
      ],
      tr: [
        'MSP Portalı → Genel Bakış, müşteriler-arası özet ekranıdır: üst düzey toplamlar (tüm müşterilerdeki Kampanyalar, Ort. Tıklama Oranı, Riskli Müşteriler, Bekleyen Eğitim) ve müşteri başına bir tablo — her müşterinin durumu, kampanya sayısı, tıklama oranı, bildirim oranı ve açık eğitim sayısı, ayrıntıya inmek için "Yönet". Sayılar her müşterinin gerçek kampanya sonuçlarından canlı hesaplanır; hiçbir şey uydurulmaz.',
        'İndirilebilir resmî raporlar hâlâ müşteri kuruluşu bazındadır: sayılar için Panel / Analitik / kampanyayı açın, "Uyumluluk Raporu" ve "Uyum Kanıt Paketi" için Uyumluluk Merkezi, sigortaya hazır Sigorta Hazırlık Paketi (PDF\'e yazdır) için Yapay Zekâ → İnsan Riski — Paket ve eğitim sertifikaları müşterinin beyaz etiket markasını taşır. Bunları müşteriye teslim edin ya da müşterinin yöneticisini kendi kuruluşuna davet edin, canlı görsün.',
        'MSP Portalı → Etkinlik Günlüğü her iş ortağı işlemini kaydeder: müşteri hazırlama, durum değişiklikleri, "Yönet" erişimi, şablon gönderimleri, müşteri marka değişiklikleri.',
      ],
    },
  },
  {
    id: 'msp-pricing',
    area: 'msp',
    title: { en: 'Partner (MSSP) pricing — gated, no numbers quoted', tr: 'İş Ortağı (MSSP) fiyatlandırması — giriş sonrası, rakam verilmez' },
    routes: ['/msp'],
    navKeys: ['nav.mspPortal'],
    keywords: {
      en: ['partner pricing', 'mssp pricing', 'msp price', 'per seat', 'margin', 'volume', 'partner plan', 'how much for partners', 'reseller'],
      tr: ['iş ortağı fiyat', 'mssp fiyat', 'msp fiyat', 'kullanıcı başına', 'kâr marjı', 'hacim', 'iş ortağı planı', 'bayi fiyatı', 'partner fiyatı', 'toptan'],
    },
    audience: 'mssp',
    facts: {
      en: [
        'Partner pricing is shown only after sign-in, in the MSP Portal ("Partner (MSSP) Pricing" on the partner registration screen) — never on the public site. Model: flat monthly pricing per partner, not per seat, so margin grows with the client list; 30-day free trial, no credit card, cancel anytime; more than 20 client organizations → "Contact sales" for volume pricing (sales@phishsimai.com).',
        'Do NOT quote partner price numbers — send the partner to the MSP Portal pricing table or to sales@phishsimai.com.',
      ],
      tr: [
        'İş ortağı fiyatlandırması yalnızca giriş sonrası MSP Portalı\'nda görünür (iş ortağı kayıt ekranındaki "İş Ortağı (MSSP) Fiyatlandırması") — herkese açık sitede asla. Model: iş ortağı başına sabit aylık fiyat, kullanıcı başına değil; müşteri listesi büyüdükçe kâr marjı artar; 30 gün ücretsiz deneme, kredi kartı yok, istediğiniz zaman iptal; 20\'den fazla müşteri kuruluşu için "Satış ekibiyle iletişime geçin" (sales@phishsimai.com).',
        'İş ortağı fiyat rakamı VERMEYİN — iş ortağını MSP Portalı\'ndaki fiyat tablosuna ya da sales@phishsimai.com adresine yönlendirin.',
      ],
    },
  },
  // ─── Public site ───────────────────────────────────────────────────────────
  {
    id: 'public-site',
    area: 'public',
    title: { en: 'Public website pages', tr: 'Herkese açık web sitesi sayfaları' },
    routes: [
      '/', '/tr', '/pricing', '/blog', '/blog/:slug', '/privacy', '/terms',
      '/knowbe4-alternative', '/knowbe4', '/knowbe4-vs', '/knowbe4-pricing', '/knowbe4-for-msps',
      '/phishing-simulation-software', '/security-awareness-training', '/phishing-training-for-msps',
    ],
    navKeys: [],
    keywords: {
      en: ['website', 'landing', 'blog', 'pricing page', 'knowbe4', 'alternative', 'comparison', 'homepage', 'marketing site'],
      tr: ['web sitesi', 'ana sayfa', 'blog', 'fiyatlandırma sayfası', 'knowbe4', 'alternatif', 'karşılaştırma', 'tanıtım sitesi', 'site'],
    },
    audience: 'all',
    facts: {
      en: [
        'Public site: homepage (/ English, /tr Turkish) with the pricing section (also at /pricing), blog, Privacy Policy, Terms of Service, and English comparison / SEO pages (KnowBe4 alternative, phishing simulation software, security awareness training, phishing training for MSPs). The partner section on the homepage links to sign-in and shows no numbers.',
      ],
      tr: [
        'Herkese açık site: ana sayfa (/ İngilizce, /tr Türkçe) ve fiyatlandırma bölümü, blog, Gizlilik Politikası, Kullanım Şartları ve İngilizce karşılaştırma / SEO sayfaları (KnowBe4 alternatifi, oltalama simülasyonu yazılımı, güvenlik farkındalığı eğitimi, MSP\'ler için oltalama eğitimi). Ana sayfadaki iş ortağı bölümü girişe yönlendirir, rakam göstermez.',
      ],
    },
  },
  // ─── Surveys / Anket (PS-SURVEY-01) ──────────────────────────────────────────
  {
    id: 'surveys',
    area: 'training',
    title: { en: 'Surveys (Anket): measure awareness by questionnaire', tr: 'Anketler: anketle farkındalık ölçümü' },
    routes: ['/surveys'],
    navKeys: ['nav.surveys'],
    keywords: {
      en: ['survey', 'anket', 'questionnaire', 'poll', 'questions', 'anonymous', 'percentage', 'distribution', 'responses', 'awareness survey'],
      tr: ['anket', 'soru', 'anketler', 'anonim', 'yüzde', 'dağılım', 'yanıt', 'farkındalık anketi', 'anket gönder', 'anket raporu'],
    },
    audience: 'all',
    facts: {
      en: [
        'Surveys (under the Phishing group → "Surveys") lets you create a security-awareness questionnaire from your own questions or a ready Turkish template (e.g. Güvenlik Farkındalığı, Parola Hijyeni, Uzaktan Çalışma), send it to employees by e-mail, and read a percentage distribution per question.',
        'Question types: single choice, multiple choice, 1–5 scale, and free text. Build questions in the "New survey" dialog (type + comma-separated options), or pick a template to prefill them.',
        'An optional "Anonymous" switch severs the person↔answer link: when on, responses are never tied to an individual (you still see totals and per-question percentages). When off, you also see who responded and who has not.',
        'Sending obeys the same consent gate as campaigns — only employees on a verified, enrolled domain can be sent to. Delivery is by e-mail; the platform can also send the invitation by SMS through the org\'s configured gateway (Settings → SMS), under the same enrolment + Do-Not-SMS + İYS floor.',
        'Open the "Report" to see, for each question, the percentage and count per option (bars), free-text answers, and (non-anonymous only) the responded/not-yet list.',
      ],
      tr: [
        'Anketler (Oltalama grubu → "Anketler"), kendi sorularınızdan ya da hazır bir Türkçe şablondan (ör. Güvenlik Farkındalığı, Parola Hijyeni, Uzaktan Çalışma) bir güvenlik farkındalığı anketi oluşturmanızı, e-postayla çalışanlara göndermenizi ve her soru için yüzde dağılımını okumanızı sağlar.',
        'Soru türleri: tek seçim, çok seçim, 1–5 ölçek ve serbest metin. Soruları "Yeni anket" penceresinde oluşturun (tür + virgülle ayrılmış seçenekler) ya da bir şablon seçerek otomatik doldurun.',
        'İsteğe bağlı "Anonim" anahtarı kişi↔yanıt bağını keser: açıkken yanıtlar hiçbir bireye bağlanmaz (yine de toplamları ve soru başına yüzdeleri görürsünüz). Kapalıyken kimin yanıtladığını ve kimin yanıtlamadığını da görürsünüz.',
        'Gönderim, kampanyalarla aynı onay kapısına uyar — yalnızca doğrulanmış ve kayıtlı bir alan adındaki çalışanlara gönderilebilir. İletim e-posta iledir; davet, kuruluşun yapılandırdığı ağ geçidinden (Ayarlar → SMS) aynı kayıt + SMS Engel + İYS zemini altında SMS ile de gönderilebilir.',
        '"Rapor" bölümünde her soru için seçenek başına yüzde ve sayı (çubuklar), serbest metin yanıtları ve (yalnızca anonim olmayan ankette) yanıtlayan/yanıtlamayan listesi görünür.',
      ],
    },
  },
  // ─── Policy sign-off (PS-POLICY-ACK-01) ──────────────────────────────────────
  {
    id: 'policy-ack',
    area: 'compliance',
    title: { en: 'Policy Sign-off: notice + "read & understood" record', tr: 'Politika Onayı: bildirim + "okudum, anladım" kaydı' },
    routes: ['/policy'],
    navKeys: ['nav.policy'],
    keywords: {
      en: ['policy', 'acknowledgment', 'acknowledgement', 'sign-off', 'read and understood', 'okudum anladım', 'attestation', 'repeat', 'quarterly', 'annual', 'who acknowledged'],
      tr: ['politika', 'onay', 'okudum anladım', 'imza', 'taahhüt', 'tekrar', 'üç ayda bir', 'yıllık', 'kim onayladı', 'politika onayı'],
    },
    audience: 'all',
    facts: {
      en: [
        'Policy Sign-off (under the Phishing group → "Policy Sign-off") sends an HTML policy notice to employees; the employee clicks "I have read and understood" (Okudum, anladım) and the acknowledgment is recorded with a timestamp.',
        'A policy can repeat automatically: one-off, or every 3, 6 or 12 months. Each repeat cycle creates a fresh acknowledgment round so you can see compliance per cycle.',
        'You can attach a document (URL) shown in the notice, and attach a training module to run before or after the acknowledgment.',
        'Sending obeys the same consent gate as campaigns — only employees on a verified, enrolled domain can be sent to; delivery is by e-mail, and the notice can also be delivered by SMS through the org\'s configured gateway (Settings → SMS).',
        'Open the "Report" to see, for the latest cycle, who acknowledged and who has not.',
      ],
      tr: [
        'Politika Onayı (Oltalama grubu → "Politika Onayı"), çalışanlara bir HTML politika bildirimi gönderir; çalışan "Okudum, anladım" düğmesine tıklar ve onay zaman damgasıyla kaydedilir.',
        'Bir politika otomatik tekrarlanabilir: tek seferlik ya da 3, 6 veya 12 ayda bir. Her tekrar turu yeni bir onay turu oluşturur; böylece tur başına uyumu görebilirsiniz.',
        'Bildirimde gösterilen bir belge (bağlantı) ekleyebilir ve onaydan önce ya da sonra çalıştırılacak bir eğitim modülü iliştirebilirsiniz.',
        'Gönderim, kampanyalarla aynı onay kapısına uyar — yalnızca doğrulanmış ve kayıtlı bir alan adındaki çalışanlara gönderilebilir; iletim e-posta iledir, bildirim kuruluşun yapılandırdığı ağ geçidinden (Ayarlar → SMS) SMS ile de iletilebilir.',
        '"Rapor" bölümünde en son tur için kimin onayladığını ve kimin onaylamadığını görürsünüz.',
      ],
    },
  },
  // ─── PS-TIER3 PR-A: account security + API tokens ───────────────────────────
  {
    id: 'security-2fa',
    area: 'security',
    title: { en: 'Two-factor authentication & password policy', tr: 'İki adımlı doğrulama ve parola politikası' },
    routes: ['/settings', '/login'],
    navKeys: [],
    keywords: {
      en: ['2fa', 'two-factor', 'totp', 'authenticator', 'otp', 'recovery codes', 'password policy', 'password complexity', 'password expiry', 'security tab', 'mfa'],
      tr: ['2fa', 'iki adımlı', 'iki faktörlü', 'totp', 'authenticator', 'doğrulama uygulaması', 'kurtarma kodu', 'parola politikası', 'parola karmaşıklığı', 'parola süresi', 'güvenlik sekmesi', 'mfa'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → Security lets an admin set 2FA mode for the organization: Disabled, Optional, or Required (the İdare\'s discretion).',
        'A user enrols from Settings → Security: add the setup key (or open the otpauth link) in an authenticator app, then confirm with the 6-digit code. 2FA turns on only after a code is confirmed.',
        'Enrolment also issues one-time recovery codes, shown once; a recovery code signs you in if you lose your authenticator and can be regenerated with a current code.',
        'At sign-in, a 2FA-enabled account enters its password, then a 6-digit code (or a recovery code) before the session is created.',
        'Settings → Security also holds the password policy (minimum length, require uppercase/lowercase/number/symbol, optional expiry in days) enforced when any member of the org sets or changes a password, plus a "Change your password" form.',
        'TOTP secrets are encrypted at rest and recovery codes are hashed — neither is ever stored or logged in plaintext.',
      ],
      tr: [
        'Ayarlar → Güvenlik, bir yöneticinin kuruluş için 2FA modunu ayarlamasına olanak tanır: Kapalı, İsteğe bağlı veya Zorunlu (İdare\'nin takdiri).',
        'Kullanıcı Ayarlar → Güvenlik\'ten kaydolur: kurulum anahtarını (veya otpauth bağlantısını) bir kimlik doğrulama uygulamasına ekler, ardından 6 haneli kodla onaylar. 2FA ancak bir kod onaylandıktan sonra açılır.',
        'Kayıt sırasında yalnızca bir kez gösterilen tek kullanımlık kurtarma kodları da verilir; kimlik doğrulayıcınızı kaybederseniz bir kurtarma kodu giriş yapmanızı sağlar ve geçerli bir kodla yenilenebilir.',
        'Girişte, 2FA etkin bir hesap önce parolasını, ardından oturum oluşturulmadan önce 6 haneli bir kodu (veya bir kurtarma kodunu) girer.',
        'Ayarlar → Güvenlik ayrıca parola politikasını (en az uzunluk; büyük/küçük harf, rakam, simge zorunluluğu; isteğe bağlı gün cinsinden süre) barındırır; bu, kuruluşun herhangi bir üyesi parola belirlerken veya değiştirirken uygulanır, ayrıca bir "Parolanızı değiştirin" formu vardır.',
        'TOTP sırları şifrelenerek, kurtarma kodları ise özetlenerek (hash) saklanır — hiçbiri düz metin olarak saklanmaz veya kayda geçmez.',
      ],
    },
  },
  {
    id: 'api-tokens',
    area: 'settings',
    title: { en: 'API tokens & the read API', tr: 'API jetonları ve okuma API\'si' },
    routes: ['/settings'],
    navKeys: [],
    keywords: {
      en: ['api', 'api token', 'bearer token', 'read api', 'api jetonu', 'rate limit', 'revoke token'],
      tr: ['api', 'api jetonu', 'bearer jeton', 'okuma apisi', 'api anahtarı', 'oran sınırı', 'jeton iptal'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → API lets an admin create per-organization API tokens. A token is shown ONCE at creation (hashed at rest) and can be revoked at any time.',
        'A token authorizes the read-only v1 API: GET /api/v1/campaigns, GET /api/v1/campaigns/:id/results, GET /api/v1/risk-scores (with A–F grade), and GET /api/v1/ping. Send it as "Authorization: Bearer psk_...".',
        'The API is read-only and scoped to the token\'s organization — it has no write endpoints and cannot reach another organization\'s data. Requests are rate-limited per token.',
      ],
      tr: [
        'Ayarlar → API, bir yöneticinin kuruluşa özel API jetonları oluşturmasına olanak tanır. Jeton, oluşturulurken YALNIZCA bir kez gösterilir (özetlenerek saklanır) ve istendiğinde iptal edilebilir.',
        'Jeton, salt-okunur v1 API\'sini yetkilendirir: "GET /api/v1/campaigns", "GET /api/v1/campaigns/:id/results", "GET /api/v1/risk-scores" (A–F notu ile) ve "GET /api/v1/ping". "Authorization: Bearer psk_..." başlığıyla gönderin.',
        'API salt-okunurdur ve jetonun kuruluşuna özeldir — yazma uç noktası yoktur ve başka bir kuruluşun verisine erişemez. İstekler jeton başına oran sınırlıdır.',
      ],
    },
  },
  // ─── PS-TIER3 PR-B: recycle bin, do-not-email, SIEM, exports, certificates, grading ───
  {
    id: 'recycle-bin',
    area: 'settings',
    title: { en: 'Recycle Bin (Trash)', tr: 'Çöp Kutusu' },
    routes: ['/settings'],
    navKeys: [],
    keywords: {
      en: ['recycle bin', 'trash', 'undelete', 'restore deleted', 'soft delete', 'deleted campaign', 'deleted target', 'deleted template', 'recover'],
      tr: ['çöp kutusu', 'geri dönüşüm', 'silineni geri al', 'geri yükle', 'silinen kampanya', 'silinen hedef', 'silinen şablon', 'kurtar', 'çöp'],
    },
    audience: 'all',
    facts: {
      en: [
        'Deleting a campaign, target or template SOFT-deletes it: it moves to Settings → Trash (Çöp Kutusu) rather than disappearing, and is hidden from every normal list.',
        'From the Trash an admin can Restore an item (it returns to its list) or permanently Delete it. Permanent delete is admin-only and cannot be undone.',
      ],
      tr: [
        'Bir kampanyayı, hedefi veya şablonu silmek onu YUMUŞAK siler: kaybolmak yerine Ayarlar → Çöp Kutusu\'na taşınır ve normal listelerden gizlenir.',
        'Çöp Kutusu\'ndan bir yönetici öğeyi Geri yükleyebilir (listesine döner) ya da kalıcı olarak silebilir. Kalıcı silme yalnızca yöneticiye özeldir ve geri alınamaz.',
      ],
    },
  },
  {
    id: 'do-not-email',
    area: 'settings',
    title: { en: 'Do-not-email list', tr: 'Gönderilmeyecekler listesi' },
    routes: ['/settings'],
    navKeys: [],
    keywords: {
      en: ['do not email', 'do-not-email', 'suppression list', 'exclusion list', 'never send', 'opt out', 'unsubscribe list', 'exclude address'],
      tr: ['gönderilmeyecekler', 'gönderilmeyecek', 'engelli liste', 'hariç tutma', 'asla gönderme', 'muaf', 'istisna adres'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → Do Not Email holds an explicit per-organization exclusion list. An address on it is refused by the SHARED compliance floor, so it is honored on EVERY send: phishing, surveys, policy notices and USB drops.',
        'The list can only BLOCK an address — it never widens who may be contacted. The domain-enrolment consent gate still applies on top of it.',
      ],
      tr: [
        'Ayarlar → Gönderilmeyecekler, kuruluşa özel açık bir hariç-tutma listesi tutar. Listedeki bir adres PAYLAŞILAN uyum zemininde reddedilir; böylece HER gönderimde geçerlidir: oltalama, anketler, politika bildirimleri ve USB bırakma.',
        'Liste bir adresi yalnızca ENGELLEYEBİLİR — iletişim kurulacak kişileri asla genişletmez. Alan adı onay kapısı bunun üzerine ek olarak uygulanır.',
      ],
    },
  },
  {
    id: 'siem-export',
    area: 'settings',
    title: { en: 'SIEM event export', tr: 'SIEM olay dışa aktarımı' },
    routes: ['/settings'],
    navKeys: [],
    keywords: {
      en: ['siem', 'webhook', 'cef', 'splunk', 'sentinel', 'qradar', 'arcsight', 'elastic', 'sumo logic', 'google secops', 'chronicle', 'securonix', 'exabeam', 'rapid7', 'insightidr', 'logsign', 'crypttech', 'cryptolog', 'surelog', 'natek', 'event export', 'security events', 'syslog', 'preset', 'connect siem'],
      tr: ['siem', 'webhook', 'cef', 'splunk', 'sentinel', 'qradar', 'arcsight', 'elastic', 'logsign', 'crypttech', 'cryptolog', 'surelog', 'natek', 'olay dışa aktarımı', 'güvenlik olayları', 'günlük aktarımı', 'log yönetimi', 'ön ayar', 'siem bağlama'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → SIEM forwards security events (sent, click, credential submitted, reported, training completed) to a configurable webhook, in CEF or JSON, per organization.',
        'An optional auth header is stored encrypted. A "Send test event" button verifies the endpoint and records the last delivery status. No credential VALUE is ever included — only that a submit happened.',
        'Quick-connect presets prefill the right format and auth-header for common SIEMs — Global: Splunk (HEC), Microsoft Sentinel, IBM QRadar, OpenText ArcSight, Elastic Security, Sumo Logic, Google SecOps (Chronicle), Securonix, Exabeam, Rapid7 InsightIDR; Türkiye: Logsign, CryptTech CryptoLog, ANET SureLog, Natek; plus Custom / Generic. They are convenience prefills over the same webhook — not certified vendor apps — and you still paste your own endpoint URL and token.',
      ],
      tr: [
        'Ayarlar → SIEM, güvenlik olaylarını (gönderildi, tıklama, kimlik gönderimi, raporlandı, eğitim tamamlandı) kuruluş bazında yapılandırılabilir bir webhook\'a CEF veya JSON biçiminde iletir.',
        'İsteğe bağlı kimlik başlığı şifreli saklanır. "Test olayı gönder" düğmesi uç noktayı doğrular ve son iletim durumunu kaydeder. Hiçbir kimlik bilgisi DEĞERİ aktarılmaz — yalnızca bir gönderimin gerçekleştiği bilgisi.',
        'Hızlı bağlantı ön ayarları, yaygın SIEM ürünleri için doğru biçimi ve kimlik başlığını hazır doldurur — Küresel: Splunk (HEC), Microsoft Sentinel, IBM QRadar, OpenText ArcSight, Elastic Security, Sumo Logic, Google SecOps (Chronicle), Securonix, Exabeam, Rapid7 InsightIDR; Türkiye: Logsign, CryptTech CryptoLog, ANET SureLog, Natek; ayrıca Özel / Genel. Bunlar aynı webhook üzerinde kolaylık sağlayan hazır doldurmalardır — sertifikalı sağlayıcı uygulamaları değildir — ve uç nokta adresinizi ile belirtecinizi yine kendiniz girersiniz.',
      ],
    },
  },
  {
    id: 'report-export',
    area: 'analytics',
    title: { en: 'Report export — CSV / XLSX / PDF', tr: 'Rapor dışa aktarma — CSV / XLSX / PDF' },
    routes: ['/analytics', '/campaigns/:id', '/compliance'],
    navKeys: [],
    keywords: {
      en: ['export report', 'download report', 'csv export', 'xlsx', 'excel export', 'pdf export', 'print report', 'save as pdf'],
      tr: ['rapor dışa aktar', 'rapor indir', 'csv dışa aktar', 'xlsx', 'excel dışa aktar', 'pdf dışa aktar', 'raporu yazdır', 'pdf olarak kaydet'],
    },
    audience: 'all',
    facts: {
      en: [
        'Analytics and a campaign\'s results both carry Export buttons for CSV, Excel (XLSX) and PDF.',
        'CSV and XLSX download directly (UTF-8, Turkish-safe); PDF opens a print-ready page — use the browser\'s "Save as PDF". The analytics export includes the A–F program grade per campaign.',
      ],
      tr: [
        'Analitik ve bir kampanyanın sonuçları, CSV, Excel (XLSX) ve PDF için Dışa Aktar düğmeleri taşır.',
        'CSV ve XLSX doğrudan iner (UTF-8, Türkçe güvenli); PDF yazdırmaya hazır bir sayfa açar — tarayıcının "PDF olarak kaydet" seçeneğini kullanın. Analitik dışa aktarımı, kampanya başına A–F program notunu içerir.',
      ],
    },
  },
  {
    id: 'certificates',
    area: 'compliance',
    title: { en: 'Training / exam certificates & A–F grading', tr: 'Eğitim / sınav sertifikaları ve A–F notlandırma' },
    routes: ['/compliance', '/training'],
    navKeys: [],
    keywords: {
      en: ['certificate', 'completion certificate', 'exam certificate', 'grade', 'a to f', 'a-f grading', 'score grade', 'printable certificate'],
      tr: ['sertifika', 'tamamlama sertifikası', 'sınav sertifikası', 'not', 'a f notu', 'a-f notlandırma', 'puan notu', 'yazdırılabilir sertifika'],
    },
    audience: 'all',
    facts: {
      en: [
        'Compliance → Training certificates issues a per-user completion certificate by score. It opens as a printable, Turkish-safe document (Save-as-PDF) showing the score and an A–F grade.',
        'A–F grading maps a score to A/B/C/D/F consistently across analytics, reports and certificates; the İdare name/logo on a certificate are optional.',
      ],
      tr: [
        'Uyumluluk → Eğitim sertifikaları, puana göre kişi başına bir tamamlama sertifikası düzenler. Yazdırılabilir, Türkçe güvenli bir belge (PDF olarak kaydet) olarak açılır; puanı ve bir A–F notunu gösterir.',
        'A–F notlandırma bir puanı analitik, raporlar ve sertifikalarda tutarlı biçimde A/B/C/D/F\'ye eşler; sertifikadaki İdare adı/logosu isteğe bağlıdır.',
      ],
    },
  },
  // ─── Dark Web Exposure (PS-DARKWEB-01) ───────────────────────────────────────
  {
    id: 'dark-web',
    area: 'analytics',
    title: { en: 'Dark Web Exposure: enrolled credentials found in breaches', tr: 'Karanlık Ağ Maruziyeti: ihlallerde geçen kayıtlı kimlik bilgileri' },
    routes: ['/dashboard'],
    navKeys: [],
    keywords: {
      en: ['dark web', 'dark web exposure', 'breach', 'breaches', 'data breach', 'leaked credentials', 'leaked password', 'password leak', 'exposed', 'compromised', 'pwned', 'haveibeenpwned', 'hibp', 'xposedornot', 'credential exposure', 'free'],
      tr: ['karanlık ağ', 'karanlık ağ maruziyeti', 'veri ihlali', 'ihlal', 'sızıntı', 'sızdırılmış', 'parola sızıntısı', 'ifşa', 'maruziyet', 'ele geçirilmiş', 'karanlik ag', 'kimlik bilgisi sızıntısı', 'ücretsiz', 'ihlalde geçti'],
    },
    audience: 'all',
    facts: {
      en: [
        'Dark Web Exposure is a Dashboard card, free on every plan (not gated by tier). It shows how many of your enrolled credentials appear in known data breaches, lists the breaches, and has a "Refresh" button to re-check.',
        'It is consent-gated: it only ever checks your OWN enrolled employees and verified domains (the same enrolment consent as simulations) — never an unverified third-party domain or a non-enrolled address. Add a verified domain and enrol employees first, or the card honestly shows "Not checked".',
        'Sources: XposedOrNot (the free default, checked per enrolled e-mail) or, when an HIBP key is configured, Have I Been Pwned Pro (verified-domain search). Every result carries its source and the time it was checked; if the source is unavailable the card says "not checked" and never invents a count. Only counts and breach names are stored — never a password value.',
        'The exposure count feeds the Human Risk Score: an employee whose credential is in one or more breaches gets a breach-exposure factor added to their 0–100 score (more breaches → higher factor), so AI → Human Risk and the Orchestrator prioritise them. With no exposure the score is unchanged.',
        'An admin can switch the panel off org-wide, for incident control only; it is never used to sell an upgrade.',
      ],
      tr: [
        'Karanlık Ağ Maruziyeti, Panel\'de bir karttır ve her planda ücretsizdir (kademeye bağlı değildir). Kayıtlı kimlik bilgilerinizden kaçının bilinen veri ihlallerinde geçtiğini gösterir, ihlalleri listeler ve yeniden denetlemek için bir "Refresh" (yenile) düğmesi vardır.',
        'Onay kapılıdır: yalnızca KENDİ kayıtlı çalışanlarınızı ve doğrulanmış alan adlarınızı denetler (simülasyonlarla aynı kayıt onamı) — doğrulanmamış üçüncü taraf bir alan adını ya da kayıtlı olmayan bir adresi asla denetlemez. Önce bir alan adı doğrulayıp çalışan kaydedin; yoksa kart dürüstçe "Not checked" (denetlenmedi) der.',
        'Kaynaklar: XposedOrNot (ücretsiz varsayılan, kayıtlı e-posta başına denetlenir) ya da bir HIBP anahtarı tanımlıysa "Have I Been Pwned Pro" (doğrulanmış alan adı sorgusu). Her sonuç kaynağını ve denetlenme zamanını taşır; kaynak erişilemezse kart "denetlenmedi" der ve asla uydurma sayı üretmez. Yalnızca sayılar ve ihlal adları saklanır — asla parola değeri saklanmaz.',
        'Maruziyet sayısı İnsan Risk Puanı\'nı besler: kimlik bilgisi bir veya daha fazla ihlalde geçen çalışana 0–100 puanına bir ihlal-maruziyeti etkeni eklenir (ihlal arttıkça etken büyür); böylece Yapay Zekâ → İnsan Riski ve Orkestratör onları önceliklendirir. Maruziyet yoksa puan değişmez.',
        'Yönetici paneli kuruluş genelinde kapatabilir; yalnızca olay kontrolü içindir, asla bir yükseltme satmak için kullanılmaz.',
      ],
    },
  },
  // ─── SMS / smishing gateway (PS-SMS-01) ──────────────────────────────────────
  {
    id: 'sms-gateway',
    area: 'settings',
    title: { en: 'SMS gateway & smishing: your own Netgsm or İleti Merkezi, Do-Not-SMS (İYS)', tr: 'SMS ağ geçidi ve smishing: kendi Netgsm veya İleti Merkezi\'niz, SMS Engel (İYS)' },
    routes: ['/settings'],
    navKeys: [],
    keywords: {
      en: ['sms', 'smishing', 'text message', 'sms gateway', 'netgsm', 'ileti merkezi', 'sender id', 'baslik', 'iys', 'opt out', 'do not sms', 'sms credentials', 'provider', 'test sms', 'ret', 'sms settings'],
      tr: ['sms', 'smishing', 'kısa mesaj', 'sms ağ geçidi', 'netgsm', 'ileti merkezi', 'gönderici başlığı', 'iys', 'ret', 'çıkış', 'sms engel', 'gönderilmeyecek numara', 'sağlayıcı', 'test sms', 'sms ayarı'],
    },
    audience: 'all',
    facts: {
      en: [
        'Settings → SMS: send smishing simulations, survey invitations and policy notices by SMS. You pick your own provider — Netgsm or İleti Merkezi — and enter your OWN gateway credentials (Netgsm usercode + password, or İleti Merkezi API key + hash) plus an approved Sender ID (başlık). PhishSim AI never sends from a shared account.',
        'Credentials are stored encrypted (shown hidden; leave the fields blank to keep them). A server encryption key (PS_SMS_TOKEN_KEY, or JWT_SECRET) must be set or the tab says credentials cannot be stored yet. "Send a test SMS" delivers to an enrolled org user (whose e-mail domain is verified) and shows the last send status.',
        'Every SMS passes the shared compliance floor: the recipient must be an enrolled, active user on a verified domain, must not be on the Do-Not-SMS list, and simulated SMS must use invented lookalike brands only (a real brand refuses the whole send).',
        'Settings → Do-Not-SMS (ret) list: numbers here are never texted, enforced on every SMS path. Inbound opt-out keywords (RET, İPTAL, DUR, STOP) add a number automatically — this is the İYS opt-out. İleti Merkezi commercial sends carry the İYS consent flag; informational sends do not.',
        'Honest limit: when Autopilot auto-runs, a plan that recommends the SMS channel is still delivered by e-mail (no autonomous SMS rail yet). Real SMS goes out through your configured gateway on the explicit smishing, survey and policy SMS paths.',
      ],
      tr: [
        'Ayarlar → SMS: smishing simülasyonlarını, anket davetlerini ve politika bildirimlerini SMS ile gönderin. Kendi sağlayıcınızı seçersiniz — Netgsm veya İleti Merkezi — ve KENDİ ağ geçidi bilgilerinizi girersiniz (Netgsm kullanıcı kodu + parolası ya da İleti Merkezi API anahtarı + hash) ve onaylı bir gönderici başlığı. PhishSim AI asla ortak bir hesaptan göndermez.',
        'Kimlik bilgileri şifrelenerek saklanır (gizli görünür; korumak için alanları boş bırakın). Sunucuda bir şifreleme anahtarı (PS_SMS_TOKEN_KEY ya da JWT_SECRET) tanımlı olmalıdır; yoksa sekme kimlik bilgilerinin henüz saklanamayacağını söyler. "Test SMS\'i gönder" kayıtlı bir kuruluş kullanıcısına (e-posta alan adı doğrulanmış olan) iletir ve son gönderim durumunu gösterir.',
        'Her SMS paylaşılan uyum zemininden geçer: alıcı doğrulanmış bir alan adında kayıtlı ve aktif bir kullanıcı olmalı, SMS Engel listesinde olmamalı ve simüle SMS yalnızca uydurma taklit markalar kullanmalıdır (gerçek marka tüm gönderimi reddettirir).',
        'Ayarlar → SMS Engel (ret) listesi: buradaki numaralara asla SMS gönderilmez, her SMS yolunda uygulanır. Gelen çıkış anahtar kelimeleri (RET, İPTAL, DUR, STOP) numarayı otomatik ekler — bu, İYS çıkışıdır. İleti Merkezi ticari gönderimleri İYS onam bayrağını taşır; bilgilendirme gönderimleri taşımaz.',
        'Dürüst sınır: Otopilot kendi başına çalışırken SMS kanalını öneren bir plan yine e-posta ile iletilir (henüz otonom SMS hattı yok). Gerçek SMS, yapılandırdığınız ağ geçidinden açık smishing, anket ve politika SMS yollarında gönderilir.',
      ],
    },
  },
  // ─── Reporting add-ins: Outlook + Zimbra (PS-OUTLOOK-ADDIN / PS-ZIMBRA-01) ────
  {
    id: 'reporting-addins',
    area: 'settings',
    title: { en: 'Reporting add-ins: Outlook add-in and Zimbra Zimlet', tr: 'Bildirim eklentileri: Outlook eklentisi ve Zimbra Zimlet' },
    routes: ['/ai/report-to-sim'],
    navKeys: [],
    keywords: {
      en: ['outlook', 'zimbra', 'zimlet', 'add-in', 'addin', 'reporting add-in', 'report phishing', 'report button', 'mailbox', 'manifest', 'one-click report', 'plugin', 'owa', 'm365', 'mobile outlook', 'report add-in'],
      tr: ['outlook', 'zimbra', 'zimlet', 'eklenti', 'bildirim eklentisi', 'oltalama bildir', 'bildir düğmesi', 'posta kutusu', 'manifest', 'tek tık bildirim', 'eklenti kur', 'rapor eklentisi'],
    },
    audience: 'all',
    facts: {
      en: [
        'Reporting add-ins put a one-click "Report Phishing" button in your people\'s mailbox. Download them from AI → Report-to-Simulation ("Reporting add-ins" card): the Outlook add-in (manifest) and the Zimbra Zimlet (.zip). Both are live.',
        'The Outlook add-in installs from its manifest and shows the report button across Outlook on the desktop, on the web/OWA and Microsoft 365, and on mobile Outlook. The Zimbra Zimlet is a classic Zimlet (prebuilt .zip + README) that an admin deploys to the Zimbra web client with zmzimletctl.',
        'A reported message posts to PhishSim\'s report endpoint (the add-in and the Zimlet are tagged by source). When the reported mail is a running simulation it is scored as "Reported"; when it is a real suspicious e-mail and Autopilot is on, it is auto-converted into a lookalike training template on this screen. Admin install steps are in each package\'s README.',
      ],
      tr: [
        'Bildirim eklentileri, çalışanlarınızın posta kutusuna tek tıkla "Oltalama Bildir" düğmesi koyar. Yapay Zekâ → Rapordan Simülasyon ekranındaki "Bildirim eklentileri" kartından indirin: Outlook eklentisi (manifest) ve Zimbra Zimlet eklentisi (.zip). İkisi de kullanılabilir durumdadır.',
        'Outlook eklentisi manifest dosyasından kurulur ve bildirim düğmesini masaüstü Outlook\'ta, web/OWA ile Microsoft 365\'te ve mobil Outlook\'ta gösterir. Zimbra Zimlet, bir yöneticinin zmzimletctl ile Zimbra web istemcisine dağıttığı klasik bir Zimlet\'tir (hazır .zip + README).',
        'Bildirilen ileti, PhishSim\'in bildirim uç noktasına gönderilir (eklenti ve Zimlet kaynağa göre etiketlenir). Bildirilen posta çalışan bir simülasyonsa "Bildirildi" olarak puanlanır; gerçek şüpheli bir e-postaysa ve Otopilot açıksa bu ekranda otomatik olarak taklit eğitim şablonuna dönüştürülür. Yönetici kurulum adımları her paketin README dosyasındadır.',
      ],
    },
  },
]

export const SECTION_BY_ID: Record<string, KbSection> = Object.fromEntries(SECTIONS.map((s) => [s.id, s]))
