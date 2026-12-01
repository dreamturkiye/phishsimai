// PS-SEO-TR-01: Türkçe ticari niyetli SEO landing sayfaları. Her URL'nin kendi özgün metni vardır
// (İngilizce sayfaların çevirisi değil). Başlık/açıklama seoForPath + prerender'a, gövde
// SeoLanding bileşenine gider. Anahtar kelime haritası: docs/seo/TR-KEYWORD-MAP.md.
//
// Kurallar (PS-NOFAKE-01 + PS-TR-AUDIT):
//  • Fiyat rakamı YAZILMAZ — her fiyat cümlesi RETAIL_TIERS'tan (retailPricing.ts) üretilir.
//  • Oltalama örneklerinde ASLA gerçek marka adı geçmez; yalnızca kategori ("kargo bildirimi") ya da
//    uydurma marka.
//  • PhishSim AI için hiçbir yerde KVKK/ISO sertifika iddiası yazılmaz. Uyum = tarihli kanıt.
//  • Türkçe yüzeyde İngilizce kalmaz; istisnalar: PhishSim AI, MSP/MSSP, KnowBe4, CSV, SPF/DKIM/DMARC,
//    USD, API, SMS, PDF.
import type { SeoLanding } from "./seoLandings";
import { RETAIL_TIERS } from "./retailPricing";

const tiers = RETAIL_TIERS.filter((t) => t.priceUsd !== null);
const first = tiers[0];
const last = tiers[tiers.length - 1];

/** "<N> kullanıcıya kadar <fiyat>/ay" — tek kaynak retailPricing.ts; burada rakam yok. */
export const TR_PRICE_FROM = `${first.users} kullanıcıya kadar ${first.priceLabel}/ay`;
export const TR_PRICE_RANGE = `${first.users} kullanıcıya kadar aylık ${first.priceLabel} ile başlar; ${last.users} kullanıcıya kadar aylık ${last.priceLabel}; daha büyük ekipler için özel teklif`;
export const TR_TRIAL_OFFER = `${TR_PRICE_FROM} · 30 gün ücretsiz deneme · kredi kartı gerekmez · 10 dakikada yayında. Fiyatlar USD.`;

export function trialHrefTr(campaign: string): string {
  return `/trial?utm_source=seo&utm_medium=web&utm_campaign=${encodeURIComponent("tr_" + campaign)}&lang=tr`;
}

