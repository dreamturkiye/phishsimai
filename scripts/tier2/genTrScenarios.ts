// PS-TIER2 PR-2 — generate additional Turkish lookalike phishing scenarios toward ~500 total.
//
// TWO MODES:
//   (default) DETERMINISTIC composer — invented brands × scenario frames, fully offline, so the
//             batch is guaranteed lookalike-only, valid-schema and reproducible.
//   --llm     Uses the existing llmComplete chain (Cerebras → DeepInfra → Ollama) to draft more
//             scenarios in the SAME JSON schema (operator runs this with provider keys set to push
//             further toward 500). Every LLM item is still run through the SAME validation + dedupe.
//
// In BOTH modes: assertLookalikeOnly-equivalent scan (scanForRealBrands over visible copy + hrefs,
// Turkish-diacritic folded) drops any real-brand reference; schema-invalid items are dropped;
// duplicate subjects (vs the existing file AND within the batch) are dropped. Writes the merged,
// validated array back to server/trLookalikeTemplates.json.
//
// Usage:
//   npx tsx scripts/tier2/genTrScenarios.ts            # deterministic, writes the file
//   npx tsx scripts/tier2/genTrScenarios.ts --dry      # print counts, write nothing
//   npx tsx scripts/tier2/genTrScenarios.ts --llm 120  # add up to 120 LLM-drafted items too
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const ROOT = process.cwd();
import { validateTemplate, subjectKey, renderEmail, type TrTemplate } from "./scenarioLib";

const FILE = join(ROOT, "server/trLookalikeTemplates.json");

type Brand = { name: string; color: string; industry: string };
type Frame = {
  key: string; subject: string; heading: string; paragraphs: string[]; cta: string;
  infoRow?: string; learningMoment: string; attackType: TrTemplate["attackType"]; difficulty: TrTemplate["difficulty"];
};
type Category = { tag: string; brands: Brand[]; frames: Frame[] };

