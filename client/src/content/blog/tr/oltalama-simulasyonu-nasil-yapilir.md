---
slug: oltalama-simulasyonu-nasil-yapilir
title: "Oltalama Simülasyonu Nasıl Yapılır? KOBİ'ler İçin Adım Adım Rehber (2026)"
description: "İlk oltalama (phishing) simülasyonunuzu doğru kurmak için 8 adım: izin, hedef kitle, Türkçe senaryo, izin listesi, ölçüm, eğitim ve raporlama."
datePublished: "2026-12-01"
lang: tr
---

Türkiye'de bir KOBİ'nin güvenlik farkındalığı programı genellikle iki şekilde başlar: ya bir yakın tehlike atlatılmıştır (bir çalışan sahte bir bordro e-postasına tıklamış, neyse ki parola girmemiştir) ya da bir müşteri, denetçi veya sigortacı "çalışan farkındalık programınız var mı?" diye sormuştur. İki durumda da ilk somut adım aynıdır: **izinli bir oltalama simülasyonu** göndermek ve ekibin gerçek refleksini ölçmek.

Bu rehber, ilk simülasyonu sıfırdan kuran bir BT yöneticisi ya da genel müdür yardımcısı için yazıldı. Teknik derinlik yerine doğru sıralamaya ve sık yapılan hatalara odaklanır.

## 1. Amacı ve yetkiyi netleştirin

Simülasyon bir **ölçüm**dür; suçlu avı değildir. Bunu baştan yazılı hâle getirin: programın amacı tıklama oranını zamanla düşürmek ve farkındalık çalışmasını belgelemektir. Yönetimden (tercihen genel müdür ya da insan kaynaklarından sorumlu yönetici) yazılı onay alın. Bu onay, hem çalışanlardan gelecek "bizi mi test ediyorsunuz?" sorusunun cevabıdır hem de ileride denetçiye göstereceğiniz program dosyasının ilk sayfasıdır.

Çalışanlara programın varlığını genel olarak duyurun; tek tek kampanyaların tarihini ve senaryosunu duyurmayın. Şeffaflık korunur, ölçüm anlamlı kalır.

## 2. Hedef kitleyi departmanlara ayırın

Çalışan listesini bir CSV dosyası olarak hazırlayın: ad, e-posta, departman. Departman bilgisi önemlidir çünkü saldırganlar da departmana göre çalışır: Finans'a sahte ödeme talimatı, İK'ya sahte özgeçmiş eki, Satış'a sahte sipariş formu gelir. Departman bazlı ölçüm, ilk rapordan itibaren "nerede zayıfız?" sorusuna cevap verir.

İlk kampanyada tüm şirketi değil, bir ya da iki departmanı hedeflemek de meşru bir seçimdir. Böylece süreci küçük ölçekte denersiniz; e-posta teslimatı ve açılış sayfası doğru çalışıyorsa ikinci kampanyada genişletirsiniz.

Gönderim zamanlaması da bir tasarım kararıdır. Tüm e-postaları aynı dakikada göndermek, açık ofiste "size de geldi mi?" sorusunu başlatır ve sonucu bozar. Kampanyayı birkaç saate ya da güne yayın; PhishSim AI bunu otomatik yapar. Pazartesi sabahı ve öğle arası dönüşü, gerçek saldırganların da tercih ettiği, dikkatin en dağınık olduğu saatlerdir.

## 3. Gönderim altyapısını izin listesine ekleyin

En sık yapılan teknik hata budur: simülasyon e-postaları spam klasörüne düşer, kimse görmez, tıklama oranı yüzde sıfır çıkar ve yönetim "ekibimiz çok bilinçli" diye sevinir. Oysa test hiç yapılmamıştır.

Microsoft 365 kullanıyorsanız **gelişmiş teslimat (Advanced Delivery)** ayarında oltalama simülasyonu için bir ilke tanımlayın; Google Workspace'te gönderen alan adını ve IP aralığını izin listesine alın. PhishSim AI her iki ortam için adım adım bir rehber sunar. İlk kampanyadan önce kendi adresinize bir test gönderimi yapın ve e-postanın gelen kutusuna, bağlantının da açılış sayfasına ulaştığını doğrulayın.

## 4. Doğru Türkçe senaryoyu seçin

Çalışanlar, her gün gördükleri Türkçe e-postalara kanar. İlk kampanya için orta zorlukta, günlük iş akışına benzeyen bir senaryo seçin:

- **Kargo teslimat bildirimi:** "Paketiniz adres hatası nedeniyle teslim edilemedi, adresinizi doğrulayın."
- **İK bordro güncellemesi:** "Aralık bordronuz hazır, görüntülemek için giriş yapın."
- **Paylaşılan belge:** "Yönetim size bir dosya paylaştı: 2026 bütçe taslağı."
- **Parola süresi doldu:** "Hesabınızın parolası 24 saat içinde sona erecek."