/** Türkçe sayfaların ortak "ilgili sayfalar" menüsü (iç bağlantı ağı). */
export const CLUSTER_NAV_TR: Array<{ href: string; label: string }> = [
  { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu" },
  { href: "/tr/phishing-testi", label: "Phishing testi" },
  { href: "/tr/siber-guvenlik-farkindalik-egitimi", label: "Siber güvenlik farkındalık eğitimi" },
  { href: "/tr/kvkk-farkindalik-egitimi", label: "KVKK farkındalık eğitimi" },
  { href: "/tr/sosyal-muhendislik-testi", label: "Sosyal mühendislik testi" },
  { href: "/tr/mssp-icin-oltalama-egitimi", label: "MSSP ve MSP için oltalama eğitimi" },
  { href: "/tr/knowbe4-alternatifi", label: "KnowBe4 alternatifi" },
  { href: "/tr/blog", label: "Türkçe rehberler" },
];

export const SEO_LANDINGS_TR: SeoLanding[] = [
  {
    path: "/tr/oltalama-simulasyonu",
    lang: "tr",
    pair: "/phishing-simulation-software",
    title: "Oltalama Simülasyonu: Çalışanları Test Edin | PhishSim AI",
    description:
      "İzinli oltalama (phishing) simülasyonu: Türkçe şablonlar, tıklayana anında mikro-eğitim, denetime hazır rapor. 30 gün ücretsiz, kredi kartı gerekmez.",
    eyebrow: "Oltalama simülasyonu",
    h1: "Oltalama simülasyonu: çalışanlarınızı saldırganlardan önce siz test edin",
    lede:
      "Oltalama (phishing) simülasyonu, kendi çalışanlarınıza izinli ve kontrollü sahte e-postalar göndererek kimin tıkladığını, kimin bilgi girdiğini ve kimin bildirdiğini ölçer. PhishSim AI bu döngüyü Türkçe şablonlar, anında eğitim ve tarihli raporlarla 10 dakikada kurar.",
    campaign: "oltalama_simulasyonu",
    sections: [
      {
        h2: "Oltalama simülasyonu nedir, ne değildir?",
        paragraphs: [
          "Oltalama simülasyonu bir saldırı değil, bir ölçümdür. Yalnızca doğruladığınız alan adınıza ve sisteme kaydettiğiniz çalışanlara gider; tıklayan kişi bir ceza ekranı değil, kaçırdığı ipuçlarını anlatan kısa bir ders görür. Amaç suçlu bulmak değil, ekibin refleksini ölçmek ve tekrarlayan kampanyalarla tıklama oranını düşürmektir.",
          "Tek seferlik bir test eğilim göstermez. Türkiye'de KOBİ'ler için pratik standart aylık simülasyon, çeyreklik raporlamadır. Böylece hem yönetime hem de bir denetim ya da siber sigorta sorusuna gösterebileceğiniz bir trend çizgisi oluşur.",
        ],
      },
      {
        h2: "Türkçe senaryolar: gerçekçi ama güvenli",
        paragraphs: [
          "Çalışanlar İngilizce bir şablona değil, her gün gördükleri Türkçe e-postalara kanar. PhishSim AI'ın kütüphanesinde kargo teslimat bildirimi, İK bordro güncellemesi, e-fatura hatırlatması, parola süresi doldu uyarısı, yönetici imzalı acil ödeme talebi gibi onlarca Türkçe senaryo hazırdır; yapay zekâ tek cümlelik bir tarifle yenilerini üretir.",
          "Tüm şablonlar taklit (lookalike) markalar kullanır: hiçbir zaman gerçek bir bankanın, kargo firmasının ya da kamu kurumunun adı ve logosu geçmez. Böylece hem hukuki risk almazsınız hem de eğitim ipuçları (alan adı, gönderen, aciliyet dili) görünür kalır.",
        ],
        bullets: [
          "Kimlik bilgisi toplama, zararlı ek, sahte açılış sayfası ve QR kodlu senaryo türleri",
          "Departmana göre hedefleme: Finans, İK, Satış, Operasyon, Yönetim",
          "Tekrarlayan kampanyalar için otomatik hedef rotasyonu",
          "Microsoft 365 ve Google Workspace için adım adım izin listesi (allowlist) rehberi",
        ],
      },
      {
        h2: "Tıklamadan rapora: döngü nasıl kapanır?",
        paragraphs: [
          "Bir çalışan simülasyonda tıkladığı ya da bilgi girdiği anda 60–90 saniyelik, Türkçe bir mikro-eğitim açılır: hangi ipucunu kaçırdığını örnek üzerinde gösterir. Tekrar tıklayanlar otomatik olarak kısa eğitim modüllerine atanır; tamamlama kayıtları kampanya kaydıyla aynı yerde tutulur.",
          "Raporlama tarafında açılma, tıklama, bilgi girme ve bildirme oranlarını departman bazında, tarih damgalı görürsünüz. Tek tıkla alınan PDF kanıt paketi, yönetim kuruluna ya da denetçiye sunabileceğiniz tarihli bir kayıttır — bir sertifika değil, ölçülmüş bir programın belgesidir.",
        ],
      },
      {
        h2: "Fiyatlandırma ve başlangıç",
        paragraphs: [
          `Fiyatlar çalışan sayısına göre, şirket başına ve ABD doları cinsindendir: ${TR_PRICE_RANGE}. Her plan sınırsız simülasyon, Türkçe şablonlar, eğitim ve raporlamayı içerir; yıllık ödemede iki ay ücretsizdir.`,
          "Başlamak için satış görüşmesi ya da kurulum projesi gerekmez. Kaydolun, çalışan listenizi CSV ile yükleyin, alan adınızı doğrulayın ve ilk simülasyonu gönderin. 30 gün boyunca tüm özellikler açıktır; kredi kartı yalnızca devam etmeye karar verdiğinizde istenir.",
        ],
      },
    ],
    faq: [
      {
        q: "Oltalama simülasyonu yasal mı?",
        a: "Kendi kuruluşunuzun çalışanlarına, kuruluşun bilgisi ve izniyle yapılan simülasyon yaygın ve meşru bir farkındalık yöntemidir. PhishSim AI yalnızca doğrulanmış alan adınıza ve kaydettiğiniz çalışanlara gönderim yapar; üçüncü kişilere gönderim teknik olarak mümkün değildir.",
      },
      {
        q: "Simülasyon e-postaları Türkçe mi?",
        a: "Evet. Hazır Türkçe şablon kütüphanesi vardır; ayrıca yapay zekâ Türkçe, İngilizce ve İspanyolca yeni şablonlar üretir. Yönetim paneli ve kayıt ekranı da Türkçedir.",
      },
      {
        q: "Ne sıklıkla simülasyon yapmalıyız?",
        a: "Aylık simülasyon alışkanlık ve trend oluşturur; çeyreklik bir alt sınırdır. Tek seferlik test, ekibin gerçek riskini göstermez.",
      },
      {
        q: "Çalışanlar tepki gösterir mi?",
        a: "Tıklamanın bir ceza değil bir koçluk anı olduğu açıklanırsa göstermez. Eğitici açılış sayfası, kısa ders ve yönetimin tonu bu algıyı belirler; platform bu süreci destekler.",
      },
    ],
    related: [
      { href: "/tr/phishing-testi", label: "Phishing testi nasıl yapılır?" },
      { href: "/tr/siber-guvenlik-farkindalik-egitimi", label: "Siber güvenlik farkındalık eğitimi" },
      { href: "/tr/blog/oltalama-simulasyonu-nasil-yapilir", label: "Rehber: adım adım oltalama simülasyonu" },
      { href: "/tr#pricing", label: "Fiyatlandırma" },
    ],
  },
  {
    path: "/tr/phishing-testi",
    lang: "tr",
    title: "Phishing Testi: Ekibinizin Kaçı Tıklar? | PhishSim AI",
    description:
      "İzinli phishing (oltalama) testi: Türkçe senaryolar, departman bazlı tıklama ve bildirme oranı, anında eğitim. 10 dakikada kurulum, 30 gün ücretsiz.",
    eyebrow: "Phishing testi",
    h1: "Phishing testi: ekibinizin yüzde kaçı sahte bir e-postaya tıklar?",
    lede:
      "Bir phishing testi, güvenlik farkındalığı programının ilk ölçümüdür. Kurumların çoğu ilk testte beklediğinden yüksek bir tıklama oranıyla karşılaşır; önemli olan o rakam değil, ikinci ve üçüncü testte ne kadar düştüğüdür. PhishSim AI ilk phishing testinizi aynı gün gönderir.",
    campaign: "phishing_testi",
    sections: [
      {
        h2: "İyi bir phishing testi neye benzer?",
        paragraphs: [
          "Gerçekçi olmalı ama tuzak olmamalı. En öğretici testler, çalışanların her gün gördüğü iş akışlarını taklit eder: paylaşılan bir belge bildirimi, bir toplantı daveti, bir kargo takip bağlantısı, bir bordro güncellemesi. Gönderen adı tanıdık görünür; alan adı ise dikkatli bakınca farklıdır. Tıklayan kişi işte tam bu farkı öğrenmelidir.",
          "Kötü bir test, kimsenin tanımadığı bir markayla ya da bozuk Türkçeyle gelir; sonuç yanıltıcı derecede iyi çıkar ve yönetim yanlış bir güven duygusuna kapılır. Bu yüzden Türkçe şablon kalitesi, phishing testinin en kritik girdisidir.",
        ],
      },
      {
        h2: "Neyi ölçersiniz: tıklama, bilgi girme, bildirme",
        paragraphs: [
          "Tek bir tıklama oranı yetmez. Kaç kişi e-postayı açtı, kaçı bağlantıya tıkladı, kaçı sahte sayfaya kullanıcı adı ve parola girdi ve en önemlisi kaçı e-postayı şüpheli olarak bildirdi? Bildirme oranı, olgun bir güvenlik kültürünün en güçlü göstergesidir ve çoğu kurum onu hiç ölçmez.",
          "PhishSim AI bu dört metriği departman bazında, tarih damgalı tutar; her çalışan için açıklanabilir bir 0–100 risk skoru hesaplar ve bir sonraki testin zorluğunu buna göre ayarlar.",
        ],
        bullets: [
          "Açılma, tıklama, bilgi girme ve bildirme oranları",
          "Departman karşılaştırması ve kampanyalar arası trend",
          "Tekrar tıklayanlar için otomatik eğitim ataması",
          "Tek tıkla PDF rapor: yönetim ve denetim için",
        ],
      },
      {
        h2: "İlk phishing testinizi 10 dakikada gönderin",
        paragraphs: [
          "Kaydolun, çalışan listesini CSV ile yükleyin ya da elle ekleyin, alan adınızı doğrulayın ve bir Türkçe şablon seçin. E-posta sunucunuzda PhishSim gönderim altyapısını izin listesine eklemek için adım adım rehber sunuyoruz; böylece test spam klasörüne düşmez ve sonuç gerçek davranışı yansıtır.",
          `Ücretsiz deneme 30 gün sürer, kredi kartı istemez ve tüm özellikleri içerir. Devam ederseniz fiyat çalışan sayısına göre belirlenir (${TR_PRICE_FROM}; fiyatlar USD).`,
        ],
      },
    ],
    faq: [
      {
        q: "Phishing testi ile oltalama simülasyonu aynı şey mi?",
        a: "Evet; Türkiye'de iki terim de aynı yöntem için kullanılır. \"Phishing testi\" genellikle tek bir kampanyayı, \"oltalama simülasyonu\" ise sürekli programı anlatır.",
      },
      {
        q: "Çalışanlara önceden haber verilmeli mi?",
        a: "Kuruluşun bir farkındalık programı yürüttüğü genel olarak duyurulur; tek tek testlerin tarihi ve senaryosu duyurulmaz. Böylece hem şeffaflık korunur hem de ölçüm anlamlı kalır.",
      },
      {
        q: "Sonuçlar kişiye özel mi görünür?",
        a: "Yöneticiler kişi bazında görür; raporlarda departman özetleri kullanılır. Amaç koçluktur; verileri disiplin amacıyla kullanmamanızı öneririz.",
      },
    ],
    related: [
      { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu programı" },
      { href: "/tr/sosyal-muhendislik-testi", label: "Sosyal mühendislik testi (SMS ve sesli)" },
      { href: "/tr/blog/e-posta-guvenligi-egitimi-7-oltalama-senaryosu", label: "En sık görülen 7 oltalama senaryosu" },
    ],
  },
  {
    path: "/tr/siber-guvenlik-farkindalik-egitimi",
    lang: "tr",
    pair: "/security-awareness-training",
    title: "Siber Güvenlik Farkındalık Eğitimi (Çalışan) | PhishSim AI",
    description:
      "Çalışanlar için siber güvenlik farkındalık eğitimi: oltalama simülasyonuyla ölçün, tıklayanı anında eğitin, kayıtları belgeleyin. 30 gün ücretsiz.",
    eyebrow: "Siber güvenlik farkındalık eğitimi",
    h1: "Çalışan siber güvenlik farkındalık eğitimi: yılda bir video değil, ölçülen bir program",
    lede:
      "Yılda bir izletilen sunum, farkındalık eğitimi değildir; kimse hatırlamaz ve denetimde de kanıt değeri sınırlıdır. İşe yarayan program, çalışanı gerçekçi bir oltalama simülasyonuyla test eder, hata yapanı o anda eğitir ve tamamlamayı tarihli olarak kaydeder.",
    campaign: "farkindalik_egitimi",
    sections: [
      {
        h2: "Testi olmayan eğitim, bir slayt sunumudur",
        paragraphs: [
          "Arama terimi \"siber güvenlik farkındalık eğitimi\"dir; asıl iş, e-posta kaynaklı insan riskini düşürmektir. Bu da simülasyon ve eğitimi aynı kayıtta birleştirmeyi gerektirir: kim test edildi, kim tıkladı, kim hangi modülü ne zaman tamamladı. İki ayrı tedarikçi ve bir Excel dosyasıyla bu döngü kapanmaz.",
          "KVKK kapsamında veri sorumlusunun idari tedbirleri arasında çalışan eğitimi ve farkındalık çalışmaları sayılır; ISO 27001 ve PCI DSS de farkındalık programı bekler. Hiçbiri belirli bir yazılımı şart koşmaz; hepsi programın yürütüldüğüne dair kanıt ister.",
        ],
      },
      {
        h2: "Kısa modüller, ölçülen davranış",
        paragraphs: [
          "PhishSim AI'daki eğitim modülleri kısadır (çoğu beş dakikanın altında): oltalama ipuçları, parola hijyeni, sosyal mühendislik, güvenli dosya paylaşımı, mobil ve SMS tuzakları. Hazır modüllerin Türkçe sürümleri kademeli olarak yayına alınmaktadır; simülasyon şablonları, mikro-eğitimler, panel ve raporlar bugün Türkçedir. Bir çalışan simülasyonda tıkladığında yapay zekâ, kaçırdığı ipuçlarını anlatan 60–90 saniyelik kişisel bir ders üretir.",
          "Eğitim tamamlama, simülasyon sonuçlarıyla aynı panelde izlenir. Böylece \"eğitim verdik\" demek yerine \"tıklama oranı üç kampanyada yüzde şu kadar düştü, tamamlama oranı şu\" diyebilirsiniz.",
        ],
        bullets: [
          "Türkçe mikro-eğitim: tıklama anında, kişiye özel",
          "Tekrarlayanlar için otomatik modül ataması",
          "Departman bazında tamamlama ve risk trendi",
          "Tarihli kanıt raporu: yönetim, denetim ve sigorta için",
        ],
      },
      {
        h2: "KOBİ'den MSSP'ye aynı program",
        paragraphs: [
          "50 kişilik bir şirket de 2.000 kişilik bir grup da aynı döngüyü çalıştırır: içe aktar, simüle et, eğit, raporla. Birden çok şirketi yöneten MSSP ve MSP'ler aynı işi müşteri başına ayrı kiracılarda, kendi markalarıyla yürütür.",
          "Program için bir içerik komitesine ihtiyacınız yok. Bir ritim (aylık), gelen kutusuna ulaşan bir senaryo ve kayıt yeterlidir. 30 günlük deneme, programın tasarım toplantısıdır: bir kampanya gönderin, raporu okuyun.",
        ],
      },
    ],
    faq: [
      {
        q: "Siber güvenlik farkındalık eğitimi zorunlu mu?",
        a: "Sektöre göre değişir. KVKK'nın idari tedbirleri, BDDK ve SPK'nın bilgi sistemleri düzenlemeleri ve ISO 27001 gibi standartlar farkındalık programı bekler; metinler yazılım adı vermez, kanıt ister. Kendi yükümlülüğünüz için hukuk danışmanınıza başvurun.",
      },
      {
        q: "Eğitimler Türkçe mi?",
        a: "Simülasyon şablonları, tıklama anındaki mikro-eğitimler, yönetim paneli ve raporlar Türkçedir; şablonlar Türkçe, İngilizce ve İspanyolca üretilebilir. Hazır eğitim modüllerinin Türkçe sürümleri kademeli olarak yayına alınmaktadır.",
      },
      {
        q: "Eğitim tamamlandığında sertifika verir misiniz?",
        a: "Çalışan bazında tamamlama kaydı ve kurum bazında tarihli kanıt raporu üretiriz. Bu bir KVKK ya da ISO sertifikası değildir; denetimde gösterilecek belgedir.",
      },
      {
        q: "Var olan bir eğitim platformumuz var; yine de gerekir mi?",
        a: "Eğitim platformu ders saklar. Farkındalık programı, insanların gerçekten tıklayıp tıklamadığını ölçer ve tıklayanı eğitir. İkisi birlikte çalışabilir.",
      },
    ],
    related: [
      { href: "/tr/kvkk-farkindalik-egitimi", label: "KVKK farkındalık eğitimi ve kanıtı" },
      { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu" },
      { href: "/tr/blog/kvkk-calisan-farkindalik-egitimi-rehberi", label: "Rehber: KVKK ve çalışan farkındalığı" },
    ],
  },
  {
    path: "/tr/kvkk-farkindalik-egitimi",
    lang: "tr",
    title: "KVKK Farkındalık Eğitimi ve Kanıtı | PhishSim AI",
    description:
      "KVKK idari tedbirleri çalışan eğitimi ve farkındalık bekler. Oltalama simülasyonuyla programı yürütün, tarihli kanıt üretin. Sertifika değil, belge.",
    eyebrow: "KVKK farkındalık eğitimi",
    h1: "KVKK farkındalık eğitimi: idari tedbiri yürütün, denetimde gösterebileceğiniz kanıtı üretin",
    lede:
      "6698 sayılı Kanun'un 12. maddesi veri sorumlusuna gerekli teknik ve idari tedbirleri alma yükümlülüğü verir; Kurul'un Kişisel Veri Güvenliği Rehberi, idari tedbirler arasında çalışanların eğitilmesi ve farkındalık çalışmalarını sayar ve yapılan kontrollerin belgelenmesini bekler. PhishSim AI bu programı yürütmenin ve belgelemenin pratik yoludur.",
    campaign: "kvkk_farkindalik",
    sections: [
      {
        h2: "KVKK ne ister: eğitim, farkındalık ve belge",
        paragraphs: [
          "Kişisel veri ihlallerinin önemli bir bölümü bir çalışanın sahte bir e-postaya tıklamasıyla, yanlış alıcıya gönderimle ya da zararlı bir ekle başlar. Kurul rehberi bunu açıkça tarif eder: kullanıcıların dikkatsizlik ve tecrübesizlik gibi zayıf yönlerinin kullanılması. Karşı tedbir, çalışanlara yönelik düzenli farkındalık çalışması ve bunun kayıt altına alınmasıdır.",
          "Önemli bir dürüstlük notu: PhishSim AI bir \"KVKK sertifikası\" vermez; böyle bir resmî sertifika zaten yoktur. Platformun ürettiği şey, farkındalık çalışmasının gerçekten yapıldığını gösteren tarihli kanıttır: kampanya kaydı, tıklama oranı trendi, eğitim tamamlama listesi.",
        ],
      },
      {
        h2: "Oltalama simülasyonu neden en güçlü KVKK farkındalık aracıdır?",
        paragraphs: [
          "Bir KVKK sunumu izlemek ile sahte bir \"bordro güncellemesi\" e-postasını tanımak farklı becerilerdir. Simülasyon, çalışanın gerçek davranışını ölçer; tıklayan kişi o anda kısa bir Türkçe ders alır. Üçüncü kampanyada tıklama oranının düşmesi, farkındalık çalışmasının etkisinin en somut göstergesidir.",
          "PhishSim AI'da senaryolar kişisel veri odaklıdır: özlük dosyası paylaşımı, müşteri listesi talebi, sahte veri sorumlusu bildirimi, e-imza yenileme. Hepsi taklit markalarla; gerçek kurum adı kullanılmaz.",
        ],
        bullets: [
          "Kişisel veri odaklı Türkçe senaryolar",
          "Tıklama anında KVKK odaklı mikro-eğitim",
          "Eğitim tamamlama kayıtları, çalışan bazında ve tarihli",
          "Tek tıkla PDF kanıt paketi: idari tedbir dosyanıza eklenir",
        ],
      },
      {
        h2: "Kanıt paketi neleri içerir?",
        paragraphs: [
          "Kapak ve program özeti, kampanya kaydı (tarih, hedef kitle, senaryo türü, sonuçlar), departman bazında tıklama ve bildirme trendi, eğitim atama ve tamamlama listesi, imzaya hazır beyan sayfası. Belgeyi veri sorumlusu dosyanıza, iç denetime ya da bir müşteri tedarikçi değerlendirmesine koyabilirsiniz.",
          "Verileriniz izole bir kuruluş kiracısında tutulur; simülasyonlar yalnızca doğrulanmış alan adınıza ve kayıtlı çalışanlarınıza gider. Çalışan e-posta adresleri dışında kişisel veri toplanması gerekmez.",
        ],
      },
      {
        h2: "Başlangıç: aynı gün ilk kampanya",
        paragraphs: [
          `Kaydolun, çalışan listesini yükleyin, kişisel veri temalı bir Türkçe şablon seçin ve gönderin. 30 gün ücretsiz, kredi kartı gerekmez. Devam ederseniz ${TR_PRICE_FROM} (fiyatlar USD), çalışan sayısına göre.`,
        ],
      },
    ],
    faq: [
      {
        q: "KVKK farkındalık eğitimi zorunlu mu?",
        a: "Kanun, veri sorumlusuna uygun teknik ve idari tedbirleri alma yükümlülüğü verir; Kurul rehberi çalışan eğitimi ve farkındalığını idari tedbirler arasında sayar. Yükümlülüğünüzün kapsamı için hukuk danışmanınıza başvurun; biz programı yürütmenize ve belgelemenize yardımcı oluruz.",
      },
      {
        q: "PhishSim AI KVKK sertifikalı mı?",
        a: "Hayır ve böyle bir iddiada bulunmayız; KVKK bir yazılım sertifikası vermez. PhishSim AI, farkındalık çalışmanızın yürütüldüğünü gösteren tarihli kanıt üretir.",
      },
      {
        q: "Çalışan verileri nerede tutulur?",
        a: "PhishSim AI bir ABD şirketidir ve verileri izole kuruluş kiracılarında tutar. Yurt dışına aktarım değerlendirmeniz için gizlilik politikamızı inceleyin ve gerekirse veri işleme sözleşmesi talep edin.",
      },
      {
        q: "Simülasyon sonuçları kişisel veri midir?",
        a: "Çalışanın tıklama kaydı kişisel veridir; meşru menfaat ve iş sözleşmesi kapsamında, amaçla sınırlı işlenmelidir. Sonuçları koçluk için kullanın, raporlarda departman özetlerini tercih edin.",
      },
    ],
    related: [
      { href: "/tr/siber-guvenlik-farkindalik-egitimi", label: "Siber güvenlik farkındalık eğitimi" },
      { href: "/tr/blog/kvkk-calisan-farkindalik-egitimi-rehberi", label: "Rehber: KVKK ve çalışan farkındalığı" },
      { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu" },
    ],
  },
  {
    path: "/tr/sosyal-muhendislik-testi",
    lang: "tr",
    title: "Sosyal Mühendislik Testi: E-posta, SMS, Sesli | PhishSim AI",
    description:
      "İzinli sosyal mühendislik testi: oltalama e-postası, SMS (smishing) ve sentetik sesli arama (vishing) senaryoları, anında eğitim ve rapor. 30 gün ücretsiz.",
    eyebrow: "Sosyal mühendislik testi",
    h1: "Sosyal mühendislik testi: e-postadan SMS'e ve sesli aramaya, aynı program",
    lede:
      "Saldırganlar yalnızca e-posta kullanmaz. Sahte bir kargo SMS'i, \"BT destek\" diye arayan bir ses ya da yöneticinizin adıyla gelen acil bir mesaj da sosyal mühendisliktir. PhishSim AI üç kanalı da izinli, kontrollü ve Türkçe senaryolarla test eder.",
    campaign: "sosyal_muhendislik_testi",
    sections: [
      {
        h2: "Sosyal mühendislik testi hangi kanalları kapsar?",
        paragraphs: [
          "E-posta oltalama hâlâ en yaygın giriş kapısıdır; ancak SMS tabanlı tuzaklar (smishing) ve sesli arama tuzakları (vishing) özellikle finans, satın alma ve yönetici asistanı rollerinde hızla artıyor. İyi bir program üç kanalı da aynı çatı altında ölçer ve aynı eğitim döngüsüne bağlar.",
          "PhishSim AI'da tek cümlelik bir tarif, e-postayı, sahte açılış sayfasını ve isteğe bağlı SMS ya da sesli arama senaryosunu üretir. Sesli senaryolarda yalnızca jenerik sentetik ses kullanılır; asla gerçek bir kişinin sesi klonlanmaz.",
        ],
        bullets: [
          "E-posta: kimlik bilgisi, ek, QR kod, sahte belge paylaşımı",
          "SMS: kargo, bankacılık benzeri doğrulama, parola sıfırlama tuzakları (taklit markalarla)",
          "Sesli arama: yetkili iç eğitim için jenerik sentetik ses senaryoları",
          "Hepsi aynı risk skoruna ve aynı rapora akar",
        ],
      },
      {
        h2: "Sızma testinden farkı",
        paragraphs: [
          "Bir sızma testindeki sosyal mühendislik modülü genellikle yılda bir, danışman eliyle yapılan tek seferlik bir denemedir; sonucu bir rapor sayfasıdır. Sürekli sosyal mühendislik testi ise her ay çalışır, her çalışanın risk skorunu günceller ve tıklayanı o anda eğitir. İkisi birbirini tamamlar; biri fotoğraf, diğeri film çeker.",
          "Danışman raporu \"Finans departmanında 4 kişi bilgi girdi\" der. Sürekli program, o dört kişinin üç ay sonra artık girmediğini gösterir.",
        ],
      },
      {
        h2: "İzin, sınırlar ve etik",
        paragraphs: [
          "Her senaryo yalnızca doğrulanmış alan adınıza ve kayıtlı çalışanlarınıza gider. Gerçek marka, gerçek kişi sesi ve gerçek kurum logosu kullanılmaz; bu hem hukuki risk hem de eğitim kalitesi açısından kasıtlı bir sınırdır. Tıklayan ya da bilgi giren çalışan bir ceza değil, kısa bir ders görür.",
          `Program 10 dakikada kurulur; 30 gün ücretsiz, kredi kartı gerekmez. Fiyatlar çalışan sayısına göre, ${TR_PRICE_FROM} (USD).`,
        ],
      },
    ],
    faq: [
      {
        q: "Sosyal mühendislik testi için çalışanların bireysel onayı gerekir mi?",
        a: "Kuruluşun farkındalık programını duyurması ve iş sözleşmesi/politikalar kapsamında yürütmesi yaygın uygulamadır; sesli ve SMS senaryoları için özellikle iç politika ve hukuk görüşü öneririz.",
      },
      {
        q: "Gerçek bir yöneticinin sesi kullanılabilir mi?",
        a: "Hayır. Yalnızca jenerik sentetik sesler kullanılır. Gerçek kişi sesinin klonlanması platformda desteklenmez.",
      },
      {
        q: "SMS senaryoları gerçek bir bankayı taklit eder mi?",
        a: "Hayır. Tüm senaryolar uydurma, taklit (lookalike) markalar kullanır. Eğitim değeri alan adı, gönderen ve aciliyet dili ipuçlarından gelir; gerçek logo gerekmez.",
      },
    ],
    related: [
      { href: "/tr/phishing-testi", label: "Phishing testi" },
      { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu" },
      { href: "/tr/blog/e-posta-guvenligi-egitimi-7-oltalama-senaryosu", label: "En sık görülen oltalama senaryoları" },
    ],
  },
  {
    path: "/tr/mssp-icin-oltalama-egitimi",
    lang: "tr",
    pair: "/phishing-training-for-msps",
    title: "MSSP ve MSP için Oltalama Eğitimi Platformu | PhishSim AI",
    description:
      "MSSP ve MSP'ler için çok kiracılı oltalama simülasyonu: müşteri başına ayrı kiracı, kendi markanız, birleşik raporlama, Türkçe senaryolar. 30 gün ücretsiz.",
    eyebrow: "MSSP ve MSP için",
    h1: "MSSP ve MSP'ler için oltalama eğitimi: tüm müşterilerinizi tek portaldan, kendi markanızla",
    lede:
      "Yönetilen güvenlik hizmeti sunuyorsanız farkındalık eğitimi, müşteriye en kolay anlatılan ve en düzenli gelir getiren hizmetlerden biridir. Sorun genellikle araçtır: tek kuruluş için tasarlanmış platformları kırk müşteriye bölmeye çalışmak. PhishSim AI baştan çok kiracılı kuruldu.",
    campaign: "mssp_oltalama",
    table: {
      headers: ["MSSP işi", "PhishSim AI", "Tek kiracılı kurumsal platform"],
      rows: [
        { label: "Yeni müşteri ekleme", us: "Saniyeler içinde yeni kiracı, aynı gün ilk kampanya", them: "Kurulum projesi, çoğu zaman satış süreci" },
        { label: "Müşteri başına kanıt", us: "İzole raporlar, müşteri başına PDF", them: "Tek kiracılı raporu elle bölmek" },
        { label: "Marka", us: "Logonuz, renkleriniz, destek e-postanız, alan adınız", them: "Üreticinin markası" },
        { label: "Servis masası", us: "ConnectWise Manage ve Halo: gerçek bildirimler kayıt açar, simülasyonlar açmaz", them: "Kurumsal ITSM odaklı" },
        { label: "Dil", us: "Türkçe senaryolar, Türkçe eğitim, Türkçe panel", them: "Çoğunlukla İngilizce içerik" },
      ],
    },
    sections: [
      {
        h2: "MSSP'nin sattığı şey yazılım değil, hizmettir",
        paragraphs: [
          "Müşteriniz bir lisans değil, bir sonuç satın alır: her ay bir simülasyon, tıklayanlara koçluk ve yönetim kuruluna ya da denetçiye sunabileceği bir paket. Yazılım, bu hizmeti kârlı ölçekte vermenizi sağlayan kaldıraçtır. Araç tek bir dizin ve tek bir güvenlik yöneticisi varsayıyorsa, zamanınız kiracıları birbirine dikmekle geçer.",
          "PhishSim AI'da her müşteri ayrı bir kuruluştur: kendi çalışan listesi, kendi alan adı doğrulaması, kendi kampanya geçmişi ve kendi raporu. Siz hepsini tek portaldan görürsünüz.",
        ],
      },
      {
        h2: "Türkçe içerik, Türk müşteri",
        paragraphs: [
          "Türkiye'deki KOBİ müşterisi İngilizce bir simülasyona tıklamaz; sonuç yanıltıcı şekilde iyi çıkar ve hizmetin değeri görünmez. Hazır Türkçe şablon kütüphanesi, Türkçe mikro-eğitim ve Türkçe raporlar; müşterinizin gerçek riskini ölçer ve hizmetinizin etkisini gösterir.",
          "Yapay zekâ, müşteriye özel senaryoları tek cümleyle üretir: sektör, departman, kanal. Tüm şablonlar taklit markalarla çalışır; hiçbir müşteri için gerçek bir kurum adı taklit edilmez.",
        ],
        bullets: [
          "Çok kiracılı yönetim, kiracılar arasında tam izolasyon",
          "Markanıza özel portal ve raporlar",
          "Birleşik gösterge paneli: tüm müşterilerin risk seviyesi tek bakışta",
          "Tam denetim kaydı: her iş ortağı işlemi tarihli",
        ],
      },
      {
        h2: "İş ortağı programı ve fiyatlandırma",
        paragraphs: [
          "İş ortağı planları ve fiyatları, iş ortağı portalına giriş yaptıktan sonra görünür; müşteri başına ayrı liste fiyatı ödemezsiniz. Önce ürünü kendi ekibinizde deneyin: 30 gün ücretsiz, kredi kartı gerekmez. Sonra ilk müşteri kiracınızı açın.",
        ],
      },
    ],
    faq: [
      {
        q: "Müşteri verileri birbirinden tamamen ayrı mı?",
        a: "Evet. Her müşteri izole bir kuruluş kiracısıdır; çalışan listeleri, kampanyalar ve raporlar birbirine görünmez.",
      },
      {
        q: "Müşterim kendi paneline girebilir mi?",
        a: "Evet. İsterseniz müşteri yöneticisine sizin markanızla sunulan kendi paneline erişim verirsiniz; isterseniz tüm işlemleri siz yürütürsünüz.",
      },
      {
        q: "Servis masası entegrasyonu nasıl çalışır?",
        a: "Bir kullanıcı gerçek bir şüpheli e-postayı bildirdiğinde ConnectWise Manage ya da Halo'da kayıt açılabilir. Simülasyon bildirimleri yalnızca puanlanır; asla kayıt açmaz, kuyruğunuzu kirletmez.",
      },
      {
        q: "Kaç müşteriye kadar ölçeklenir?",
        a: "Portal, onlarca müşteri kiracısı ve binlerce çalışan için tasarlanmıştır. Büyük iş ortağı kitapları için iletişime geçin.",
      },
    ],
    related: [
      { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu" },
      { href: "/tr/knowbe4-alternatifi", label: "KnowBe4 alternatifi" },
      { href: "/msp", label: "İş ortağı portalı" },
    ],
  },
  {
    path: "/tr/knowbe4-alternatifi",
    lang: "tr",
    pair: "/knowbe4-alternative",
    title: "KnowBe4 Alternatifi: Türkçe, KOBİ'ye Uygun | PhishSim AI",
    description:
      "KOBİ ve MSSP'ler için KnowBe4 alternatifi: Türkçe oltalama simülasyonu, Türkçe panel, açık USD fiyat, 10 dakikada kurulum. 30 gün ücretsiz, kart gerekmez.",
    eyebrow: "KnowBe4 alternatifi",
    h1: "KnowBe4 alternatifi arayan Türk şirketleri için: Türkçe, açık fiyatlı, aynı gün yayında",
    lede:
      "KnowBe4 güçlü bir kurumsal platformdur ve büyük güvenlik ekipleri için savunulabilir bir tercihtir. Türkiye'deki çoğu KOBİ ve MSSP'nin derdi başkadır: Türkçe senaryo, Türkçe panel, satın alma süreci olmadan başlangıç ve önceden görülebilen bir fiyat. PhishSim AI bu dört ihtiyaç için tasarlandı.",
    campaign: "knowbe4_alternatifi",
    table: {
      headers: ["", "PhishSim AI", "KnowBe4"],
      rows: [
        { label: "Hedef kitle", us: "KOBİ'ler, BT ekipleri, MSSP ve MSP'ler", them: "Büyük kurumsal güvenlik ekipleri" },
        { label: "Türkçe", us: "Türkçe senaryolar, mikro-eğitim, panel ve raporlar", them: "Ağırlıklı olarak İngilizce içerik ve panel" },
        { label: "Satın alma", us: "Kendi kendine kayıt, açık USD liste fiyatı", them: "Satış görüşmesi ve teklif" },
        { label: "İlk simülasyona kadar", us: "Yaklaşık 10 dakika", them: "Kurulum ve uyarlama süreci" },
        { label: "Deneme", us: "30 gün, kredi kartı gerekmez", them: "Genellikle demo sonrası değerlendirme" },
        { label: "Dürüst sınır", us: "Daha dar kurs kütüphanesi", them: "Çok geniş içerik kataloğu" },
      ],
    },
    sections: [
      {
        h2: "Karşılaştırma neyi belirler?",
        paragraphs: [
          "Çoğu \"KnowBe4 alternatifi\" sayfası bir özellik listesi yarıştırır. Gerçek fark kurumsaldır: özel bir güvenlik ekibiniz, bir satın alma süreciniz ve binlerce kurs için bütçeniz var mı; yoksa bu hafta Türkçe bir simülasyon göndermek, tıklayanı eğitmek ve denetime bir kayıt sunmak mı istiyorsunuz?",
          "KnowBe4'ün liste fiyatını yayımlamıyoruz; teklifler paket, süre ve kullanıcı alt sınırına göre değişir ve rastgele bir karşılaştırma sitesindeki rakam doğrulanamaz. Biz yalnızca kendi fiyatımızı yayımlarız.",
        ],
      },
      {
        h2: "KnowBe4'ün doğru tercih olduğu yer",
        paragraphs: [
          "Yüzlerce kurs, geniş entegrasyon seti ve yıllık eğitim takvimi olan büyük bir kurumsal güvenlik ekibi için KnowBe4 kapsamlı bir üründür. Bir müşteri sözleşmesi KnowBe4'ü adıyla şart koşuyorsa, şartı karşılayın.",
          "Uydurma bir kazanç oranı ya da sahte bir tasarruf yüzdesi yazmayacağız. Dürüst ifade şudur: KnowBe4, Türkiye'deki KOBİ ve MSSP için çoğu zaman fazla büyük, fazla İngilizce ve fazla uzun bir satın alma sürecidir.",
        ],
      },
      {
        h2: "PhishSim AI'ın daha iyi uyduğu yer",
        paragraphs: [
          "Türkçe şablon kütüphanesi ve yapay zekâ ile Türkçe senaryo üretimi, tıklama anında Türkçe mikro-eğitim, departman bazlı risk skoru, tek tıkla PDF kanıt paketi, MSSP'ler için çok kiracılı portal ve servis masası entegrasyonu. Kurulum 10 dakika; satış görüşmesi yok.",
          `Fiyat çalışan sayısına göre, şirket başına ve ABD doları cinsindendir: ${TR_PRICE_RANGE}. Yıllık ödemede iki ay ücretsiz. 30 günlük deneme tüm özellikleri içerir ve kredi kartı istemez.`,
        ],
        bullets: [
          "İlk kampanya: liste yükle → Türkçe şablon seç → gönder",
          "Tasarım gereği izinli: yalnızca doğrulanmış alan adınıza",
          "Microsoft 365 ve Google Workspace için izin listesi rehberi",
          "MSSP için müşteri başına izole kiracı ve kendi markanız",
        ],
      },
      {
        h2: "Geçiş nasıl yapılır?",
        paragraphs: [
          "Mevcut platformdan denetim için gereken raporları dışa aktarın; ardından PhishSim AI'da ilk kampanyayı gönderin ki yeni kayıt ilk günden tarih damgası taşısın. Denetçiler ve sigortacılar bir marka logosuna değil, kesintisiz yürüyen bir programa bakar.",
        ],
      },
    ],
    faq: [
      {
        q: "PhishSim AI KnowBe4'ten daha mı iyi?",
        a: "Türkçe içerik, hızlı başlangıç ve açık fiyat isteyen KOBİ ve MSSP'ler için daha uygundur. Kurumsal kurs kütüphanesi derinliğinde KnowBe4 öndedir. Seçimi \"kazanan\" etiketine göre değil, uyuma göre yapın.",
      },
      {
        q: "İkisini birlikte deneyebilir miyim?",
        a: "Evet. PhishSim AI denemesi 10 dakikada, kartsız başlar. Bir hafta gerçek kampanya, bir slayt karşılaştırmasından daha öğreticidir.",
      },
      {
        q: "Türkçe desteğiniz var mı?",
        a: "Evet. Ürün Türkçedir ve Türkçe destek hattımız vardır; iletişim bilgileri sayfanın altındadır.",
      },
      {
        q: "Sözleşme süresi var mı?",
        a: "Liste planları denemeden sonra aylıktır; istediğiniz zaman iptal edersiniz. Yıllık ödeme isteğe bağlıdır ve iki ay ücretsiz sağlar.",
      },
    ],
    related: [
      { href: "/tr/oltalama-simulasyonu", label: "Oltalama simülasyonu" },
      { href: "/tr/mssp-icin-oltalama-egitimi", label: "MSSP ve MSP için" },
      { href: "/tr#pricing", label: "Fiyatlandırma" },
    ],
  },
];

export function getLandingTr(pathname: string): SeoLanding | undefined {
  const clean = pathname.replace(/\/$/, "") || "/";
  return SEO_LANDINGS_TR.find((l) => l.path === clean || l.aliases?.includes(clean));
}

export const PRERENDER_LANDING_PATHS_TR = SEO_LANDINGS_TR.map((l) => l.path);
