// PS-TIER2 PR-2 — expand server/seed_modules_tr.json with more Turkish awareness modules.
// Content only (markdown). NO video files are fabricated — modules are text/interactive. Actual
// video production (the tender's 100 videos) is out of code scope (OPEN-COMMITMENTS, owner Kaan).
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scanForRealBrands } from "../../server/ai/_core/guardrails";

const ROOT = process.cwd();
const FILE = join(ROOT, "server/seed_modules_tr.json");

type Module = { title: string; description: string; category: string; content: string; durationMinutes: number; difficulty: "beginner" | "intermediate" | "advanced"; language: "tr"; isBuiltIn: boolean; sortOrder: number };

const NEW: Omit<Module, "sortOrder" | "language" | "isBuiltIn">[] = [
  { title: "KVKK Farkındalığı: Çalışanın Sorumlulukları", category: "Uyumluluk", difficulty: "beginner", durationMinutes: 6,
    description: "6698 sayılı KVKK kapsamında her çalışanın kişisel veriyi koruma sorumlulukları.",
    content: "# KVKK Farkındalığı: Çalışanın Sorumlulukları\n\n6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK), kişisel veriyi işleyen herkesi ilgilendirir.\n\n## Kişisel veri nedir?\nKimliği belirli veya belirlenebilir gerçek kişiye ilişkin **her türlü bilgi**: ad-soyad, TC kimlik, telefon, e-posta, konum, sağlık verisi (özel nitelikli).\n\n## Temel ilkeler\n- **Amaçla sınırlılık**: Veriyi yalnızca toplanma amacı için kullanın.\n- **Ölçülülük**: Gerektiğinden fazla veri toplamayın.\n- **Saklama süresi**: Amaç bittiğinde veriyi silin/anonimleştirin.\n\n## Günlük davranışlar\n- Hassas belgeleri masada bırakmayın (temiz masa).\n- Kişisel veriyi yalnızca yetkiliyle ve güvenli kanaldan paylaşın.\n- Veri ihlali fark ederseniz **gecikmeden** ilgili birime bildirin.\n\n## Unutmayın\nKVKK'ya uyum bir kerelik değil, sürekli bir alışkanlıktır." },
  { title: "ISO/IEC 27001 Bilgi Güvenliği Temelleri", category: "Uyumluluk", difficulty: "intermediate", durationMinutes: 7,
    description: "ISO/IEC 27001:2022 bilgi güvenliği yönetim sisteminin çalışan açısından anlamı.",
    content: "# ISO/IEC 27001 Bilgi Güvenliği Temelleri\n\nISO/IEC 27001, bir kurumun bilgi güvenliğini **sistematik** olarak yönetmesini sağlayan uluslararası standarttır.\n\n## Üç temel hedef (CIA)\n- **Gizlilik**: Bilgiye yalnızca yetkililer erişir.\n- **Bütünlük**: Bilgi doğru ve değişmemiş kalır.\n- **Erişilebilirlik**: Bilgi gerektiğinde erişilebilir olur.\n\n## Çalışan olarak rolünüz\n- Politikalara uyun ve farkındalık eğitimlerini tamamlayın.\n- Varlıkları (cihaz, belge) sınıflandırmaya uygun kullanın.\n- Olağan dışı durumları raporlayın — kanıt kaybını önler.\n\n## Annex A kontrolleri\nStandart; erişim denetimi, farkındalık (A 6.3), olay yönetimi gibi kontrolleri içerir. Her kontrol bir davranışa dönüşür." },
  { title: "Smishing: SMS Oltalamasına Karşı Savunma", category: "Sosyal Mühendislik", difficulty: "beginner", durationMinutes: 5,
    description: "SMS yoluyla gelen oltalama (smishing) saldırılarını tanıma ve önleme.",
    content: "# Smishing: SMS Oltalaması\n\nSmishing, SMS üzerinden yapılan oltalamadır. Kısa mesajın samimi görünmesi tuzağın gücüdür.\n\n## Tipik işaretler\n- Kısaltılmış, tanımadığınız bağlantılar.\n- 'Kargonuz bekliyor', 'ödülünüz var', 'hesabınız kısıtlandı' aciliyeti.\n- Tanımadığınız numaradan kişisel/finansal bilgi isteği.\n\n## Ne yapmalı?\n- Bağlantıya **tıklamayın**; kurumun resmî uygulamasından kontrol edin.\n- Kişisel bilgi veya kod paylaşmayın.\n- Şüpheli mesajı ilgili operatöre/BT'ye bildirin ve silin.\n\n## Altın kural\nBeklemediğiniz bir SMS sizi acele ettiriyorsa, durun ve doğrulayın." },
  { title: "Quishing: QR Kod Dolandırıcılığı", category: "Tehdit Farkındalığı", difficulty: "beginner", durationMinutes: 5,
    description: "Sahte QR kodlarla yapılan oltalama (quishing) ve korunma yolları.",
    content: "# Quishing: QR Kod Dolandırıcılığı\n\nQuishing, zararlı bir adrese yönlendiren **sahte QR kodları** kullanır. QR kod okunduğunda hedef adres gizli kaldığından risklidir.\n\n## Nerede karşılaşılır?\n- Üzerine sahte etiket yapıştırılmış afiş/park makinesi.\n- E-postaya gömülü QR ile 'hesabınızı doğrulayın' isteği.\n\n## Korunma\n- QR okutunca açılan adresi **tıklamadan önce** okuyun; kısaltılmış/yabancı alan adına şüpheyle bakın.\n- Giriş bilgisi isteyen QR hedeflerine bilgi girmeyin.\n- Fiziksel QR'larda etiketin üzerine yapıştırma olup olmadığını kontrol edin.\n\n## Özet\nQR kod da bir bağlantıdır — aynı şüpheyle yaklaşın." },
  { title: "Çok Adımlı Doğrulama (MFA) Derinlemesine", category: "Güvenlik Temelleri", difficulty: "intermediate", durationMinutes: 6,
    description: "MFA türleri, MFA yorgunluğu saldırıları ve güvenli kullanım.",
    content: "# Çok Adımlı Doğrulama (MFA)\n\nMFA, parolaya ek bir doğrulama katmanı ekler; parola çalınsa bile hesabı korur.\n\n## MFA türleri (güçlüden zayıfa)\n1. Donanım anahtarı / passkey (en güçlü).\n2. Kimlik doğrulayıcı uygulama (TOTP).\n3. SMS kodu (SIM değiştirme riskine açık).\n\n## MFA yorgunluğu saldırısı\nSaldırgan tekrar tekrar onay isteği gönderir; yorulan kullanıcı **'onayla'** der. **Beklemediğiniz onay isteğini asla onaylamayın** ve BT'ye bildirin.\n\n## İyi uygulamalar\n- Mümkünse passkey/uygulama tabanlı MFA kullanın.\n- Onaylamadan önce isteğin sizden geldiğinden emin olun.\n- Yedek kodlarınızı güvenli saklayın." },
  { title: "Veri Sınıflandırması ve Doğru Paylaşım", category: "Güvenlik Temelleri", difficulty: "intermediate", durationMinutes: 6,
    description: "Bilgiyi hassasiyetine göre sınıflandırma ve her sınıf için doğru paylaşım.",
    content: "# Veri Sınıflandırması\n\nHer bilgi aynı hassasiyette değildir. Sınıflandırma, doğru korumayı uygulamanızı sağlar.\n\n## Örnek sınıflar\n- **Genel**: Serbestçe paylaşılabilir.\n- **Kurum içi**: Yalnızca çalışanlara.\n- **Gizli**: Yalnızca ilgili kişilere, şifreli paylaşım.\n- **Özel nitelikli**: Sağlık, biyometrik — en yüksek koruma.\n\n## Davranış kuralları\n- Sınıfa uygun kanal kullanın (gizli veriyi düz e-postayla göndermeyin).\n- Erişimi 'bilmesi gereken' ilkesiyle sınırlayın.\n- Artık gereksiz veriyi güvenle imha edin.\n\n## Özet\nDoğru etiket, doğru koruma demektir." },
  { title: "Yapay Zekâ ve Deepfake Farkındalığı", category: "Tehdit Farkındalığı", difficulty: "intermediate", durationMinutes: 6,
    description: "Yapay zekâ ile üretilen sahte ses/görüntü (deepfake) ve metin dolandırıcılıkları.",
    content: "# Yapay Zekâ ve Deepfake Farkındalığı\n\nSaldırganlar artık **yapay zekâ** ile ikna edici sahte ses, görüntü ve metin üretebiliyor.\n\n## Yeni riskler\n- **Ses klonlama**: Bir yöneticinin sesiyle 'acil ödeme' talebi.\n- **Deepfake video**: Görüntülü toplantıda sahte kişi.\n- **AI ile yazılmış oltalama**: Kusursuz dilde, kişiye özel mesajlar.\n\n## Savunma\n- Para/erişim talebini **her zaman ikinci bir kanaldan** doğrulayın (önceden bilinen numara).\n- Beklenmedik aciliyete şüpheyle yaklaşın; mükemmel dil artık güven işareti değildir.\n- Şüpheli ses/görüntü taleplerini bildirin.\n\n## Özet\nTeknoloji geliştikçe doğrulama alışkanlığı daha da önemlidir." },
  { title: "Temiz Masa ve Ekran Kilidi", category: "Fiziksel Güvenlik", difficulty: "beginner", durationMinutes: 4,
    description: "Temiz masa ve açık ekran bırakmama alışkanlığıyla fiziksel veri sızıntısını önleme.",
    content: "# Temiz Masa ve Ekran Kilidi\n\nFiziksel ortam da bir saldırı yüzeyidir. Basit alışkanlıklar büyük risk azaltır.\n\n## Temiz masa\n- Hassas belgeleri masada bırakmayın; kilitli dolaba kaldırın.\n- Yapışkan notlara parola yazmayın.\n- Yazıcıdan çıktıları hemen alın.\n\n## Ekran kilidi\n- Masanızdan ayrılırken **her zaman** ekranı kilitleyin (Win+L / Ctrl+Cmd+Q).\n- Otomatik kilidi kısa süreye ayarlayın.\n\n## Neden önemli?\nKilitsiz ekran veya açık belge, yoldan geçen birine saniyeler içinde erişim verir." },
  { title: "Tedarikçi ve Üçüncü Taraf Riski", category: "Tehdit Farkındalığı", difficulty: "advanced", durationMinutes: 7,
    description: "Tedarik zinciri ve üçüncü taraf erişimlerinden kaynaklanan güvenlik riskleri.",
    content: "# Tedarikçi ve Üçüncü Taraf Riski\n\nSaldırganlar bazen doğrudan değil, **tedarikçiniz üzerinden** gelir (tedarik zinciri saldırısı).\n\n## Riskler\n- Tedarikçi hesabının ele geçirilmesiyle size ulaşan sahte faturalar.\n- Üçüncü tarafa verilen geniş erişim yetkileri.\n- Güncellenmeyen tedarikçi yazılımı.\n\n## Çalışan olarak\n- Tedarikçiden gelen **ödeme/hesap değişikliği** taleplerini bilinen kanaldan doğrulayın.\n- Üçüncü taraflara 'bilmesi gereken' kadar erişim verilmesini destekleyin.\n- Olağan dışı tedarikçi davranışını bildirin.\n\n## Özet\nGüvenlik zincirinizin en zayıf halkası kadar güçlüdür." },
  { title: "Güvenli Dosya Paylaşımı", category: "Güvenlik Temelleri", difficulty: "beginner", durationMinutes: 5,
    description: "Dosyaları güvenli, izlenebilir ve yetkiyle paylaşmanın yolları.",
    content: "# Güvenli Dosya Paylaşımı\n\nYanlış paylaşılan tek bir dosya ciddi bir sızıntıya dönüşebilir.\n\n## İyi uygulamalar\n- Onaylı kurumsal paylaşım platformunu kullanın; kişisel bulut hesabı değil.\n- Bağlantıyı **yalnızca ilgili kişilere** ve gerektiğinde süreli olarak verin.\n- Hassas dosyaları şifreleyin/parolayla koruyun.\n- Paylaşım erişimlerini düzenli gözden geçirin ve gereksizleri kaldırın.\n\n## Kaçınılması gerekenler\n- 'Bağlantıya sahip herkes düzenleyebilir' ayarını hassas dosyada kullanmak.\n- Dosyayı tanımadığınız adreslere iletmek.\n\n## Özet\nDoğru kişi, doğru yetki, doğru süre." },
  { title: "Raporlama Kültürü: Şüpheliyi Bildir", category: "Olay Müdahalesi", difficulty: "beginner", durationMinutes: 4,
    description: "Şüpheli e-posta ve olayları bildirmenin neden en değerli davranış olduğu.",
    content: "# Raporlama Kültürü\n\nGüvenlikte en değerli tek davranış **bildirmektir**. Bir kişinin bildirimi tüm kurumu korur.\n\n## Neden bildirmeli?\n- Erken bildirim, saldırının yayılmadan durdurulmasını sağlar.\n- Tıkladığınızı fark ettiyseniz bile bildirmek zararı azaltır — **suçlama değil, hız** önemlidir.\n\n## Nasıl bildirilir?\n- Şüpheli e-postayı 'Phishing Bildir' eklentisiyle ya da BT'ye iletin.\n- Olayı gizlemeyin; gecikme kanıt kaybına yol açar.\n\n## Kültür\nBildiren kişi kahramandır; yanlış alarm bile değerlidir. Çekinmeden bildirin." },
  { title: "Hedefli Oltalama (Spear Phishing) ve Yöneticiye Özel Saldırı", category: "Sosyal Mühendislik", difficulty: "advanced", durationMinutes: 7,
    description: "Kişiye özel hazırlanmış hedefli oltalama ve üst düzey hedef (whaling) saldırıları.",
    content: "# Hedefli Oltalama (Spear Phishing)\n\nGenel oltalamanın aksine spear phishing **size özel** hazırlanır; adınızı, görevinizi, projelerinizi bilir.\n\n## Neden tehlikeli?\n- Kişisel ayrıntılar güven oluşturur.\n- Üst düzey hedefe yönelik 'whaling' saldırıları büyük mali zarara yol açabilir.\n\n## İşaretler\n- Size özel ama **beklemediğiniz** bir talep (acil ödeme, gizli transfer).\n- Alan adında ince sahtecilik (bir harf farkı).\n- 'Bunu kimseyle paylaşma' gizlilik baskısı.\n\n## Savunma\n- Finansal/erişim taleplerini **ikinci kanaldan** doğrulayın.\n- Alan adını harf harf kontrol edin.\n- Gizlilik baskısını bir uyarı işareti sayın.\n\n## Özet\nSize ne kadar özel görünürse, o kadar dikkatli doğrulayın." },
];

function main() {
  const existing: Module[] = JSON.parse(readFileSync(FILE, "utf8"));
  const haveTitles = new Set(existing.map((m) => m.title));
  let sort = Math.max(...existing.map((m) => m.sortOrder)) + 1;
  const added: Module[] = [];
  for (const n of NEW) {
    if (haveTitles.has(n.title)) continue;
    const hits = scanForRealBrands([n.title, n.description, n.content].join("\n"));
    if (hits.length) throw new Error(`module "${n.title}" references real brand: ${hits.join(",")}`);
    added.push({ ...n, language: "tr", isBuiltIn: true, sortOrder: sort++ });
  }
  const final = [...existing, ...added];
  console.log(`existing=${existing.length} added=${added.length} total=${final.length}`);
  if (process.argv.includes("--dry")) return;
  writeFileSync(FILE, JSON.stringify(final, null, 1) + "\n", "utf8");
  console.log(`wrote ${final.length} modules`);
}
main();
