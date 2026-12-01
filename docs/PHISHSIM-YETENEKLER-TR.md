# PhishSim AI — Yetenekler (Türkçe)

> Bu belge PhishSim AI ürününün **2026-12-01 tarihindeki mevcut** yeteneklerini anlatır.
> Depodaki gerçek koda göre yazılmıştır (sayfalar, bileşenler, şablonlar, fiyatlandırma kaynağı).
> İleride eklenecek özellikler burada **yer almaz** — yalnızca bugün çalışan işlevler listelenir.

---

## Genel Bakış

PhishSim AI, işletmeler ve MSP/MSSP iş ortakları için **oltalama simülasyonu ve güvenlik
farkındalığı** platformudur. Çalışanlara kontrollü, zararsız sahte oltalama e-postaları gönderir;
kimin tıkladığını, kimin bilgi girdiğini, kimin bildirdiğini ölçer; riskli kullanıcıları otomatik
olarak eğitime yönlendirir ve denetime hazır raporlar üretir.

- **Perakende (doğrudan işletme) odaklı**, MSP/MSSP çok kiracılı kullanım ikincil kanal.
- Türk pazarı için **uygulama tamamen Türkçe** (metin + Mia sesli asistan). İngilizce sürüm İngilizce kalır.
- **Simülasyon-yalnızdır:** gerçek zararlı yazılım yoktur, gerçek kimlik bilgisi toplanmaz.

---

## Yapay Zekâ Otopilot *(yeni — uygulama içi, menü: **Yapay Zekâ → Yapay Zekâ Otopilot**, `/ai/autopilot`)*

- **Tek anahtar, iki adımlı kurulum (~3 tıklama):** doğrulanmış/kayıtlı alan adını onayla → tempo seç
  (yumuşak / standart / yoğun) → tamam. Başka ayar yok; her şey güvenli varsayılanlarla çalışır.
- **Açıkken her şey kendi kendine çalışır:** Orkestratör günlük ve olaya dayalı çalışıp yüksek riskli
  çalışanlara uyarlanabilir simülasyonları **planlar ve başlatır** (elle kampanya oluşturmadan); mikro
  eğitim tıklama / kimlik bilgisi girişinde otomatik üretilir (çalışanın dilinde, açılış sayfasında gösterilir);
  bildirilen e-postalar otomatik olarak etiketli taklit şablonlara dönüşür; risk puanları her olaydan sonra
  yeniden hesaplanır; Kampanya Oluşturucu tek cümleden **tam, zamanlanmış kampanya** üretir; geçmişi olmayan
  kurum için ilk çalışma bir **temel ölçüm** simülasyonu gönderir.
