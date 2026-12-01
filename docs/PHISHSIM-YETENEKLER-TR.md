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

## Oltalama Simülasyonu

- **Kampanyalar:** hedef listesi seç, şablon seç, zamanla, gönder; açılma/tıklama/bilgi girişi/bildirim
  gerçek zamanlı izlenir (Kampanyalar ve Kampanya Detayı ekranları).
- **102 Türkçe benzer-marka (lookalike) şablonu:** kargo, banka, e-devlet, kurumsal BT, İK, fatura,
  bulut depolama gibi senaryolar. Şablonlar **gerçek marka değil, benzeşen kurgusal markalardır**
  (marka adı/logosu kopyalanmaz) — yasal ve güvenli kullanım için.
- **Departman/hedef yönetimi:** kullanıcılar ve gruplar, CSV içe aktarma (Hedefler ekranı).
- **Yapay zekâ şablon üretici:** senaryo tarifinden Türkçe oltalama şablonu üretir (Şablonlar ekranı).

## Güvenlik Farkındalığı Eğitimi

- **Eğitim modülleri** ve kullanıcıya atama (Eğitim ekranı).
- **Otomatik kayıt:** simülasyonda tıklayan/bilgi giren kullanıcı ilgili eğitime otomatik yönlendirilir.
- **Tamamlama takibi:** kim tamamladı, kim bekliyor.
- **Oyunlaştırma:** puan/rozet ve sıralama ile katılımı artırma (Oyunlaştırma ekranı).

## Analitik ve Raporlama

- **Pano ve Analitik:** açılma, tıklama, bilgi girişi, bildirim oranları; departman kırılımı; zaman serisi.
- **Risk puanlama:** kullanıcı ve departman bazında risk seviyesi.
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