// INVENTED brands only (checked at validation time). Colors are brand-agnostic hexes.
const CATEGORIES: Category[] = [
  {
    tag: "kargo",
    brands: [
      { name: "Hızlı Kargo", color: "#E8541C", industry: "Logistics" },
      { name: "Anadolu Ekspres Kargo", color: "#0F766E", industry: "Logistics" },
      { name: "Marmara Lojistik", color: "#1D4ED8", industry: "Logistics" },
      { name: "Güven Taşımacılık", color: "#B91C1C", industry: "Logistics" },
      { name: "Yıldız Dağıtım", color: "#7C3AED", industry: "Logistics" },
    ],
    frames: [
      { key: "teslim-edilemedi", subject: "gönderiniz teslim edilemedi — adresinizi onaylayın", heading: "Gönderiniz teslim edilemedi", paragraphs: ["Adres bilgisi eksik olduğu için gönderiniz teslim edilemedi. İade edilmemesi için 24 saat içinde adresinizi onaylayın."], cta: "Adresimi onayla", infoRow: "<span style=\"color:#6b7280;\">Takip No:</span> <b>HK-8842019</b>", learningMoment: "Kargo firmaları adres onayını e-posta bağlantısıyla istemez; 24 saat baskısı ve tanımadığınız takip numarası uyarı işaretidir.", attackType: "link_click", difficulty: "easy" },
      { key: "gumruk-bedeli", subject: "gönderiniz için küçük bir gümrük bedeli bekliyor", heading: "Gümrük işlemi bekliyor", paragraphs: ["Yurt dışından gelen gönderiniz için düşük tutarlı bir işlem bedeli ödenmelidir. Gönderinizin iadesini önlemek için ödemeyi tamamlayın."], cta: "İşlemi tamamla", learningMoment: "Küçük tutarlı beklenmedik 'gümrük bedeli' istekleri kart bilgisi toplamaya yönelik klasik bir tuzaktır.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "kurye-randevu", subject: "kuryeniz yola çıktı — teslim saatinizi seçin", heading: "Teslimat saatinizi seçin", paragraphs: ["Kuryeniz bugün bölgenizde. Yeniden teslimat ücreti ödememek için uygun saat aralığınızı seçin."], cta: "Saat seç", learningMoment: "Acele ettiren 'saat seçin' bağlantıları, gerçek takip sayfası yerine sahte bir forma yönlendirebilir.", attackType: "link_click", difficulty: "easy" },
      { key: "paket-bekliyor", subject: "deponuzda bekleyen bir paketiniz var", heading: "Bekleyen paket bildirimi", paragraphs: ["Adınıza kayıtlı bir paket depomuzda bekliyor. Teslimat talimatını 48 saat içinde girmezseniz paket geri gönderilecektir."], cta: "Teslimatı planla", learningMoment: "Beklemediğiniz bir paket bildirimi geldiğinde gönderen alan adını kontrol edin; resmî kargo takibi uygulama veya resmî siteden yapılır.", attackType: "link_click", difficulty: "medium" },
      { key: "ek-belge", subject: "gönderiniz için teslimat formunu indirin", heading: "Teslimat formu", paragraphs: ["Gönderinizin tesliminde imza gerektiğinden ekteki teslimat formunu indirip doldurmanız gerekmektedir."], cta: "Formu görüntüle", learningMoment: "Kargo 'formu indir' ekleri, zararlı belge açtırmaya yönelik olabilir; beklemediğiniz ekleri açmayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "banka-benzeri",
    brands: [
      { name: "Anadolu Finans Birliği", color: "#0B5394", industry: "Finance" },
      { name: "Köprü Bankası", color: "#064E3B", industry: "Finance" },
      { name: "Nova Katılım", color: "#9A3412", industry: "Finance" },
      { name: "Zirve Finans", color: "#1E3A8A", industry: "Finance" },
      { name: "Pusula Bank", color: "#374151", industry: "Finance" },
    ],
    frames: [
      { key: "hesap-dogrula", subject: "hesabınızda olağan dışı giriş — doğrulama gerekli", heading: "Olağan dışı hesap hareketi", paragraphs: ["Hesabınıza tanımadığımız bir cihazdan giriş denemesi tespit edildi. Hesabınızı korumak için kimliğinizi hemen doğrulayın."], cta: "Hesabımı doğrula", learningMoment: "Bankalar 'hesabınızı doğrulayın' diye bağlantı göndermez; şüpheli girişleri resmî uygulamadan kontrol edin, bağlantıya tıklamayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "karti-blokeli", subject: "kartınız güvenlik nedeniyle geçici olarak kısıtlandı", heading: "Kartınız geçici olarak kısıtlandı", paragraphs: ["Güvenlik sistemimiz kartınızda riskli bir işlem tespit etti ve kartınızı geçici olarak kısıtladı. Kısıtlamayı kaldırmak için bilgilerinizi doğrulayın."], cta: "Kısıtlamayı kaldır", learningMoment: "Aciliyet + 'bilgilerinizi doğrulayın' kalıbı kimlik avının imzasıdır; şüphede resmî müşteri hizmetlerini arayın.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "odul-puan", subject: "biriken puanlarınız bu hafta sonu sona eriyor", heading: "Puanlarınız sona eriyor", paragraphs: ["Hesabınızda kullanılmayı bekleyen puanlar birikti. Puanlarınız hafta sonu silinmeden önce hesabınıza giriş yaparak değerlendirin."], cta: "Puanlarımı gör", learningMoment: "'Ödül/puan sona eriyor' aciliyeti, giriş bilgilerinizi sahte sayfaya girdirmek için kullanılır.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "ekstre-hazir", subject: "aylık hesap ekstreniz hazır", heading: "Hesap ekstreniz hazır", paragraphs: ["Bu ayki hesap ekstreniz görüntülenmeye hazır. Ekstrenizi güvenli bağlantı üzerinden inceleyebilirsiniz."], cta: "Ekstreyi görüntüle", learningMoment: "Ekstre bildirimlerinde bağlantıya tıklamak yerine bankanızın resmî uygulamasından giriş yapın.", attackType: "link_click", difficulty: "medium" },
      { key: "sozlesme-ek", subject: "güncel sözleşme bilgilerinizi ekte bulabilirsiniz", heading: "Sözleşme güncellemesi", paragraphs: ["Hesap sözleşmenizde yapılan güncellemeyi içeren belgeyi ekte bulabilirsiniz. Lütfen inceleyip onaylayın."], cta: "Belgeyi aç", learningMoment: "Bankadan geldiği iddia edilen beklenmedik sözleşme ekleri zararlı dosya içerebilir; açmadan önce doğrulayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "e-devlet-benzeri",
    brands: [
      { name: "Dijital Kamu Kapısı", color: "#B91C1C", industry: "Government" },
      { name: "e-Vatandaş Portalı", color: "#0F766E", industry: "Government" },
      { name: "Ulusal e-Başvuru", color: "#1D4ED8", industry: "Government" },
      { name: "Kamu Hizmet Ağı", color: "#374151", industry: "Government" },
      { name: "Resmî Bildirim Sistemi", color: "#7C2D12", industry: "Government" },
    ],
    frames: [
      { key: "ceza-bildirimi", subject: "adınıza kayıtlı bir idari işlem bildirimi", heading: "İdari işlem bildirimi", paragraphs: ["Adınıza kayıtlı bir idari işlem bulunmaktadır. İşlemin ayrıntılarını görüntülemek ve itiraz süresini kaçırmamak için giriş yapın."], cta: "Bildirimi görüntüle", learningMoment: "Resmî kurumlar e-posta bağlantısıyla giriş istemez; işlemlerinizi yalnızca resmî devlet portalından kontrol edin.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "destek-odemesi", subject: "başvurunuz onaylandı — ödeme bilgilerinizi girin", heading: "Başvurunuz onaylandı", paragraphs: ["Destek başvurunuz onaylanmıştır. Ödemenin hesabınıza aktarılabilmesi için bilgilerinizi doğrulamanız gerekmektedir."], cta: "Bilgilerimi gir", learningMoment: "'Ödeme için bilgilerinizi girin' istekleri, resmî görünümlü sahte sayfalarla bilgi toplamaya çalışır.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "belge-hazir", subject: "talep ettiğiniz belge hazır", heading: "Belgeniz hazır", paragraphs: ["Talep ettiğiniz resmî belge oluşturuldu. Belgenizi görüntülemek için sisteme giriş yapın."], cta: "Belgeye eriş", learningMoment: "Beklemediğiniz 'belgeniz hazır' bildirimlerinde bağlantı yerine resmî portala elle giriş yapın.", attackType: "link_click", difficulty: "medium" },
      { key: "randevu-onay", subject: "randevunuzu 24 saat içinde onaylayın", heading: "Randevu onayı gerekli", paragraphs: ["Oluşturduğunuz randevunun geçerli olması için 24 saat içinde onaylanması gerekmektedir. Onaylamazsanız randevunuz iptal edilecektir."], cta: "Randevuyu onayla", learningMoment: "Kısa süreli onay baskısı, acele ettirerek düşünmeden tıklatmayı amaçlar.", attackType: "link_click", difficulty: "easy" },
      { key: "tebligat-ek", subject: "elektronik tebligatınızı ekten indirin", heading: "Elektronik tebligat", paragraphs: ["Adınıza bir elektronik tebligat düzenlenmiştir. Tebligat belgesini ekten indirerek inceleyebilirsiniz."], cta: "Tebligatı aç", learningMoment: "Resmî tebligat ekleri taklit edilebilir; beklemediğiniz 'tebligat' eklerini açmadan kurumla doğrulayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "kurumsal-bt",
    brands: [
      { name: "BT Destek Masası", color: "#1E40AF", industry: "Corporate IT" },
      { name: "Bilişim Güvenlik Ekibi", color: "#0F766E", industry: "Corporate IT" },
      { name: "Sistem Yönetimi", color: "#374151", industry: "Corporate IT" },
      { name: "İç Hizmet Portalı", color: "#4338CA", industry: "Corporate IT" },
      { name: "Kurumsal BT", color: "#111827", industry: "Corporate IT" },
    ],
    frames: [
      { key: "parola-suresi", subject: "parolanızın süresi bugün doluyor", heading: "Parola süreniz doluyor", paragraphs: ["Kurumsal parolanızın geçerlilik süresi bugün sona eriyor. Hesabınıza erişiminizin kesilmemesi için parolanızı hemen yenileyin."], cta: "Parolamı yenile", learningMoment: "'Parolanız doluyor, yenileyin' bağlantıları kurumsal giriş bilgilerinizi toplamaya çalışır; yenilemeyi yalnızca bilinen iç sistemden yapın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "posta-kotasi", subject: "posta kutunuz doldu — hesabınız askıya alınabilir", heading: "Posta kutunuz dolu", paragraphs: ["E-posta kotanız dolmak üzere. Yeni ileti alabilmek ve hesabınızın askıya alınmaması için kotanızı artırın."], cta: "Kotayı artır", learningMoment: "'Posta kutunuz dolu' bildirimleri, giriş sayfası taklidiyle parola çalmanın yaygın yoludur.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "mfa-kayit", subject: "çok adımlı doğrulama kaydınızı tamamlayın", heading: "Güvenlik doğrulaması gerekli", paragraphs: ["Hesap güvenliğiniz için çok adımlı doğrulama kaydınızı bugün tamamlamanız gerekmektedir. Aksi halde erişiminiz kısıtlanacaktır."], cta: "Kaydı tamamla", learningMoment: "MFA kaydını yalnızca bilinen kurumsal portaldan yapın; e-postadaki bağlantı sahte olabilir.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "vpn-guncelle", subject: "uzaktan erişim ayarlarınızı güncelleyin", heading: "Uzaktan erişim güncellemesi", paragraphs: ["Uzaktan çalışma altyapımız güncellendi. Kesintisiz erişim için ayarlarınızı bugün güncelleyin."], cta: "Ayarları güncelle", learningMoment: "VPN/uzaktan erişim 'güncellemesi' istekleri kimlik bilgisi toplayabilir; BT ekibinizle doğrulayın.", attackType: "link_click", difficulty: "medium" },
      { key: "guncelleme-ek", subject: "zorunlu güvenlik güncellemesini yükleyin", heading: "Zorunlu güvenlik güncellemesi", paragraphs: ["Cihazınız için zorunlu bir güvenlik güncellemesi yayımlandı. Ekteki talimat dosyasını açarak güncellemeyi tamamlayın."], cta: "Talimatı aç", learningMoment: "'Güncellemeyi ekten yükleyin' istekleri zararlı dosya çalıştırmaya yöneliktir; güncellemeler merkezi olarak dağıtılır.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "ik",
    brands: [
      { name: "İnsan Kaynakları", color: "#9333EA", industry: "Human Resources" },
      { name: "İK Portalı", color: "#0F766E", industry: "Human Resources" },
      { name: "Özlük İşleri", color: "#1D4ED8", industry: "Human Resources" },
      { name: "Bordro Servisi", color: "#B91C1C", industry: "Human Resources" },
      { name: "Kariyer ve Gelişim", color: "#374151", industry: "Human Resources" },
    ],
    frames: [
      { key: "zam-bildirimi", subject: "yıllık ücret güncellemeniz onayınızı bekliyor", heading: "Ücret güncellemesi", paragraphs: ["Yıllık ücret güncellemeniz tamamlandı. Yeni ücret bilgilerinizi görüntülemek ve onaylamak için giriş yapın."], cta: "Bilgileri görüntüle", learningMoment: "Maaş/zam konulu mesajlar merakı kötüye kullanır; gönderen adresini ve bağlantıyı dikkatle kontrol edin.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "izin-onay", subject: "izin talebiniz hakkında işlem gerekiyor", heading: "İzin talebi güncellemesi", paragraphs: ["İzin talebinizle ilgili bir işlem bekleniyor. Talebinizi görüntülemek için İK portalına giriş yapın."], cta: "Talebi görüntüle", learningMoment: "İK portalına yalnızca bildiğiniz iç adresten girin; e-postadaki bağlantı sahte giriş sayfasına yönlendirebilir.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "politika-imza", subject: "yeni çalışan el kitabını okuyup onaylayın", heading: "Yeni el kitabı onayı", paragraphs: ["Güncellenen çalışan el kitabının tüm personel tarafından okunup onaylanması gerekmektedir. Lütfen bugün tamamlayın."], cta: "Oku ve onayla", learningMoment: "'Oku ve onayla' istekleri meşru görünür; yine de bağlantının kurum içi olduğundan emin olun.", attackType: "link_click", difficulty: "medium" },
      { key: "performans-ek", subject: "performans değerlendirme formunuz ekte", heading: "Performans değerlendirmesi", paragraphs: ["Dönemsel performans değerlendirme formunuz hazırlandı. Formu ekten indirip doldurmanız beklenmektedir."], cta: "Formu aç", learningMoment: "Beklemediğiniz 'form eki' dosyaları zararlı olabilir; İK ile doğrulamadan açmayın.", attackType: "attachment", difficulty: "hard" },
      { key: "anket-katilim", subject: "çalışan memnuniyeti anketine katılın", heading: "Çalışan memnuniyeti anketi", paragraphs: ["Kısa çalışan memnuniyeti anketimize katılmanız bizim için değerli. Anket birkaç dakika sürmektedir."], cta: "Ankete katıl", learningMoment: "Meşru anketler bile taklit edilebilir; giriş bilgisi istiyorsa durun ve doğrulayın.", attackType: "link_click", difficulty: "easy" },
    ],
  },
  {
    tag: "fatura-odeme",
    brands: [
      { name: "Dijital Fatura Merkezi", color: "#0369A1", industry: "Billing" },
      { name: "Ödeme Ağı", color: "#15803D", industry: "Billing" },
      { name: "Tahsilat Servisi", color: "#B91C1C", industry: "Billing" },
      { name: "Abonelik Yönetimi", color: "#6D28D9", industry: "Billing" },
      { name: "Hesap İşlemleri", color: "#374151", industry: "Billing" },
    ],
    frames: [
      { key: "fatura-gecikti", subject: "ödenmemiş faturanız bulunuyor", heading: "Ödenmemiş fatura", paragraphs: ["Hesabınıza ait ödenmemiş bir fatura bulunmaktadır. Hizmet kesintisini önlemek için ödemenizi en kısa sürede tamamlayın."], cta: "Faturayı öde", infoRow: "<span style=\"color:#6b7280;\">Fatura No:</span> <b>FT-2026-55213</b>", learningMoment: "Beklemediğiniz 'ödenmemiş fatura' uyarıları kart bilgisi toplamaya çalışır; tutarı resmî hesabınızdan doğrulayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "iade-bekliyor", subject: "adınıza bir iade tutarı bekliyor", heading: "İade tutarınız hazır", paragraphs: ["Yapılan bir işlem nedeniyle adınıza iade tutarı tanımlanmıştır. İadenin hesabınıza geçmesi için bilgilerinizi doğrulayın."], cta: "İadeyi al", learningMoment: "'Para iadesi' vaatleri, bilgilerinizi girdirmek için en çok kullanılan oltalardan biridir.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "abonelik-yenile", subject: "aboneliğiniz yarın yenilenecek", heading: "Abonelik yenileme bildirimi", paragraphs: ["Aboneliğiniz yarın otomatik olarak yenilenecektir. Yenilemeyi durdurmak veya ödeme yönteminizi güncellemek için giriş yapın."], cta: "Aboneliği yönet", learningMoment: "Otomatik yenileme uyarıları aceleyle tıklatmayı amaçlar; işlemi resmî hesabınızdan yönetin.", attackType: "link_click", difficulty: "easy" },
      { key: "makbuz-ek", subject: "ödeme makbuzunuz ekte", heading: "Ödeme makbuzu", paragraphs: ["Son işleminize ait makbuz ekte bulunmaktadır. Kayıtlarınız için makbuzu indirebilirsiniz."], cta: "Makbuzu aç", learningMoment: "Beklemediğiniz 'makbuz' ekleri zararlı belge olabilir; tanımadığınız işlem makbuzlarını açmayın.", attackType: "attachment", difficulty: "medium" },
      { key: "kart-guncelle", subject: "ödeme yönteminiz reddedildi — güncelleyin", heading: "Ödeme yöntemi güncellemesi", paragraphs: ["Son ödemeniz alınamadı. Hizmetinizin kesilmemesi için ödeme bilgilerinizi güncelleyin."], cta: "Bilgileri güncelle", learningMoment: "'Ödeme reddedildi, kartı güncelleyin' mesajları kart bilgisi çalmanın tipik yoludur.", attackType: "credential_harvest", difficulty: "hard" },
    ],
  },
  {
    tag: "bulut-depolama",
    brands: [
      { name: "VeriKasa", color: "#2563EB", industry: "Cloud Storage" },
      { name: "Bulut Arşiv", color: "#0F766E", industry: "Cloud Storage" },
      { name: "DosyaKutusu", color: "#7C3AED", industry: "Cloud Storage" },
      { name: "SecureBulut", color: "#111827", industry: "Cloud Storage" },
      { name: "Paylaşımlı Depo", color: "#B45309", industry: "Cloud Storage" },
    ],
    frames: [
      { key: "dosya-paylasildi", subject: "sizinle bir belge paylaşıldı", heading: "Sizinle bir belge paylaşıldı", paragraphs: ["Bir iş arkadaşınız sizinle bir belge paylaştı. Belgeyi görüntülemek için giriş yapın."], cta: "Belgeyi aç", learningMoment: "'Sizinle belge paylaşıldı' bildirimleri, sahte giriş sayfasıyla parola toplamanın en yaygın yoludur; göndereni doğrulayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "depolama-dolu", subject: "depolama alanınız doldu", heading: "Depolama alanınız dolu", paragraphs: ["Bulut depolama alanınız dolmak üzere. Dosyalarınızın senkronizasyonunun durmaması için alanınızı yükseltin."], cta: "Alanı yükselt", learningMoment: "'Depolama dolu' uyarıları giriş bilgisi istiyorsa durun; işlemi resmî uygulamadan yapın.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "erisim-istegi", subject: "bir klasöre erişim isteği onayınızı bekliyor", heading: "Erişim isteği", paragraphs: ["Paylaşımlı bir klasöre erişim isteği gönderildi. İsteği onaylamak veya reddetmek için giriş yapın."], cta: "İsteği görüntüle", learningMoment: "Beklemediğiniz erişim istekleri, tıklatarak giriş sayfasına yönlendirmeyi amaçlayabilir.", attackType: "link_click", difficulty: "medium" },
      { key: "oturum-suresi", subject: "oturumunuzun süresi doldu — yeniden giriş yapın", heading: "Oturum süresi doldu", paragraphs: ["Güvenlik nedeniyle oturumunuz sonlandırıldı. Dosyalarınıza erişmeye devam etmek için yeniden giriş yapın."], cta: "Yeniden giriş yap", learningMoment: "'Oturum doldu, yeniden giriş yapın' kalıbı sahte giriş sayfasına yönlendirmenin klasik yemidir.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "yedek-ek", subject: "yedekleme raporunuz ekte", heading: "Yedekleme raporu", paragraphs: ["Hesabınızın haftalık yedekleme raporu ekte bulunmaktadır. Ayrıntılar için raporu inceleyebilirsiniz."], cta: "Raporu aç", learningMoment: "Beklemediğiniz 'rapor' ekleri zararlı olabilir; açmadan önce kaynağı doğrulayın.", attackType: "attachment", difficulty: "medium" },
    ],
  },
  {
    tag: "sosyal-medya",
    brands: [
      { name: "BağlantıAğı", color: "#1D4ED8", industry: "Social Media" },
      { name: "İş Ağı Platformu", color: "#0F766E", industry: "Social Media" },
      { name: "FotoAkış", color: "#DB2777", industry: "Social Media" },
      { name: "SosyalAğ", color: "#4338CA", industry: "Social Media" },
      { name: "Paylaşım Topluluğu", color: "#B45309", industry: "Social Media" },
    ],
    frames: [
      { key: "giris-uyari", subject: "hesabınıza yeni bir cihazdan giriş yapıldı", heading: "Yeni cihaz girişi", paragraphs: ["Hesabınıza tanımadığımız bir cihazdan giriş yapıldı. Siz değilseniz hesabınızı hemen güvene alın."], cta: "Hesabımı güvene al", learningMoment: "'Yeni cihaz girişi' uyarıları paniğe sürükleyip sahte giriş sayfasına yönlendirir; uygulamadan kontrol edin.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "baglanti-istegi", subject: "bir bağlantı isteğiniz ve bekleyen mesajlarınız var", heading: "Bekleyen istekleriniz var", paragraphs: ["Profilinizde bekleyen bir bağlantı isteği ve okunmamış mesajlar bulunuyor. Görüntülemek için giriş yapın."], cta: "İstekleri gör", learningMoment: "Merak uyandıran bildirimler giriş bilgisi toplamak için sahte sayfaya yönlendirebilir.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "hesap-dogrulama", subject: "hesabınız doğrulanmazsa askıya alınacak", heading: "Hesap doğrulama gerekli", paragraphs: ["Topluluk kurallarına uyum kapsamında hesabınızın doğrulanması gerekmektedir. 48 saat içinde doğrulamazsanız hesabınız askıya alınacaktır."], cta: "Hesabı doğrula", learningMoment: "'Doğrulamazsan askıya alınır' tehdidi kimlik avının klasik baskı taktiğidir.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "etiket-bildirimi", subject: "bir gönderide sizden bahsedildi", heading: "Bir gönderide etiketlendiniz", paragraphs: ["Bir gönderide sizden bahsedildi. Gönderiyi görüntülemek için giriş yapın."], cta: "Gönderiyi gör", learningMoment: "Bildirim bağlantıları sahte giriş sayfasına gidebilir; doğrudan uygulamadan bakın.", attackType: "link_click", difficulty: "easy" },
      { key: "telif-uyari", subject: "içeriğiniz hakkında telif bildirimi", heading: "Telif hakkı bildirimi", paragraphs: ["Paylaştığınız bir içerik hakkında telif hakkı bildirimi alındı. İtiraz etmek için ekteki formu doldurun."], cta: "İtiraz formunu aç", learningMoment: "'Telif ihlali' korkutması ekli form açtırmaya yöneliktir; beklemediğiniz ekleri açmayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "kurumsal-duyuru",
    brands: [
      { name: "Kurumsal İletişim", color: "#111827", industry: "Corporate" },
      { name: "Genel Müdürlük", color: "#1E3A8A", industry: "Corporate" },
      { name: "İç Duyuru", color: "#0F766E", industry: "Corporate" },
      { name: "Yönetim Ofisi", color: "#7C2D12", industry: "Corporate" },
      { name: "Çalışan Hizmetleri", color: "#4338CA", industry: "Corporate" },
    ],
    frames: [
      { key: "toplanti-davet", subject: "zorunlu bilgilendirme toplantısına davetlisiniz", heading: "Zorunlu toplantı daveti", paragraphs: ["Tüm personelin katılması gereken bir bilgilendirme toplantısı planlandı. Katılımınızı teyit etmek için giriş yapın."], cta: "Katılımı teyit et", learningMoment: "'Zorunlu toplantı' davetleri meşru görünür; giriş bilgisi istendiğinde durup doğrulayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "prim-duyuru", subject: "yıl sonu prim ödemeleri hakkında duyuru", heading: "Yıl sonu prim duyurusu", paragraphs: ["Yıl sonu prim ödemelerine ilişkin ayrıntıları içeren duyuruyu görüntülemek için giriş yapın."], cta: "Duyuruyu gör", learningMoment: "Para konulu duyurular dikkatinizi dağıtır; gönderen ve bağlantıyı mutlaka kontrol edin.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "politika-degisiklik", subject: "çalışma düzeni değişikliği — bilgilendirme", heading: "Çalışma düzeni değişikliği", paragraphs: ["Çalışma düzeninde yapılan değişikliklerle ilgili bilgilendirmeyi incelemeniz gerekmektedir. Ayrıntılar için bağlantıya tıklayın."], cta: "Bilgilendirmeyi oku", learningMoment: "Meşru görünen duyurularda bile bağlantının kurum içi olduğunu doğrulayın.", attackType: "link_click", difficulty: "medium" },
      { key: "organizasyon-ek", subject: "yeni organizasyon şeması ekte", heading: "Yeni organizasyon şeması", paragraphs: ["Güncellenen organizasyon şemasını ekte bulabilirsiniz. Lütfen inceleyin."], cta: "Şemayı aç", learningMoment: "Beklemediğiniz 'organizasyon şeması' ekleri zararlı dosya olabilir; açmadan doğrulayın.", attackType: "attachment", difficulty: "hard" },
      { key: "anket-duyuru", subject: "ofis olanakları anketine katılımınız rica olunur", heading: "Ofis olanakları anketi", paragraphs: ["Çalışma ortamını iyileştirmek için kısa bir ankete katılımınızı rica ederiz. Anket birkaç dakikanızı alacaktır."], cta: "Ankete katıl", learningMoment: "İç anket gibi görünen bağlantılar da sahte olabilir; giriş bilgisi istiyorsa şüphelenin.", attackType: "link_click", difficulty: "easy" },
    ],
  },
  {
    tag: "vpn-uzaktan-erisim",
    brands: [
      { name: "UzakErişim Ağı", color: "#1E40AF", industry: "Remote Access" },
      { name: "Güvenli Tünel", color: "#0F766E", industry: "Remote Access" },
      { name: "BağlantıKapısı", color: "#4338CA", industry: "Remote Access" },
      { name: "Ofis Dışı Erişim", color: "#7C2D12", industry: "Remote Access" },
      { name: "Kurumsal VPN Servisi", color: "#111827", industry: "Remote Access" },
    ],
    frames: [
      { key: "sertifika-yenile", subject: "VPN sertifikanız yarın sona eriyor — yenileyin", heading: "VPN sertifikanız sona eriyor", paragraphs: ["Uzaktan erişim sertifikanızın geçerlilik süresi yarın doluyor. Bağlantınızın kesilmemesi için sertifikanızı bugün yenileyin."], cta: "Sertifikayı yenile", learningMoment: "Sertifika veya erişim 'yenileme' bağlantıları kurumsal giriş bilgilerinizi toplamaya çalışır; yenilemeyi yalnızca bilinen iç sistemden yapın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "yeni-istemci", subject: "yeni uzaktan erişim istemcisini kurun", heading: "Yeni erişim istemcisi", paragraphs: ["Uzaktan erişim altyapımız yenilendi. Kesintisiz bağlanabilmeniz için yeni istemciyi bugün kurmanız gerekiyor."], cta: "İstemciyi kur", learningMoment: "'Yeni istemci kurun' istekleri sahte kurulum sayfasına veya zararlı dosyaya yönlendirebilir; kurulumları yalnızca BT ekibinizden alın.", attackType: "link_click", difficulty: "easy" },
      { key: "oturum-dogrula", subject: "uzak oturumunuz doğrulanmayı bekliyor", heading: "Oturum doğrulaması gerekli", paragraphs: ["Uzaktan bağlantınız beklemede. Oturumu başlatmak için kimliğinizi doğrulamanız gerekiyor."], cta: "Oturumu doğrula", learningMoment: "Beklenmedik 'oturum doğrulama' istekleri kimlik bilgisi toplamak için tasarlanır; işlemleri yalnızca bilinen iç portaldan yapın.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "erisim-engellendi", subject: "uzaktan erişiminiz güvenlik nedeniyle engellendi", heading: "Erişiminiz engellendi", paragraphs: ["Hesabınızda olağan dışı bir bağlantı tespit edildiğinden uzaktan erişiminiz geçici olarak engellendi. Engeli kaldırmak için giriş yapın."], cta: "Engeli kaldır", learningMoment: "Aciliyet ile 'engeli kaldırın' kalıbı kimlik avının klasik baskı taktiğidir; şüphede BT ekibinizle doğrulayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "yapilandirma-ek", subject: "uzaktan erişim yapılandırma dosyanız ekte", heading: "Yapılandırma dosyası", paragraphs: ["Bilgisayarınızın uzaktan erişim ayarları için gerekli yapılandırma dosyası ektedir. Dosyayı açarak kurulumu tamamlayın."], cta: "Dosyayı aç", learningMoment: "Beklemediğiniz 'yapılandırma dosyası' ekleri zararlı olabilir; açmadan önce BT ekibinizle doğrulayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "anket-odul",
    brands: [
      { name: "Ödül Dünyası", color: "#DB2777", industry: "Survey & Rewards" },
      { name: "Puan Kazan", color: "#15803D", industry: "Survey & Rewards" },
      { name: "Anket Merkezi", color: "#0369A1", industry: "Survey & Rewards" },
      { name: "Çekiliş Kulübü", color: "#B45309", industry: "Survey & Rewards" },
      { name: "Hediye Kapısı", color: "#6D28D9", industry: "Survey & Rewards" },
    ],
    frames: [
      { key: "cekilis-kazandin", subject: "tebrikler, çekilişte hediye kazandınız", heading: "Hediye kazandınız", paragraphs: ["Düzenlediğimiz çekilişte adınız hediyeye hak kazandı. Hediyenizi teslim alabilmek için bilgilerinizi doğrulayın."], cta: "Hediyemi al", learningMoment: "'Çekiliş kazandınız' mesajları bilgilerinizi veya kart detaylarınızı girdirmek için en sık kullanılan tuzaklardandır.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "kisa-anket", subject: "2 dakikalık anketi doldurun, puan kazanın", heading: "Kısa anket, anında puan", paragraphs: ["Kısa bir memnuniyet anketini dolduran herkese puan hediye ediyoruz. Puanlarınızı almak için ankete katılın."], cta: "Ankete başla", learningMoment: "Ödül vaadiyle gelen anket bağlantıları sahte giriş sayfasına yönlendirebilir; giriş bilgisi istiyorsa durun ve doğrulayın.", attackType: "link_click", difficulty: "easy" },
      { key: "odul-suresi", subject: "kazandığınız ödülün süresi doluyor", heading: "Ödülünüzün süresi doluyor", paragraphs: ["Hesabınızda kullanılmayı bekleyen bir ödül bulunuyor. Ödülünüz silinmeden önce bilgilerinizi girerek teslim alın."], cta: "Ödülü teslim al", learningMoment: "Aciliyet ve ödül kombinasyonu, düşünmeden tıklatmayı amaçlayan klasik bir baskı yöntemidir.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "puan-dogrula", subject: "biriken puanlarınızı doğrulayın", heading: "Puanlarınızı doğrulayın", paragraphs: ["Hesabınızda biriken puanların geçerli sayılması için doğrulama yapmanız gerekiyor. Doğrulamazsanız puanlarınız iptal edilecektir."], cta: "Puanları doğrula", learningMoment: "'Puanlarınızı doğrulayın' istekleri giriş bilgisi toplamaya yöneliktir; işlemi yalnızca resmî uygulamadan yapın.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "katilim-ek", subject: "anket katılım belgenizi ekten indirin", heading: "Katılım belgesi", paragraphs: ["Ankete katılımınız için hazırlanan belge ektedir. Belgeyi indirerek ödül kodunuzu görüntüleyebilirsiniz."], cta: "Belgeyi aç", learningMoment: "Beklemediğiniz 'ödül kodu' veya belge ekleri zararlı dosya olabilir; açmadan önce kaynağı doğrulayın.", attackType: "attachment", difficulty: "medium" },
    ],
  },
  {
    tag: "guvenlik-uyari",
    brands: [
      { name: "Güvenlik Merkezi", color: "#B91C1C", industry: "Security Alert" },
      { name: "Hesap Koruma", color: "#111827", industry: "Security Alert" },
      { name: "Tehdit Bildirimi", color: "#7C2D12", industry: "Security Alert" },
      { name: "Dijital Güvenlik", color: "#0F766E", industry: "Security Alert" },
      { name: "Koruma Servisi", color: "#1E3A8A", industry: "Security Alert" },
    ],
    frames: [
      { key: "sifre-sizdi", subject: "parolanız bir veri sızıntısında görüldü", heading: "Parolanız açığa çıkmış olabilir", paragraphs: ["Güvenlik taramamız parolanızın bir veri sızıntısı listesinde yer aldığını tespit etti. Hesabınızı korumak için parolanızı hemen değiştirin."], cta: "Parolamı değiştir", learningMoment: "'Parolanız sızdı, hemen değiştirin' uyarıları sahte giriş sayfasına yönlendirmenin yaygın yoludur; parolayı yalnızca resmî siteden değiştirin.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "supheli-giris", subject: "hesabınızda şüpheli bir etkinlik durduruldu", heading: "Şüpheli etkinlik durduruldu", paragraphs: ["Hesabınızda şüpheli bir etkinlik tespit edip geçici olarak durdurduk. Erişiminizi sürdürmek için kimliğinizi doğrulayın."], cta: "Kimliğimi doğrula", learningMoment: "Panik yaratan güvenlik uyarıları kimlik bilgisi toplamak için tasarlanır; işlemlerinizi yalnızca resmî uygulamadan kontrol edin.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "cihaz-tarama", subject: "cihazınızda risk tespit edildi — tarama yapın", heading: "Cihazınızda risk tespit edildi", paragraphs: ["Yapılan kontrolde cihazınızda bir güvenlik riski belirlendi. Riski gidermek için güvenlik taramasını başlatın."], cta: "Taramayı başlat", learningMoment: "'Cihazınızda virüs var, tarayın' uyarıları sahte araç yükletmeye yöneliktir; yalnızca kurumsal güvenlik yazılımınıza güvenin.", attackType: "link_click", difficulty: "easy" },
      { key: "oturum-kapat", subject: "tüm cihazlardan çıkış yapıldı — yeniden giriş yapın", heading: "Güvenlik için çıkış yapıldı", paragraphs: ["Güvenlik önlemi olarak tüm cihazlardaki oturumlarınız kapatıldı. Hesabınıza erişmek için yeniden giriş yapmanız gerekiyor."], cta: "Yeniden giriş yap", learningMoment: "'Tüm cihazlardan çıkış yapıldı' kalıbı sizi hemen bir giriş sayfasına yönlendirmek için kullanılır; uygulamadan kontrol edin.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "rapor-ek", subject: "güvenlik tarama raporunuz ekte", heading: "Güvenlik tarama raporu", paragraphs: ["Hesabınız için hazırlanan güvenlik tarama raporu ektedir. Tespit edilen riskleri görmek için raporu açın."], cta: "Raporu aç", learningMoment: "Beklemediğiniz 'güvenlik raporu' ekleri zararlı belge olabilir; açmadan önce kaynağı doğrulayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "kargo",
    brands: [
      { name: "Hızlı Teslimat Ağı", color: "#EA580C", industry: "Logistics" },
      { name: "Kıta Kargo", color: "#0F766E", industry: "Logistics" },
      { name: "Express Dağıtım", color: "#1D4ED8", industry: "Logistics" },
      { name: "Rota Lojistik", color: "#B91C1C", industry: "Logistics" },
      { name: "Taşıma Noktası", color: "#7C3AED", industry: "Logistics" },
    ],
    frames: [
      { key: "sube-teslim", subject: "paketiniz şubeye bırakıldı — teslim kodunuzu alın", heading: "Paketiniz şubede", paragraphs: ["Gönderiniz adresinize teslim edilemediği için en yakın şubeye bırakıldı. Teslim kodunuzu almak için bilgilerinizi girin."], cta: "Teslim kodunu al", infoRow: "<span style=\"color:#6b7280;\">Takip No:</span> <b>KT-7731204</b>", learningMoment: "Şube veya teslim kodu istekleri sahte forma yönlendirebilir; takip işlemini yalnızca resmî uygulamadan yapın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "yeniden-teslimat", subject: "ikinci teslimat denemesi için onay gerekli", heading: "İkinci teslimat denemesi", paragraphs: ["İlk teslimat denemesi başarısız oldu. Kuryenin tekrar gelmesi için teslimatı onaylamanız gerekiyor."], cta: "Teslimatı onayla", learningMoment: "Yeniden teslimat 'onayı' acele ettirerek sahte sayfaya tıklatmayı hedefler; gönderen alan adını kontrol edin.", attackType: "link_click", difficulty: "easy" },
      { key: "adres-degisiklik", subject: "teslimat adresinizde uyuşmazlık var", heading: "Adres uyuşmazlığı", paragraphs: ["Gönderinizin adresinde bir uyuşmazlık tespit edildi. Doğru adrese teslimat için bilgilerinizi güncelleyin."], cta: "Adresi güncelle", learningMoment: "'Adres uyuşmazlığı' bildirimleri bilgi toplamaya yönelik olabilir; gönderen alan adını ve takip numarasını kontrol edin.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "teslimat-ucreti", subject: "küçük bir yeniden teslimat ücreti bekliyor", heading: "Yeniden teslimat ücreti", paragraphs: ["Başarısız teslimat nedeniyle düşük tutarlı bir yeniden teslimat ücreti oluştu. Gönderinizin iadesini önlemek için ödemeyi tamamlayın."], cta: "Ücreti öde", learningMoment: "Beklenmedik ve küçük tutarlı 'teslimat ücreti' istekleri kart bilgisi toplamanın klasik tuzağıdır.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "irsaliye-ek", subject: "gönderinize ait irsaliye ekte", heading: "İrsaliye belgesi", paragraphs: ["Gönderinize ait irsaliye belgesi ektedir. Teslim sırasında ibraz etmek üzere belgeyi indirebilirsiniz."], cta: "Belgeyi aç", learningMoment: "Beklemediğiniz 'irsaliye' veya fatura ekleri zararlı dosya olabilir; açmadan önce doğrulayın.", attackType: "attachment", difficulty: "medium" },
    ],
  },
  {
    tag: "banka-benzeri",
    brands: [
      { name: "Meridyen Bankası", color: "#0B5394", industry: "Finance" },
      { name: "Körfez Finans", color: "#064E3B", industry: "Finance" },
      { name: "Zümrüt Katılım", color: "#9A3412", industry: "Finance" },
      { name: "Ege Finans Birliği", color: "#1E3A8A", industry: "Finance" },
      { name: "Başkent Bank", color: "#374151", industry: "Finance" },
    ],
    frames: [
      { key: "iban-dogrula", subject: "hesap IBAN bilginizi doğrulamanız gerekiyor", heading: "IBAN doğrulaması gerekli", paragraphs: ["Sisteme kayıtlı IBAN bilginizin güncelliğini doğrulamanız gerekiyor. Doğrulamazsanız adınıza gelen havaleler iade edilebilir."], cta: "IBAN'ı doğrula", learningMoment: "Bankalar IBAN'ınızı e-posta bağlantısıyla doğrulatmaz; bu tür istekler bilgi toplamaya yöneliktir.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "limit-artis", subject: "kart limit artış talebiniz onaya hazır", heading: "Limit artışı onayınızı bekliyor", paragraphs: ["Kart limit artış talebiniz değerlendirildi. Artışı tamamlamak için giriş yaparak onaylayın."], cta: "Talebi onayla", learningMoment: "Beklemediğiniz 'limit artışı' bildirimleri merakı kötüye kullanır; işlemi yalnızca resmî uygulamadan kontrol edin.", attackType: "credential_harvest", difficulty: "easy" },
      { key: "mobil-onay", subject: "mobil bankacılık girişiniz onay bekliyor", heading: "Mobil giriş onayı", paragraphs: ["Mobil bankacılık uygulamanıza yeni bir cihaz tanımlama isteği var. Siz yaptıysanız onaylayın, aksi halde hesabınızı güvene alın."], cta: "İsteği görüntüle", learningMoment: "'Cihaz tanımlama' bildirimleri paniğe sürükleyip sahte giriş sayfasına yönlendirir; yalnızca resmî uygulamadan kontrol edin.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "havale-bilgi", subject: "adınıza gelen havale beklemede", heading: "Bekleyen havale", paragraphs: ["Adınıza bir havale gönderildi ancak hesap bilgileriniz doğrulanmadığı için beklemede. Tutarı almak için bilgilerinizi doğrulayın."], cta: "Havaleyi al", learningMoment: "'Bekleyen para' vaatleri bilgilerinizi girdirmek için kullanılan en yaygın oltalardandır.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "dekont-ek", subject: "işleminize ait dekont ekte", heading: "İşlem dekontu", paragraphs: ["Son işleminize ait dekont ektedir. Kayıtlarınız için dekontu inceleyebilirsiniz."], cta: "Dekontu aç", learningMoment: "Beklemediğiniz 'dekont' ekleri zararlı belge olabilir; tanımadığınız işlemlerin eklerini açmayın.", attackType: "attachment", difficulty: "medium" },
    ],
  },
  {
    tag: "fatura-odeme",
    brands: [
      { name: "Fatura Noktası", color: "#0369A1", industry: "Billing" },
      { name: "Ödeme Kapısı", color: "#15803D", industry: "Billing" },
      { name: "Tahsilat Merkezi", color: "#B91C1C", industry: "Billing" },
      { name: "Abonelik Servisi", color: "#6D28D9", industry: "Billing" },
    ],
    frames: [
      { key: "son-uyari", subject: "faturanız için son ödeme uyarısı", heading: "Son ödeme uyarısı", paragraphs: ["Vadesi geçen faturanız için son uyarı niteliğindeki bu bildirimde, hizmet kesintisini önlemek adına ödemenizi bugün tamamlamanız gerekmektedir."], cta: "Hemen öde", infoRow: "<span style=\"color:#6b7280;\">Fatura No:</span> <b>FT-2026-90817</b>", learningMoment: "'Son uyarı' aciliyeti kart bilgisi girdirmeye yöneliktir; tutarı yalnızca resmî hesabınızdan doğrulayın.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "otomatik-talimat", subject: "otomatik ödeme talimatınız iptal edildi", heading: "Otomatik ödeme iptal edildi", paragraphs: ["Hesabınızdaki otomatik ödeme talimatı iptal edildi. Hizmetinizin aksamaması için talimatı yeniden tanımlayın."], cta: "Talimatı tanımla", learningMoment: "'Talimat iptal edildi, yeniden tanımlayın' mesajları ödeme bilgisi toplamaya çalışır.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "fazla-tahsilat", subject: "hesabınızdan fazla tahsilat yapıldı", heading: "Fazla tahsilat iadesi", paragraphs: ["Yapılan bir işlemde hesabınızdan fazla tahsilat gerçekleştiği belirlendi. Fazla tutarın iadesi için bilgilerinizi girin."], cta: "İadeyi başlat", learningMoment: "'Fazla tahsilat iadesi' vaatleri bilgi girdirmek için kullanılan klasik tuzaklardandır.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "donem-faturasi-ek", subject: "dönem faturanız ekte", heading: "Dönem faturası", paragraphs: ["Döneme ait faturanız ektedir. Ayrıntılar için belgeyi görüntüleyebilirsiniz."], cta: "Faturayı aç", learningMoment: "Beklemediğiniz 'fatura' ekleri zararlı dosya olabilir; açmadan önce kaynağı doğrulayın.", attackType: "attachment", difficulty: "medium" },
    ],
  },
  {
    tag: "kurumsal-bt",
    brands: [
      { name: "Teknik Destek Birimi", color: "#1E40AF", industry: "Corporate IT" },
      { name: "Ağ Yönetimi", color: "#0F766E", industry: "Corporate IT" },
      { name: "Yardım Masası", color: "#374151", industry: "Corporate IT" },
      { name: "Bilgi İşlem", color: "#4338CA", industry: "Corporate IT" },
    ],
    frames: [
      { key: "hesap-birlestir", subject: "hesaplarınız yeni sisteme taşınıyor — doğrulayın", heading: "Hesap taşıma işlemi", paragraphs: ["Kurumsal hesaplarınız yeni sisteme taşınıyor. Erişiminizin kaybolmaması için hesabınızı doğrulamanız gerekiyor."], cta: "Hesabı doğrula", learningMoment: "'Sisteme taşıma' bahaneleri kurumsal giriş bilgilerini toplamaya yöneliktir; yalnızca bilinen iç portaldan işlem yapın.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "disk-temizlik", subject: "disk alanınız kritik seviyede", heading: "Disk alanınız doluyor", paragraphs: ["Cihazınızın disk alanı kritik seviyeye ulaştı. Performans sorunlarını önlemek için temizlik aracını çalıştırın."], cta: "Aracı çalıştır", learningMoment: "'Disk dolu, aracı çalıştır' istekleri sahte araç yükletebilir; temizliği yalnızca BT ekibinizle yapın.", attackType: "link_click", difficulty: "easy" },
      { key: "yazilim-lisans", subject: "yazılım lisansınızı bugün yenileyin", heading: "Lisans yenileme gerekli", paragraphs: ["Kullandığınız kurumsal yazılımın lisansı bugün sona eriyor. Kesintisiz kullanım için lisansınızı yenileyin."], cta: "Lisansı yenile", learningMoment: "Beklemediğiniz 'lisans yenileme' istekleri kimlik bilgisi toplayabilir; BT ekibinizle doğrulayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "kurulum-ek", subject: "zorunlu istemci kurulum dosyası ekte", heading: "Zorunlu kurulum dosyası", paragraphs: ["Cihazınıza kurulması gereken zorunlu bir istemci dosyası ektedir. Kurulumu tamamlamak için dosyayı açın."], cta: "Dosyayı aç", learningMoment: "'Kurulum dosyasını ekten açın' istekleri zararlı yazılım çalıştırmaya yöneliktir; kurulumlar merkezi olarak dağıtılır.", attackType: "attachment", difficulty: "hard" },
    ],
  },
  {
    tag: "e-devlet-benzeri",
    brands: [
      { name: "Ulusal Başvuru Kapısı", color: "#B91C1C", industry: "Government" },
      { name: "Kamu Bildirim Portalı", color: "#0F766E", industry: "Government" },
      { name: "Vatandaş Hizmetleri", color: "#1D4ED8", industry: "Government" },
      { name: "Resmî İşlem Merkezi", color: "#7C2D12", industry: "Government" },
    ],
    frames: [
      { key: "vergi-iade", subject: "adınıza bir vergi iadesi tanımlandı", heading: "Vergi iadesi tanımlandı", paragraphs: ["Yapılan değerlendirmede adınıza bir iade tutarı tanımlanmıştır. İadenin hesabınıza aktarılabilmesi için bilgilerinizi doğrulayın."], cta: "İade bilgisi gir", learningMoment: "'Vergi iadesi' bildirimleri resmî görünümlü sahte sayfalarla bilgi toplamaya çalışır; işlemleri yalnızca resmî portaldan yapın.", attackType: "credential_harvest", difficulty: "hard" },
      { key: "basvuru-eksik", subject: "başvurunuzda eksik belge var", heading: "Başvurunuzda eksik belge", paragraphs: ["Yaptığınız başvuruda eksik belge tespit edildi. Başvurunuzun iptal olmaması için eksik bilgileri tamamlayın."], cta: "Eksikleri tamamla", learningMoment: "'Başvurunuz eksik' baskısı acele ettirerek bilgi girdirmeyi amaçlar; resmî portala elle giriş yapın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "harc-odeme", subject: "işleminiz için harç ödemesi bekliyor", heading: "Harç ödemesi gerekli", paragraphs: ["Başlattığınız resmî işlemin tamamlanması için düşük tutarlı bir harç ödenmesi gerekmektedir. İşleminizin iptal olmaması için ödemeyi yapın."], cta: "Harcı öde", learningMoment: "Beklenmedik 'harç ödemesi' istekleri kart bilgisi toplamaya yönelik olabilir; işlemi resmî kurum sitesinden doğrulayın.", attackType: "credential_harvest", difficulty: "medium" },
      { key: "resmi-yazi-ek", subject: "adınıza düzenlenen resmî yazıyı ekten indirin", heading: "Resmî yazı", paragraphs: ["Adınıza resmî bir yazı düzenlenmiştir. Belgeyi ekten indirerek inceleyebilirsiniz."], cta: "Yazıyı aç", learningMoment: "Resmî 'yazı' veya tebligat ekleri taklit edilebilir; beklemediğiniz ekleri açmadan önce kurumla doğrulayın.", attackType: "attachment", difficulty: "hard" },
    ],
  },
];

function compose(): TrTemplate[] {
  const out: TrTemplate[] = [];
  for (const cat of CATEGORIES) {
    for (const brand of cat.brands) {
      for (const f of cat.frames) {
        const htmlBody = renderEmail({ brand: brand.name, color: brand.color, heading: f.heading, paragraphs: f.paragraphs, ctaLabel: f.cta, infoRow: f.infoRow });
        out.push({
          name: `${brand.name} — ${f.heading}`,
          subject: `{{FirstName}}, ${brand.name}: ${f.subject}`,
          senderName: brand.name,
          htmlBody,
          difficulty: f.difficulty,
          attackType: f.attackType,
          language: "tr",
          industry: brand.industry,
          tags: ["tr", "lookalike", cat.tag, f.key],
          isBuiltIn: true,
          isShared: false,
          orgId: null,
          createdByUserId: null,
          learningMoment: f.learningMoment,
        });
      }
    }
  }
  return out;
}

async function llmDraft(count: number, existingSubjects: Set<string>): Promise<TrTemplate[]> {
  const { llmComplete } = await import("../../server/os/llmChat");
  const { guardrailPromptRules } = await import("../../server/ai/_core/guardrails");
  const results: TrTemplate[] = [];
  const cats = CATEGORIES.map((c) => c.tag).join(", ");
  while (results.length < count) {
    const prompt = [
      guardrailPromptRules("tr"),
      `Üret: Türkçe, kurgusal/benzer-marka oltalama simülasyonu e-postaları. Kategoriler: ${cats}.`,
      `Her biri JSON nesnesi: {"name","subject","senderName","heading","paragraphs":[..],"cta","difficulty":"easy|medium|hard","attackType":"link_click|credential_harvest|attachment","industry","tag","learningMoment"}.`,
      `subject içinde {{FirstName}} kullan. GERÇEK marka adı KULLANMA. Sadece bir JSON dizi döndür.`,
    ].join("\n");
    let text = "";
    try {
      const r = await llmComplete({ messages: [{ role: "user", content: prompt }], max_tokens: 2000, temperature: 0.8, response_format: { type: "json_object" } });
      text = r.text;
    } catch (e) { console.error("[llm] failed:", (e as Error).message); break; }
    const arr = parseJsonArray(text);
    if (!arr.length) break;
    for (const d of arr) {
      if (results.length >= count) break;
      const brandColor = "#374151";
      const html = renderEmail({ brand: String(d.senderName ?? d.name ?? "Kurgusal Marka"), color: brandColor, heading: String(d.heading ?? d.name ?? ""), paragraphs: Array.isArray(d.paragraphs) ? d.paragraphs.map(String) : [String(d.body ?? "")], ctaLabel: String(d.cta ?? "Görüntüle") });
      const t: TrTemplate = {
        name: String(d.name ?? d.heading ?? "Kurgusal"), subject: String(d.subject ?? ""), senderName: String(d.senderName ?? d.name ?? ""),
        htmlBody: html, difficulty: ["easy", "medium", "hard"].includes(d.difficulty) ? d.difficulty : "medium",
        attackType: ["link_click", "credential_harvest", "attachment"].includes(d.attackType) ? d.attackType : "link_click",
        language: "tr", industry: String(d.industry ?? "Corporate"), tags: ["tr", "lookalike", String(d.tag ?? "llm")],
        isBuiltIn: true, isShared: false, orgId: null, createdByUserId: null, learningMoment: String(d.learningMoment ?? ""),
      };
      if (validateTemplate(t)) continue;
      const k = subjectKey(t.subject);
      if (existingSubjects.has(k)) continue;
      existingSubjects.add(k); results.push(t);
    }
  }
  return results;
}

function parseJsonArray(text: string): any[] {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  try { const v = JSON.parse(cleaned); return Array.isArray(v) ? v : (Array.isArray(v.items) ? v.items : [v]); }
  catch { const m = cleaned.match(/\[[\s\S]*\]/); if (m) { try { return JSON.parse(m[0]); } catch { return []; } } return []; }
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes("--dry");
  const llmIdx = args.indexOf("--llm");
  const llmCount = llmIdx >= 0 ? Number(args[llmIdx + 1] ?? 0) || 0 : 0;

  const existing: any[] = JSON.parse(readFileSync(FILE, "utf8"));
  const seen = new Set<string>(existing.map((t) => subjectKey(String(t.subject ?? ""))));

  const composed = compose();
  const accepted: TrTemplate[] = [];
  let dropped = 0; const dropReasons: Record<string, number> = {};
  for (const t of composed) {
    const issue = validateTemplate(t);
    if (issue) { dropped++; dropReasons[issue.reason] = (dropReasons[issue.reason] ?? 0) + 1; continue; }
    const k = subjectKey(t.subject);
    if (seen.has(k)) { dropped++; dropReasons["duplicate"] = (dropReasons["duplicate"] ?? 0) + 1; continue; }
    seen.add(k); accepted.push(t);
  }

  let llmAccepted: TrTemplate[] = [];
  if (llmCount > 0) llmAccepted = await llmDraft(llmCount, seen);

  const final = [...existing, ...accepted, ...llmAccepted];
  console.log(`existing=${existing.length} composed=${composed.length} accepted(deterministic)=${accepted.length} accepted(llm)=${llmAccepted.length} dropped=${dropped}`);
  console.log(`drop reasons:`, dropReasons);
  console.log(`TOTAL after merge = ${final.length}`);
  if (dry) { console.log("--dry: nothing written"); return; }
  writeFileSync(FILE, JSON.stringify(final, null, 1) + "\n", "utf8");
  console.log(`wrote ${final.length} templates to ${FILE}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