- **Güvenlik sınırları (her zaman açık):** her gönderimde onay / alan adı kaydı zorunlu; kurum başına günlük +
  haftalık simülasyon sınırı; çalışan başına bekleme süresi; üretilen her içerikte yalnızca-taklit-marka denetimi;
  **anında durdurma** (Otopilot'u duraklat); tekrarsız (idempotent) planlama — asla çift gönderim yok;
  kurum başına günlük yapay zekâ maliyet sınırı; **her otonom kararın açık dilli gerekçesiyle tam denetim günlüğü**
  (iki dilli; ekranda "Yapay zekâ ne yaptı ve neden").
- **Sesli oltalama insan onayı:** yapay zekâ senaryoyu ve sentetik sesi otomatik hazırlar; ancak çalışanları
  arama **her zaman yönetici onayından geçer** (varsayılan açık, ayarlardan değiştirilebilir).
- Uç noktalar: `GET/POST /api/ai/autopilot`, `GET /api/ai/overview`, `GET /api/ai/audit`,
  `POST /api/ai/orchestrator/run`, `POST /api/ai/campaign/create`, `POST /api/ai/vishing/decide`.
- Panelde ilk kullanım kartı: "Yapay Zekâ Otopilot'u açın" → iki adım → çalışan, kendini geliştiren program.

---

## Oltalama Simülasyonu

- **Kampanyalar:** hedef listesi seç, şablon seç, zamanla, gönder; açılma/tıklama/bilgi girişi/bildirim
  gerçek zamanlı izlenir (Kampanyalar ve Kampanya Detayı ekranları).
- **102 Türkçe benzer-marka (lookalike) şablonu:** kargo, banka, e-devlet, kurumsal BT, İK, fatura,
  bulut depolama gibi senaryolar. Şablonlar **gerçek marka değil, benzeşen kurgusal markalardır**
  (marka adı/logosu kopyalanmaz) — yasal ve güvenli kullanım için.
- **Departman/hedef yönetimi:** kullanıcılar ve gruplar, CSV içe aktarma (Hedefler ekranı).
- **Yapay zekâ şablon üretici:** senaryo tarifinden Türkçe oltalama şablonu üretir (Şablonlar ekranı).
- **Tek cümlelik çok kanallı kampanya oluşturucu** *(uygulama içi: **Yapay Zekâ → Kampanya Oluşturucu**, `/ai/campaign-builder`; API `POST /api/ai/campaign/build` + `POST /api/ai/campaign/create`)*:
  Türkçe ya da İngilizce **tek bir cümleden** e-posta şablonu + sahte açılış sayfası HTML'i + isteğe bağlı
  SMS ve isteğe bağlı sesli arama (vishing) senaryosu üretir. Çıktı ana dil gibi okunur; **yalnızca kurgusal
  benzer-marka (lookalike)** kullanılır — gerçek marka/logo asla üretilmez. Ekranda e-posta ve açılış sayfası
  önizlemesi (korumalı iframe), taklit marka rozeti; **tek tıkla başlat / zamanla / taslak / şablon olarak kaydet**;
  hedefleri yapay zekâ riske göre seçer (yalnızca kayıtlı çalışanlar).
- **Bildirimden simülasyona döngüsü** *(uygulama içi: **Yapay Zekâ → Rapordan Simülasyon**, `/ai/report-to-sim`; API `POST /api/ai/report-to-sim`)*: bir kullanıcının bildirdiği
  şüpheli e-postadan saldırı taktiklerini (TTP) ve tehdit-istihbarat etiketlerini çıkarır ve aynı kalıbı
  **kurgusal benzer-marka** ile taklit eden yeni bir simülasyon şablonu üretir (onay bekleyen durumda). Ekranda
  bildirilen e-postayı yapıştırıp analiz etme, tehdit etiketleri, "Simülasyon şablonuna dönüştür" ve "Kampanya oluştur";
  Otopilot açıkken eklentiden gelen gerçek bildirimler otomatik dönüştürülür.

## Güvenlik Farkındalığı Eğitimi

- **Eğitim modülleri** ve kullanıcıya atama (Eğitim ekranı).
- **Otomatik kayıt:** simülasyonda tıklayan/bilgi giren kullanıcı ilgili eğitime otomatik yönlendirilir.
- **Anında kişiselleştirilmiş mikro-eğitim** *(uygulama içi: **Yapay Zekâ → Mikro Eğitim**, `/ai/micro-training`;
  API `POST /api/ai/micro-training/generate`, `GET /api/ai/micro-training/list`)*: kullanıcı bir simülasyonda
  tıkladığı ya da bilgi girdiği anda, **kaçırdığı tam ipuçlarını** açıklayan 60–90 saniyelik bir mikro-ders
  **kullanıcının dilinde** üretilir ve Otopilot açıkken **tıklamadan sonra ulaştığı açılış sayfasında gösterilir**.
  Ekranda üretilen modüller (çalışan, tetikleyici, tamamlanma), önizleme ve otomatik tetikleme ayarları.
- **Tamamlama takibi:** kim tamamladı, kim bekliyor.
- **Oyunlaştırma:** puan/rozet ve sıralama ile katılımı artırma (Oyunlaştırma ekranı).

## Otonom Uyarlanabilir Orkestratör *(uygulama içi: **Yapay Zekâ → Uyarlanabilir Orkestratör**, `/ai/orchestrator`)*

- Her açılma/tıklama/bildirim/eğitim olayından sonra riski yeniden değerlendirir ve **riskli her çalışan için
  bir sonraki simülasyonun türünü, zorluğunu ve kanalını** (e-posta/SMS/sesli) kendi başına önerir
  (günlük cron + risk değişiminde olaya dayalı; `GET /api/ai/orchestrator/queue`).
- Türkçe ve İngilizce kurumlar için aynı şekilde çalışır. **Otopilot açıkken planları kendisi başlatır** —
  yöneticinin Başlat düğmesiyle aynı onay kapılı yoldan (izin listesi kapısı → alıcı başına uyum tabanı →
  onaylanmış gönderim sayımı), sınırlar ve bekleme süresi içinde; kapalıyken yalnızca öneri. Ekranda: çalışan
  başına karar (tür / zorluk / kanal + neden), "Şimdi çalıştır", başlatılan planlar ve onay bekleyen sesli aramalar.
  SMS kanalı henüz tanımlı olmadığından SMS planları e-posta ile iletilir (ekranda belirtilir).

## Sesli Oltalama (Vishing) — yetkili iç eğitim *(uygulama içi: **Yapay Zekâ → Sesli Oltalama**, `/ai/vishing`)*

- Senaryo → **jenerik sentetik sesli** arama senaryosu → mevcut ElevenLabs entegrasyonuyla ses sentezi
  (`POST /api/ai/vishing/script`, `POST /api/ai/vishing/synthesize`).
- ⚠️ **Gerçek bir kişinin sesi/yüzü asla klonlanmaz** (deepfake yok). Yalnızca jenerik sentetik ses,
  yetkili iç eğitim için. Video, genel bir sentetik video hattı bulunmadığı için bu sürümde yoktur.
- Ekranda yalnızca **kayıtlı (doğrulanmış alan adı) çalışanlar** seçilebilir; senaryo → sentetik ses → ses
  önizlemesi → **yönetici onayı** (onayla / reddet, kimin karar verdiği kaydedilir). Telefon çevirme altyapısı
  henüz yoktur: "onaylandı", ses varlığının yetkili eğitim araması için kullanıma açıldığı anlamına gelir.

## Analitik ve Raporlama

- **İnsan Riski** *(uygulama içi: **Yapay Zekâ → İnsan Riski**, `/ai/risk`)*: çalışan başına canlı 0–100 risk
  puanı, duyarlılık etkenleri, tahmini tıklama olasılığı, son/sonraki simülasyon, departman; en riskli %20
  otomatik sırada; "Yeniden hesapla"; **sigortaya hazır kanıt dışa aktarımı** (iki dilli HTML → PDF'e yazdır;
  "kanıt", asla "sertifika").

- **Pano ve Analitik:** açılma, tıklama, bilgi girişi, bildirim oranları; departman kırılımı; zaman serisi.
- **Risk puanlama:** kullanıcı ve departman bazında risk seviyesi.
- **Gerçek zamanlı insan risk skoru** *(yeni, bu sürümde eklendi)*: her çalışan için canlı **0–100 risk skoru**
  ve **tahmini tıklama olasılığı**; her olaydan sonra yeniden hesaplanır, açıklanabilir dağılımla gelir;
  en riskli %20 otomatik kuyruğa alınır (`POST /api/ai/risk/recalculate`, `GET /api/ai/risk/profiles`).
- **Sigortaya hazır kanıt raporu** *(yeni — `GET /api/ai/risk/evidence`)*: ölçülen aktivitenin ve risk
  verisinin kaydı; yazdır-PDF olarak dışa aktarılır. ⚠️ Bu bir **kanıttır, sertifika değildir** — kurumun
  "sertifikalı/uyumlu/sigortalı" olduğunu iddia etmez.
- **Denetime hazır raporlar:** yönetime ve denetime sunulabilir çıktılar.

## Uyumluluk (Uyum Kanıt Paketi)

- **Uyumluluk Merkezi** ekranı: farkındalık eğitiminin **idari tedbir** olarak belgelenmesi.
- Türk çerçevesi: **KVKK** (çalışan farkındalık eğitimi — meşru menfaat + aydınlatma + ölçülülük),
  **ISO/IEC 27001:2022 Ek A 6.3** (farkındalık ve eğitim) ve kamu/kritik altyapı için **BİGR** referansları.
- ⚠️ PhishSim **"sertifikalı" olduğunu iddia etmez.** Üretilen çıktı bir **uyum kanıtıdır**, sertifika değildir.

## MSP / MSSP (Çok Kiracılı)

- **MSSP portalı:** iş ortağının birden çok müşteriyi (kiracıyı) tek panelden yönetmesi.
- Müşteri bazında kampanya, rapor ve kullanıcı yönetimi; beyaz etiket (white-label) kullanım.
- Ortak fiyatlandırması giriş sonrası (gated) görünür.

## Mia — Akıllı Asistan

- Uygulama içi **sohbet asistanı**: ürün kullanımı ve güvenlik farkındalığı soruları.
- Türkçe sürümde **%100 Türkçe**: Türkçe metin + Türkçe kadın ses (ElevenLabs).
- **Hem yazar hem konuşur** (metne ek olarak sesli yanıt).

## Güvenlik ve İzin Kontrolleri

- **Domain kayıt/onay zorunluluğu:** yalnızca kuruluşun doğrulanmış alan adlarına simülasyon
  gönderilebilir (veritabanı tetikleyicisiyle zorlanır).
- **Alıcı doğrulama** ve simülasyon-yalnız çalışma; gerçek zararlı yük yoktur.
- **Tüm kanallar (e-posta, SMS, vishing) aynı izin kontrollerinden geçer**; girilen gerçek kimlik
  bilgileri **asla saklanmaz** — yalnızca "bir gönderim gerçekleşti" olayı kaydedilir.

## Entegrasyonlar

- **PSA:** ConnectWise Manage ve Halo PSA (MSSP iş akışı için).
- **E-posta teslimi için allowlist sihirbazı:** SPF / DKIM / DMARC ve Microsoft 365 izin listesi adımları.
- **CSV** ile toplu hedef içe aktarma.

## Dil ve Yerelleştirme

- Türk müşteriler için **tüm uygulama Türkçesi** (sayfalar, akışlar, Mia, tarih/sayı/para biçimleri).
- Dil çözümü: kullanıcı tercihi → `/tr` → varsayılan İngilizce. İngilizce sürüm değişmeden kalır.

## Fiyatlandırma

- **Kademeler:** 50, 100, 250 kullanıcı + 250 üstü için **özel teklif (iletişim)**.
- **Aylık ve yıllık** seçenek; **yıllık = 10 aylık fiyat (2 ay ücretsiz)**.
- **30 gün ücretsiz deneme** (kredi kartı gerekmez); istediğin zaman iptal.
- Fiyatlar USD.
- Not (billing): Yayındaki fiyatlar şu an **yalnızca gösterim** amaçlıdır; her CTA 30 gün ücretsiz
  denemeye veya iletişime yönlendirir — hiçbir CTA doğrudan ücret çekmez (Stripe senkronizasyonu beklemede).

## Kurulum

- Satış görüşmesi gerektirmeden kayıt → alan adı doğrulama → ilk kampanya **dakikalar içinde**.

---

*Kaynak: PhishSim AI deposu (sayfalar, bileşenler, `server/trLookalikeTemplates.json`,
`client/src/content/retailPricing.ts`). Güncelleme: 2026-12-01.*