Senaryolar **taklit (lookalike) markalar** kullanmalıdır: uydurma bir kargo firması, uydurma bir e-imza servisi. Gerçek bir bankanın, kargo şirketinin ya da kamu kurumunun adı ve logosu asla kullanılmaz. Bu hem hukuki bir sınır hem de eğitim kalitesi meselesidir: çalışanın öğrenmesi gereken ipucu logo değil, **alan adı, gönderen adresi ve aciliyet dili**dir.

İlk kampanyada "yönetici imzalı acil havale talebi" gibi en zor senaryolardan kaçının. Bunlar üçüncü, dördüncü kampanyanın konusudur.

## 5. Açılış sayfasını bir derse dönüştürün

Tıklayan çalışan ne görür? Yanlış cevap: "Yakalandınız!" Doğru cevap: 60–90 saniyelik, Türkçe bir mikro-eğitim. "Bu e-postada üç ipucu vardı: gönderen alan adı şirketinizinkinden bir harf farklıydı, bağlantı adresi farenizi üzerine getirdiğinizde başka bir yeri gösteriyordu ve 24 saatlik bir süre baskısı vardı."

Kimlik bilgisi girme senaryolarında girilen parolayı **asla kaydetmeyin**; yalnızca "bilgi girildi" olayını kaydedin. PhishSim AI'da sahte açılış sayfaları böyle çalışır.

## 6. Dört metriği ölçün

Tek bir tıklama oranı yeterli değildir. Her kampanya için şu dört rakamı kaydedin:

1. **Açılma oranı** – e-posta gelen kutusuna ulaştı mı?
2. **Tıklama oranı** – bağlantıya kaç kişi tıkladı?
3. **Bilgi girme oranı** – sahte sayfaya kaç kişi kullanıcı adı ve parola girdi?
4. **Bildirme oranı** – kaç kişi e-postayı şüpheli olarak bildirdi?

Dördüncü metrik en değerlisidir ve çoğu kurum onu hiç ölçmez. Bildirme oranının yükselmesi, çalışanların yalnızca tıklamamayı değil, **tehdidi BT'ye haber vermeyi** öğrendiğini gösterir. Gerçek bir saldırıda şirketi kurtaran da budur.

## 7. Tıklayanı eğitin, tekrarlayanı takip edin

İlk kampanyada tıklayanlar otomatik olarak kısa bir eğitim modülüne atanmalıdır: beş dakikadan kısa, Türkçe ve senaryoya özel. İkinci kampanyada yine tıklayanlar için ek modül ve isterseniz yöneticisiyle kısa bir koçluk görüşmesi.

Sonuçları disiplin aracı olarak kullanmayın. Program bir kez "ceza" olarak algılanırsa çalışanlar e-postaları bildirmek yerine gizlemeye başlar ve kurum gerçek saldırı anında kör kalır.

## 8. Raporlayın ve ritmi kurun

Kampanya biter bitmez tarihli bir rapor alın: hedef kitle, senaryo türü, dört metrik, departman karşılaştırması, eğitim atamaları. Bu rapor, program dosyanızın ikinci sayfasıdır; üçüncü kampanyadan sonra elinizde bir **trend** olur ve asıl değer orada ortaya çıkar.

Ritim olarak **aylık** simülasyonu öneriyoruz; çeyreklik bir alt sınırdır. Her kampanyada senaryo türünü ve kanalı değiştirin (e-posta, ardından SMS, ardından QR kod). Yıl sonunda elinizde 12 tarihli kampanya, departman bazlı bir gelişim eğrisi ve eğitim tamamlama kayıtları olur: KVKK idari tedbir dosyanıza, ISO 27001 farkındalık kanıtına ya da bir siber sigorta sorusuna koyabileceğiniz somut belge.

## Sık yapılan beş hata

- **Spam klasörüne düşen test:** izin listesi yapılmadan gönderim. Sonuç sahte bir "yüzde sıfır".
- **Gerçek marka taklidi:** hukuki risk ve çalışan güvensizliği. Yalnızca uydurma markalar.
- **Tek seferlik test:** trend yok, öğrenme yok. Programı aylık kurun.
- **Ceza kültürü:** tıklayanı teşhir etmek bildirme oranını öldürür.
- **Bildirme oranını ölçmemek:** en değerli metriği atlamak.

## Sonraki adım

İlk oltalama simülasyonunuz için gereken her şey (Türkçe şablonlar, izin listesi rehberi, eğitici açılış sayfaları, departman bazlı rapor) [oltalama simülasyonu](/tr/oltalama-simulasyonu) sayfasında anlatılıyor. Programın KVKK ile ilişkisini [KVKK farkındalık eğitimi](/tr/kvkk-farkindalik-egitimi) sayfasında, en sık görülen senaryoları ise [çalışanlar için e-posta güvenliği](/tr/blog/e-posta-guvenligi-egitimi-7-oltalama-senaryosu) yazısında bulabilirsiniz. 30 günlük ücretsiz deneme kredi kartı istemez; ilk kampanyanızı bugün gönderebilirsiniz.
