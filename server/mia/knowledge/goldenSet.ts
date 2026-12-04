/**
 * PS-MIA-KB — golden question set. Realistic questions new administrators ask, with the KB sections
 * the retriever must select, the facts / menu names the composed prompt must contain, and strings it
 * must never contain. Deterministic: no live LLM. ≈35 Turkish retail, ≈25 MSSP, a few English.
 */
import type { Audience, Locale } from './types'

export interface GoldenCase {
  id: string
  locale: Locale
  audience: Audience
  pathname?: string
  q: string
  /** At least one of these section ids must be retrieved. */
  anyOf: string[]
  /** This playbook id must be retrieved (optional). */
  playbook?: string
  /** Substrings that must appear in the composed system prompt. */
  mustMention: string[]
  /** Substrings that must NOT appear in the knowledge block (defaults are added by the test). */
  mustNotSay?: string[]
}

export const GOLDEN: GoldenCase[] = [
  // ─── Turkish, retail admin ────────────────────────────────────────────────
  { id: 'tr-r-01', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Merhaba, yeni başladım. Nereden başlamalıyım?', anyOf: ['setup-register', 'dashboard'], playbook: 'r-first-10-minutes', mustMention: ['Ayarlar → Alan Adları', 'Hedefler', 'Kampanyalar'] },
  { id: 'tr-r-02', locale: 'tr', audience: 'retail', pathname: '/settings', q: 'Alan adı doğrulamasını nasıl yaparım?', anyOf: ['setup-domain'], mustMention: ['DNS TXT', 'Check verification', 'Ayarlar → Alan Adları'] },
  { id: 'tr-r-03', locale: 'tr', audience: 'retail', pathname: '/targets', q: 'Çalışanları CSV ile toplu içe aktarabilir miyim?', anyOf: ['targets'], mustMention: ['"CSV İçe Aktar" artık kullanılabilir', 'virgül veya noktalı virgül'], mustNotSay: ['CSV içe aktarma yakında', 'HENÜZ kullanılamıyor'] },
  { id: 'tr-r-04', locale: 'tr', audience: 'retail', pathname: '/campaigns', q: 'İlk kampanyamı nasıl başlatırım?', anyOf: ['campaigns'], playbook: 'r-first-campaign', mustMention: ['Yeni Kampanya', 'Temel', 'Şablon', 'Hedefler', 'Kampanya Oluştur', 'Başlat'] },
  { id: 'tr-r-05', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Otopilotu nasıl açarım, ne yapıyor?', anyOf: ['ai-autopilot'], playbook: 'r-autopilot-on', mustMention: ['Yapay Zekâ → Yapay Zekâ Otopilot', 'Yumuşak', 'Standart', 'Yoğun', 'acil durdurma'] },
  { id: 'tr-r-06', locale: 'tr', audience: 'retail', pathname: '/ai/autopilot', q: 'Otopilot günde kaç simülasyon gönderir? Çalışanlar bunalmasın.', anyOf: ['ai-autopilot'], mustMention: ['günde en fazla 5', 'bekleme süresi'] },
  { id: 'tr-r-07', locale: 'tr', audience: 'retail', pathname: '/ai/autopilot', q: 'Otopilotu acil olarak durdurmak istiyorum', anyOf: ['ai-autopilot'], mustMention: ['Otopilot\'u duraklat (acil durdurma)'] },
  { id: 'tr-r-08', locale: 'tr', audience: 'retail', pathname: '/campaigns/12', q: 'Sonuçları nasıl okurum, kim tıkladı görebilir miyim?', anyOf: ['campaign-results'], playbook: 'r-read-results', mustMention: ['Bireysel Sonuçlar', 'Etkileşim Hunisi', 'Bildirildi'] },
  { id: 'tr-r-09', locale: 'tr', audience: 'retail', pathname: '/campaigns/12', q: 'Çalışan sahte sayfaya parolasını girerse parolası kaydediliyor mu?', anyOf: ['campaign-results', 'security-consent'], mustMention: ['asla okunmaz'] },
  { id: 'tr-r-10', locale: 'tr', audience: 'retail', pathname: '/training', q: 'Tıklayan çalışana eğitimi nasıl atarım?', anyOf: ['training'], playbook: 'r-training', mustMention: ['otomatik kaydedilir', 'Güvenlik Farkındalığı Eğitimi'] },
  { id: 'tr-r-11', locale: 'tr', audience: 'retail', pathname: '/compliance', q: 'KVKK denetimi için kanıt belgesi nasıl alırım?', anyOf: ['compliance'], playbook: 'r-evidence', mustMention: ['Uyum Kanıt Paketini İndir', 'idari tedbir', 'sertifika değildir'], mustNotSay: ['KVKK sertifikası verir'] },
  { id: 'tr-r-12', locale: 'tr', audience: 'retail', pathname: '/compliance', q: 'PhishSim ISO 27001 sertifikalı mı? Bize sertifika verir mi?', anyOf: ['compliance'], mustMention: ['ISO/IEC 27001:2022 Ek A 6.3', 'sertifika'], mustNotSay: ['PhishSim sertifikalıdır'] },
  { id: 'tr-r-13', locale: 'tr', audience: 'retail', pathname: '/ai/risk', q: 'Siber sigorta için çalışan risk kanıtını nereden indiririm?', anyOf: ['ai-risk', 'compliance'], mustMention: ['Sigortaya hazır kanıt dışa aktar'] },
  { id: 'tr-r-14', locale: 'tr', audience: 'retail', pathname: '/settings', q: 'BT ekibinden bir arkadaşımı yönetici olarak nasıl davet ederim?', anyOf: ['settings'], playbook: 'r-invite-colleague', mustMention: ['Üye Davet Et', 'Davet Bağlantısı Oluştur', 'Yönetici'] },
  { id: 'tr-r-15', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Arayüzü İngilizceye nasıl çeviririm?', anyOf: ['language'], playbook: 'r-change-language', mustMention: ['sağ üst', 'hesabınıza kaydedilir'] },
  { id: 'tr-r-16', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Fiyatlar ne kadar? Aylık ücret kaç para?', anyOf: ['trial-billing'], mustMention: ['30 gün ücretsiz deneme', 'kredi kartı gerekmez', '50 / 100 / 250 kullanıcı', '2 ay hediye', 'Ayarlar → Faturalandırma'] },
  { id: 'tr-r-17', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Deneme süresi bitince ne olur?', anyOf: ['trial-billing'], playbook: 'r-after-trial', mustMention: ['1 kampanya', '10 hedef', 'Yükselt'] },
  { id: 'tr-r-18', locale: 'tr', audience: 'retail', pathname: '/campaigns', q: 'E-postalar spam klasörüne düşüyor, ne yapmalıyım?', anyOf: ['setup-allowlist'], mustMention: ['Advanced delivery', 'sim.phishsimai.com', 'I\'ve configured this'] },
  { id: 'tr-r-19', locale: 'tr', audience: 'retail', pathname: '/settings', q: 'Biz Google Workspace kullanıyoruz, izin listesi nasıl yapılır?', anyOf: ['setup-allowlist'], mustMention: ['Google Workspace yönergeleri HENÜZ yayımlanmadı'] },
  { id: 'tr-r-20', locale: 'tr', audience: 'retail', pathname: '/campaigns', q: 'Kampanya başlatırken "Allowlist step incomplete" hatası alıyorum', anyOf: ['setup-allowlist', 'campaigns'], mustMention: ['Skip for now', 'Ayarlar → Alan Adları'] },
  { id: 'tr-r-21', locale: 'tr', audience: 'retail', pathname: '/templates', q: 'Türkçe şablonlar var mı? Gerçek banka logoları kullanılıyor mu?', anyOf: ['templates'], mustMention: ['500 Türkçe taklit-marka şablonu', 'gerçek marka adı veya logosu kopyalanmaz'] },
  { id: 'tr-r-22', locale: 'tr', audience: 'retail', pathname: '/templates', q: 'Kendi senaryoma göre yapay zekâ ile şablon üretebilir miyim?', anyOf: ['templates'], playbook: 'r-ai-template', mustMention: ['Yapay Zekâ ile Üret', 'Şablon Üret', 'Şablonu Kaydet'] },
  { id: 'tr-r-23', locale: 'tr', audience: 'retail', pathname: '/ai/campaign-builder', q: 'Tek cümleyle kampanya nasıl oluşturulur?', anyOf: ['ai-builder'], playbook: 'r-one-sentence-campaign', mustMention: ['Kampanya Oluşturucu', 'Oluştur', 'Şimdi başlat', 'Kampanyayı zamanla'] },
  { id: 'tr-r-24', locale: 'tr', audience: 'retail', pathname: '/campaigns', q: 'Kampanyayı gelecek haftaya zamanlayabilir miyim?', anyOf: ['campaigns', 'ai-builder'], mustMention: ['Kampanyayı zamanla'] },
  { id: 'tr-r-25', locale: 'tr', audience: 'retail', pathname: '/ai/risk', q: 'İnsan riski puanı nasıl hesaplanıyor, en riskli kim?', anyOf: ['ai-risk'], mustMention: ['0–100', 'Yüksek 70–100', 'En riskli %20'] },
  { id: 'tr-r-26', locale: 'tr', audience: 'retail', pathname: '/ai/orchestrator', q: 'Uyarlanabilir Orkestratör ne işe yarıyor? Şimdi çalıştır deyince gönderir mi?', anyOf: ['ai-orchestrator'], mustMention: ['Şimdi çalıştır', 'Planları otomatik yürüt'] },
  { id: 'tr-r-27', locale: 'tr', audience: 'retail', pathname: '/ai/micro-training', q: 'Mikro eğitim tam olarak ne zaman gösteriliyor?', anyOf: ['ai-micro-training'], mustMention: ['60–90 saniyelik', 'açılış sayfasında'] },
  { id: 'tr-r-28', locale: 'tr', audience: 'retail', pathname: '/ai/report-to-sim', q: 'Bir çalışanın bildirdiği gerçek oltalama e-postasını simülasyona çevirebilir miyim?', anyOf: ['ai-report-to-sim'], mustMention: ['Analiz et ve üret', 'Simülasyon şablonuna dönüştür', 'gerçek marka asla yeniden üretilmez'] },
  { id: 'tr-r-29', locale: 'tr', audience: 'retail', pathname: '/ai/vishing', q: 'Sesli oltalama gerçek bir kişinin sesini klonlar mı? Aramayı kim yapıyor?', anyOf: ['ai-vishing'], mustMention: ['asla klonlanmaz', 'Onayla', 'Telefon çevirme altyapısı henüz yok'] },
  { id: 'tr-r-30', locale: 'tr', audience: 'retail', pathname: '/gamification', q: 'Lider tablosunu nasıl açarım?', anyOf: ['gamification'], mustMention: ['Oyunlaştırma ve Lider Tabloları', 'Ayarlar → Özellikler'] },
  { id: 'tr-r-31', locale: 'tr', audience: 'retail', pathname: '/analytics', q: 'Analitik ekranındaki grafikler örnek veri mi?', anyOf: ['analytics'], mustMention: ['Örnek Veri', 'Departmana Göre Tıklama Oranı'] },
  { id: 'tr-r-32', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Mia sesini nasıl kapatırım? Sesli soru sorabilir miyim?', anyOf: ['mia'], playbook: 'r-mia-voice', mustMention: ['susturmak için dokunun', 'basılı tut'] },
  { id: 'tr-r-33', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Bir yetkiliyle telefonda görüşmek istiyorum, destek hattınız var mı?', anyOf: ['mia'], mustMention: ['sales@phishsimai.com', 'Telefon hattı'] },
  { id: 'tr-r-34', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Bu simülasyonlar KVKK açısından yasal mı, çalışanlardan açık rıza almam gerekir mi?', anyOf: ['compliance', 'security-consent'], mustMention: ['meşru menfaat', 'aydınlatma'] },
  { id: 'tr-r-35', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Çalışan ekliyorum ama "not a verified enrolled domain" diyor', anyOf: ['setup-domain', 'targets'], mustMention: ['Doğrulanmamış', 'Ayarlar → Alan Adları'] },
  { id: 'tr-r-36', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Panelde İnsan Risk Puanı "henüz yeterli veri yok" diyor, neden?', anyOf: ['dashboard'], mustMention: ['Henüz yeterli veri yok'] },
  { id: 'tr-r-37', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'MSP portalı nedir, ben de iş ortağı olabilir miyim?', anyOf: ['msp-portal'], mustMention: ['MSP İş Ortağı Olarak Kaydol'] },
  { id: 'tr-r-38', locale: 'tr', audience: 'retail', pathname: '/dashboard', q: 'Çalışanlarımın parolaları veri ihlallerinde sızmış mı, karanlık ağ kontrolü var mı?', anyOf: ['dark-web'], mustMention: ['Karanlık Ağ Maruziyeti', 'her planda ücretsiz', 'İnsan Risk Puanı'] },
  { id: 'tr-r-39', locale: 'tr', audience: 'retail', pathname: '/settings', q: 'SMS ile smishing göndermek için Netgsm bilgilerimi nereye girerim?', anyOf: ['sms-gateway'], mustMention: ['Ayarlar → SMS', 'Netgsm veya İleti Merkezi', 'ortak bir hesaptan göndermez'] },
  { id: 'tr-r-40', locale: 'tr', audience: 'retail', pathname: '/settings', q: 'Çalışanlarım istemediği numaralara SMS gitmesin, çıkış nasıl oluyor?', anyOf: ['sms-gateway'], mustMention: ['SMS Engel', 'RET, İPTAL, DUR, STOP', 'İYS'] },
  { id: 'tr-r-41', locale: 'tr', audience: 'retail', pathname: '/ai/report-to-sim', q: 'Çalışanların Outlook\'una tek tıkla oltalama bildir düğmesi nasıl eklerim? Zimbra da var mı?', anyOf: ['reporting-addins'], mustMention: ['Bildirim eklentileri', 'Outlook eklentisi (manifest)', 'Zimbra Zimlet'] },

  // ─── MSSP partner (Turkish) ───────────────────────────────────────────────
  { id: 'tr-m-01', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Yeni bir müşteri kiracısını nasıl hazırlarım?', anyOf: ['msp-portal'], playbook: 'm-onboard-client', mustMention: ['Müşteri Hazırla', 'URL Kısa Adı', 'Yönetici E-postası', 'davet e-postası otomatik olarak gönderilir'] },
  { id: 'tr-m-02', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Müşterinin yöneticisine davet e-postası gidiyor mu?', anyOf: ['msp-portal'], mustMention: ['davet e-postası otomatik olarak gönderilir', '7 gün'], mustNotSay: ['GÖNDERİLMEZ'] },
  { id: 'tr-m-03', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Portalı kendi markamla sunmak istiyorum, beyaz etiket nasıl yapılır?', anyOf: ['msp-whitelabel'], playbook: 'm-whitelabel', mustMention: ['Markaya Özel', 'Marka Adı', 'Birincil Marka Rengi', 'Markalamayı Kaydet'] },
  { id: 'tr-m-04', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Özel alan adı için DNS ayarlarını nasıl yaparım?', anyOf: ['msp-whitelabel'], mustMention: ['Özel Alan Adı', 'DNS ayarları için bizimle iletişime geçin'] },
  { id: 'tr-m-05', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'ConnectWise Manage bağlantısını nasıl kurarım, biletler otomatik açılsın', anyOf: ['msp-psa'], playbook: 'm-psa-connect', mustMention: ['Entegrasyonlar', 'Service Board ID', 'Company mapping', 'YALNIZCA kuruluşu eşlendikten sonra'] },
  { id: 'tr-m-06', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Halo PSA entegrasyonu için hangi bilgiler gerekiyor?', anyOf: ['msp-psa'], mustMention: ['Halo base URL', 'Client Secret'] },
  { id: 'tr-m-07', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'İş ortağı fiyatlandırmasını nereden görebilirim?', anyOf: ['msp-pricing'], playbook: 'm-partner-pricing', mustMention: ['İş Ortağı (MSSP) Fiyatlandırması', 'kullanıcı başına değil', 'sales@phishsimai.com'] },
  { id: 'tr-m-08', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Tüm müşterilerim için tek bir birleştirilmiş görünüm alabilir miyim?', anyOf: ['msp-reporting'], playbook: 'm-cross-client-reporting', mustMention: ['Genel Bakış', 'Uyum Kanıt Paketi'], mustNotSay: ['YOKTUR'] },
  { id: 'tr-m-09', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Sonuçları müşteriye nasıl teslim ederim?', anyOf: ['msp-reporting', 'compliance'], playbook: 'm-hand-results', mustMention: ['Uyum Kanıt Paketini İndir', 'Sigortaya hazır kanıt dışa aktar', 'Üye Davet Et'] },
  { id: 'tr-m-10', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Müşteri adına kampanyayı nasıl yürütürüm?', anyOf: ['msp-portal', 'campaigns'], playbook: 'm-run-campaigns-per-client', mustMention: ['Yönet', 'Switch Organization', 'Tümüne Gönder'] },
  { id: 'tr-m-11', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Hazırladığım şablonu bütün müşterilere nasıl gönderirim?', anyOf: ['msp-templates'], playbook: 'm-push-template', mustMention: ['Şablon Kütüphanesi', 'Yeni MSP Şablonu', 'Tümüne Gönder'] },
  { id: 'tr-m-12', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Müşteri limiti kaç? Daha fazla müşteri eklemek istiyorum', anyOf: ['msp-portal', 'msp-pricing'], mustMention: ['Müşteri Limiti', 'sales@phishsimai.com'] },
  { id: 'tr-m-13', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Bir müşteriyi geçici olarak askıya alabilir miyim?', anyOf: ['msp-portal'], mustMention: ['Askıya Al', 'Aktif Yap'] },
  { id: 'tr-m-14', locale: 'tr', audience: 'mssp', pathname: '/dashboard', q: 'MSP olarak nasıl kaydolurum?', anyOf: ['msp-portal'], playbook: 'm-register-partner', mustMention: ['PhishSim AI İş Ortağı Olun', 'MSP İş Ortağı Olarak Kaydol'] },
  { id: 'tr-m-15', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Etkinlik günlüğünde neler kaydediliyor?', anyOf: ['msp-reporting'], mustMention: ['Etkinlik Günlüğü', 'şablon gönderimleri'] },
  { id: 'tr-m-16', locale: 'tr', audience: 'mssp', pathname: '/campaigns', q: 'Müşterimin alan adını doğrulamadan kampanya gönderebilir miyim?', anyOf: ['setup-domain', 'campaigns'], mustMention: ['yalnızca doğruladığınız alan adlarına'] },
  { id: 'tr-m-17', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Müşterim için Otopilotu açsam yeterli mi? Ne yapıyor?', anyOf: ['ai-autopilot'], mustMention: ['Yapay Zekâ → Yapay Zekâ Otopilot', 'onay kapısı'] },
  { id: 'tr-m-18', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Müşteriye KVKK uyum kanıtını nasıl sunarım?', anyOf: ['compliance', 'msp-reporting'], playbook: 'm-hand-results', mustMention: ['Uyum Kanıt Paketini İndir', 'sertifika', 'PhishSim belgelendirme yapmaz'] },
  { id: 'tr-m-19', locale: 'tr', audience: 'mssp', pathname: '/settings', q: 'Müşterim için SMS ile smishing yapabilir miyim, hangi sağlayıcı destekleniyor?', anyOf: ['sms-gateway'], mustMention: ['Netgsm veya İleti Merkezi', 'Ayarlar → SMS'] },
  { id: 'tr-m-22', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Her müşteriyi kendi logosuyla sunabilir miyim? Raporlarda müşterinin markası çıksın', anyOf: ['msp-whitelabel'], playbook: 'm-whitelabel', mustMention: ['Marka', 'Logo URL', 'müşterinin kendi markası'] },
  { id: 'tr-m-23', locale: 'tr', audience: 'mssp', pathname: '/msp', q: 'Hangi müşterilerim riskli, tek ekranda görebilir miyim?', anyOf: ['msp-reporting'], mustMention: ['Genel Bakış', 'Riskli Müşteriler'] },

  // ─── MSSP partner (English) ───────────────────────────────────────────────
  { id: 'en-m-01', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'How do I onboard a new client tenant?', anyOf: ['msp-portal'], playbook: 'm-onboard-client', mustMention: ['Provision Customer', 'URL Slug', 'invitation e-mail is sent automatically'] },
  { id: 'en-m-02', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Set up white-label branding for my clients', anyOf: ['msp-whitelabel'], playbook: 'm-whitelabel', mustMention: ['White-Label', 'Brand Name', 'Save Branding'] },
  { id: 'en-m-03', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Connect ConnectWise so reported phish create tickets', anyOf: ['msp-psa'], playbook: 'm-psa-connect', mustMention: ['Integrations', 'Company mapping', 'ONLY after its org is mapped'] },
  { id: 'en-m-04', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Where is partner pricing? How much per seat?', anyOf: ['msp-pricing'], mustMention: ['not per seat', 'sales@phishsimai.com'] },
  { id: 'en-m-05', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Can I get a cross-client view for my QBR?', anyOf: ['msp-reporting'], playbook: 'm-cross-client-reporting', mustMention: ['Overview', 'Compliance Evidence Pack'], mustNotSay: ['NO single consolidated'] },
  { id: 'en-m-06', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'How do I hand the results to the client?', anyOf: ['msp-reporting'], playbook: 'm-hand-results', mustMention: ['Download Compliance Evidence Pack', 'Export insurance-ready evidence'] },
  { id: 'en-m-07', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Push my MSP template to all customers', anyOf: ['msp-templates'], playbook: 'm-push-template', mustMention: ['Template Library', 'Push to All'] },
  { id: 'en-m-10', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Can each client have its own logo on its reports and certificates?', anyOf: ['msp-whitelabel'], playbook: 'm-whitelabel', mustMention: ['Branding', 'Logo URL', 'Insurance Readiness Pack'] },
  { id: 'en-m-11', locale: 'en', audience: 'mssp', pathname: '/msp', q: 'Which of my clients are at risk — one screen?', anyOf: ['msp-reporting'], mustMention: ['Overview', 'At-Risk Clients'] },

  // ─── English, retail admin ────────────────────────────────────────────────
  { id: 'en-r-01', locale: 'en', audience: 'retail', pathname: '/dashboard', q: 'How do I get started? First 10 minutes.', anyOf: ['setup-register', 'dashboard'], playbook: 'r-first-10-minutes', mustMention: ['Settings → Domains', 'Add Employee', 'New Campaign'] },
  { id: 'en-r-02', locale: 'en', audience: 'retail', pathname: '/ai/autopilot', q: 'How do I turn on Autopilot and what are the safety rails?', anyOf: ['ai-autopilot'], playbook: 'r-autopilot-on', mustMention: ['Turn on Autopilot', 'Gentle', 'Pause Autopilot (emergency stop)', 'audit log'] },
  { id: 'en-r-03', locale: 'en', audience: 'retail', pathname: '/settings', q: 'How do I invite a colleague as admin?', anyOf: ['settings'], playbook: 'r-invite-colleague', mustMention: ['Invite Member', 'Create Invite Link', '7 days'] },
  { id: 'en-r-04', locale: 'en', audience: 'retail', pathname: '/dashboard', q: 'What does it cost per month?', anyOf: ['trial-billing'], mustMention: ['30-day free trial', 'no credit card', '50 / 100 / 250 users', 'annual equals 10 months'] },
  { id: 'en-r-05', locale: 'en', audience: 'retail', pathname: '/targets', q: 'Can I bulk import employees from a CSV?', anyOf: ['targets'], mustMention: ['Import CSV on Targets is live', 'comma or semicolon separated'], mustNotSay: ['CSV import is NOT available yet'] },
  { id: 'en-r-06', locale: 'en', audience: 'retail', pathname: '/compliance', q: 'Are we HIPAA certified after this? What can I show the auditor?', anyOf: ['compliance'], mustMention: ['HIPAA', 'Download Compliance Evidence Pack', 'not a certificate'] },
  { id: 'en-r-07', locale: 'en', audience: 'retail', pathname: '/campaigns', q: 'Simulation emails are landing in spam', anyOf: ['setup-allowlist'], mustMention: ['Advanced delivery', 'sim.phishsimai.com'] },
  { id: 'en-r-08', locale: 'en', audience: 'retail', pathname: '/dashboard', q: 'How do I switch the app to Turkish?', anyOf: ['language'], playbook: 'r-change-language', mustMention: ['top-right', 'saved to your account'] },
  { id: 'en-r-09', locale: 'en', audience: 'retail', pathname: '/dashboard', q: 'Have any of my employees\' passwords shown up in data breaches?', anyOf: ['dark-web'], mustMention: ['Dark Web Exposure', 'free on every plan', 'Human Risk Score'] },
  { id: 'en-r-10', locale: 'en', audience: 'retail', pathname: '/settings', q: 'How do I set up SMS smishing with my own Netgsm account?', anyOf: ['sms-gateway'], mustMention: ['Settings → SMS', 'Netgsm or İleti Merkezi', 'never sends from a shared account'] },
  { id: 'en-r-11', locale: 'en', audience: 'retail', pathname: '/ai/report-to-sim', q: 'Give my staff a one-click Report Phishing button in Outlook', anyOf: ['reporting-addins'], mustMention: ['Outlook add-in (manifest)', 'Zimbra Zimlet', 'Report Phishing'] },

  // ─── SIEM vendor quick-connect presets (PS-SIEM-PRESETS-01) ─────────────────
  { id: 'en-m-08', locale: 'en', audience: 'mssp', pathname: '/settings', q: 'Which SIEMs do you support, and how do I connect Splunk?', anyOf: ['siem-export'], mustMention: ['Splunk', 'Logsign', 'Custom'] },
  { id: 'tr-m-20', locale: 'tr', audience: 'mssp', pathname: '/settings', q: 'Hangi SIEM ürünlerini destekliyorsunuz? Logsign\'a nasıl bağlanırım?', anyOf: ['siem-export'], mustMention: ['Splunk', 'Logsign'] },
]
