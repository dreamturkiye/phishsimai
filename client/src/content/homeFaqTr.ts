// PS-TR-01: Turkish homepage FAQ. Plain .ts (no JSX) so the meta/JSON-LD layer (seoMeta.ts,
// imported by server-side tests) can use it for the /tr FAQPage schema without React in scope.
export const HOME_TR_FAQS: { q: string; a: string }[] = [
  { q: "Ne kadar hızlı başlayabiliriz?", a: "Çoğu kuruluş kaydolduktan sonraki 10 dakika içinde ilk phishing kampanyasını başlatır: organizasyonunuzu oluşturun, çalışan listenizi içe aktarın (CSV ya da elle), yapay zekâ ile hazırlanmış bir şablon seçin ve başlatın." },
  { q: "PhishSim AI'ı kullanmak için teknik uzmanlık gerekir mi?", a: "Hayır. Platform güvenlik mühendisleri için değil, BT generalistleri ve İK ekipleri için tasarlandı. Şablonları yapay zekâ hazırlar, planlama otomatiktir, raporlar tek tıkla oluşur." },
  { q: "Phishing şablonları Türkçe olabilir mi?", a: "Evet. Yapay zekâ şablon motoru Türkçe, İngilizce ve İspanyolca şablon üretir; çalışanlarınız kendi dillerinde, gerçekçi senaryolarla test edilir. Kayıt ekranı ve yönetim paneli şu an İngilizcedir." },
  { q: "Simülasyon e-postaları gerçekten gelen kutusuna ulaşır mı?", a: "Evet. Gönderim altyapımızı izin listesine eklemeniz için SPF/DKIM/DMARC yapılandırma rehberi ve Microsoft 365 için adım adım izin listesi (allowlist) sihirbazı sunuyoruz." },
  { q: "Kendi phishing şablonlarımızı kullanabilir miyiz?", a: "Kesinlikle. Özel şablonlar oluşturabilir, aldığınız gerçek phishing e-postalarını şablon olarak içe aktarabilirsiniz." },
  { q: "Fiyatlar hangi para biriminde?", a: "Tüm fiyatlar ABD doları (USD) cinsindendir." },
  { q: "Ücretsiz deneme var mı?", a: "Evet. Tüm planlarda 30 günlük ücretsiz deneme vardır ve kredi kartı gerekmez. Deneme süresince tüm özelliklere tam erişirsiniz." },
];
