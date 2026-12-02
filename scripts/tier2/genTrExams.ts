// PS-TIER2 PR-2 — generate Turkish security-awareness quiz/exam sets in the existing quiz schema
// (QuizQuestion[] = {id, question, options[], correctIndex, explanation}). Topics: KVKK, phishing
// cues, social engineering, malware, password hygiene, safe browsing, mobile, data handling.
// Deterministic + offline. Validates each question (options 3-5, correctIndex in range, non-empty
// explanation, no real-brand reference) and writes distinct exam sets to server/seed_exams_tr.json.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { scanForRealBrands } from "../../server/ai/_core/guardrails";

const ROOT = process.cwd();
const FILE = join(ROOT, "server/seed_exams_tr.json");

type Q = { question: string; options: string[]; correctIndex: number; explanation: string };
type Topic = { key: string; title: string; questions: Q[] };

const BANK: Topic[] = [
  { key: "kvkk", title: "KVKK ve Kişisel Veri", questions: [
    { question: "KVKK kapsamında kişisel veri nedir?", options: ["Yalnızca TC kimlik numarası", "Kimliği belirli veya belirlenebilir kişiye ilişkin her türlü bilgi", "Sadece sağlık verileri", "Yalnızca finansal veriler"], correctIndex: 1, explanation: "Kişisel veri, kimliği belirli ya da belirlenebilir gerçek kişiye ilişkin her türlü bilgidir." },
    { question: "Bir müşterinin kimlik fotokopisini e-postayla paylaşmanız gerekiyorsa en doğru davranış hangisidir?", options: ["Düz e-postayla hemen gönderirim", "Gerekliyse şifreli/korumalı biçimde ve yalnızca yetkili kişiye gönderirim", "Herkese kapalı grup e-postasına eklerim", "Anlık mesajlaşma uygulamasından gönderirim"], correctIndex: 1, explanation: "Kişisel veriler yalnızca gerekli olduğunda, yetkiliyle ve uygun güvenlik önlemiyle paylaşılmalıdır." },
    { question: "Veri ihlali fark ettiğinizde ilk yapmanız gereken nedir?", options: ["Kimseye söylemem, kendim çözerim", "Durumu gizlerim", "Gecikmeden yetkili birime/veri sorumlusuna bildiririm", "E-postayı silerim"], correctIndex: 2, explanation: "İhlaller gecikmeden ilgili birime bildirilmelidir; gizlemek yükümlülük ihlalidir." },
    { question: "Açık rıza KVKK'da ne anlama gelir?", options: ["Varsayılan olarak verilmiş sayılır", "Belirli bir konuya ilişkin, bilgilendirmeye dayanan ve özgür iradeyle açıklanan onaydır", "Sadece sözlü olur", "Geri alınamaz"], correctIndex: 1, explanation: "Açık rıza; belirli konuya ilişkin, bilgilendirilmiş ve özgür iradeyle verilen, geri alınabilen onaydır." },
  ]},
  { key: "phishing", title: "Oltalama (Phishing) İşaretleri", questions: [
    { question: "Aşağıdakilerden hangisi oltalama e-postasının tipik işaretidir?", options: ["Beklenen, tanıdık bir gönderen", "Aciliyet baskısı ve tehdit dili", "Doğru imla ve kurumsal üslup", "Hiçbir bağlantı içermemesi"], correctIndex: 1, explanation: "Aciliyet ve tehdit dili, acele ettirip düşünmeden tıklatmak için kullanılır." },
    { question: "Bir bağlantının gerçek adresini tıklamadan nasıl kontrol edersiniz?", options: ["Hemen tıklarım", "Fareyi bağlantının üzerine getirip hedef adrese bakarım", "Bağlantıyı kopyalayıp tarayıcıya güvenerek yapıştırırım", "Kontrol etmeye gerek yoktur"], correctIndex: 1, explanation: "İmleci bağlantı üzerine getirmek, tıklamadan gerçek hedef adresi gösterir." },
    { question: "Tanımadığınız bir gönderenden gelen 'hesabınızı doğrulayın' e-postasına ne yaparsınız?", options: ["Bağlantıya tıklayıp bilgilerimi girerim", "Eki açarım", "Tıklamam; resmî uygulama/siteden kendim giriş yaparım veya bildiririm", "Yanıtlayıp bilgilerimi sorarım"], correctIndex: 2, explanation: "Giriş doğrulaması asla e-postadaki bağlantıdan yapılmaz; resmî kanaldan kontrol edin." },
    { question: "Gönderen adı tanıdık ama e-posta adresi farklı görünüyorsa bu nedir?", options: ["Normaldir", "Olası bir sahtecilik/oltalama işareti", "Teknik bir hata", "Önemsizdir"], correctIndex: 1, explanation: "Görünen ad taklit edilebilir; gerçek gönderen adresinin uyuşmaması güçlü bir uyarıdır." },
  ]},
  { key: "sosyal-muh", title: "Sosyal Mühendislik", questions: [
    { question: "Telefonla arayıp 'BT'denim, parolanı söyle' diyen kişiye ne yaparsınız?", options: ["Parolamı söylerim", "Parolamı asla söylemem; kimliği bağımsız kanaldan doğrularım", "SMS'le gönderirim", "E-postayla iletirim"], correctIndex: 1, explanation: "Hiçbir meşru BT ekibi parolanızı istemez; kimliği bağımsız kanaldan doğrulayın." },
    { question: "Bir yabancı 'kapıda ellerim dolu' diyerek güvenli kapıdan birlikte girmek isterse?", options: ["Kapıyı tutar, içeri alırım", "Kibarca kendi kartıyla girmesini isterim (tailgating riski)", "Hiç umursamam", "Kartımı ödünç veririm"], correctIndex: 1, explanation: "Tailgating (peşine takılma) yaygın bir fiziksel sosyal mühendislik tekniğidir." },
    { question: "Sosyal mühendisliğin temel hedefi nedir?", options: ["Donanımı bozmak", "İnsanı manipüle ederek bilgi veya erişim elde etmek", "Ağ hızını düşürmek", "Yazıcıyı kullanmak"], correctIndex: 1, explanation: "Sosyal mühendislik teknik açıktan çok insan davranışını hedefler." },
    { question: "Acil ödeme talep eden, üst yönetici gibi görünen beklenmedik e-postaya (CEO dolandırıcılığı) ne yaparsınız?", options: ["Hemen öderim", "İşlemi bilinen bir kanaldan doğrularım", "Yanıtlayıp onay isterim", "Görmezden gelip silerim ve kimseye demem"], correctIndex: 1, explanation: "Yönetici kimliğine bürünen aciliyet talepleri bağımsız kanaldan doğrulanmalıdır." },
  ]},
  { key: "malware", title: "Zararlı Yazılım", questions: [
    { question: "Beklemediğiniz bir ekte '.exe' veya makro içeren belge gelirse?", options: ["Açarım", "Açmam; göndereni doğrular, şüpheliyse BT'ye bildiririm", "Makroları etkinleştiririm", "Masaüstüne kaydedip çalıştırırım"], correctIndex: 1, explanation: "Beklenmeyen yürütülebilir dosyalar ve makrolar zararlı yazılımın en yaygın bulaşma yoludur." },
    { question: "Fidye yazılımı (ransomware) ne yapar?", options: ["Hızı artırır", "Dosyaları şifreleyip erişimi engeller ve fidye ister", "Yazıcıyı onarır", "Yedek alır"], correctIndex: 1, explanation: "Fidye yazılımı dosyaları şifreler ve çözmek için ödeme talep eder; düzenli yedek kritiktir." },
    { question: "Zararlı yazılıma karşı en etkili önlemlerden biri nedir?", options: ["Güncellemeleri ertelemek", "Güncel yazılım, antivirüs ve düzenli yedekleme", "Her eki açmak", "Antivirüsü kapatmak"], correctIndex: 1, explanation: "Güncel sistem, güvenlik yazılımı ve yedekleme zararlı yazılım riskini büyük ölçüde azaltır." },
  ]},
  { key: "parola", title: "Parola Hijyeni", questions: [
    { question: "En güvenli parola yaklaşımı hangisidir?", options: ["Her yerde aynı basit parola", "Uzun, benzersiz parolalar ve bir parola yöneticisi", "Doğum tarihi", "123456"], correctIndex: 1, explanation: "Her hesaba uzun ve benzersiz parola; bunları bir parola yöneticisiyle saklamak en sağlıklısıdır." },
    { question: "Çok adımlı doğrulama (MFA) neden önemlidir?", options: ["Gereksizdir", "Parola çalınsa bile ikinci bir doğrulama katmanı sağlar", "Girişi yavaşlatır sadece", "Parolayı gereksiz kılar"], correctIndex: 1, explanation: "MFA, parola ele geçse bile hesabı koruyan ek bir güvenlik katmanıdır." },
    { question: "Parolanızı başka bir hesapta tekrar kullanmanın riski nedir?", options: ["Risk yoktur", "Bir sızıntı diğer tüm hesapları da açık hale getirir", "Girişi hızlandırır", "Sadece estetik"], correctIndex: 1, explanation: "Parola tekrarı, bir sızıntıda tüm hesapların ele geçmesine yol açar (credential stuffing)." },
  ]},
  { key: "guvenli-gezinme", title: "Güvenli İnternet Kullanımı", questions: [
    { question: "Halka açık Wi-Fi'de kurumsal hesaba bağlanırken en doğru davranış?", options: ["Doğrudan bağlanırım", "VPN kullanırım", "Parolamı herkese açık paylaşırım", "Güvenlik önemsizdir"], correctIndex: 1, explanation: "Halka açık ağlarda trafiğinizi korumak için VPN kullanın." },
    { question: "Bir sitenin adresinde 'https' ve kilit simgesi ne anlama gelir?", options: ["Sitenin kesinlikle güvenilir olduğunu", "Yalnızca bağlantının şifreli olduğunu; site yine sahte olabilir", "Hiçbir şeyi", "Virüs olmadığını"], correctIndex: 1, explanation: "HTTPS yalnızca şifreli iletişimi gösterir; sahte siteler de HTTPS kullanabilir, adrese dikkat edin." },
    { question: "Tarayıcınız bir sertifika uyarısı verdiğinde?", options: ["Görmezden gelip devam ederim", "Durup nedenini anlar, şüpheliyse devam etmem", "Parolamı girerim", "Uyarıyı kapatırım"], correctIndex: 1, explanation: "Sertifika uyarıları araya girme/sahtecilik işareti olabilir; dikkate alın." },
  ]},
  { key: "veri-isleme", title: "Veri Taşıma ve Saklama", questions: [
    { question: "Hassas belgeleri kişisel USB belleğe kopyalamak neden risklidir?", options: ["Risk yoktur", "Kayıp/çalınma ve kontrolsüz veri sızıntısına yol açabilir", "Daha hızlıdır", "Zorunludur"], correctIndex: 1, explanation: "Kişisel taşınabilir ortamlar veri sızıntısı ve kayıp riskini artırır; kurum politikasına uyun." },
    { question: "Artık gerekmeyen hassas kağıt belgeler nasıl imha edilmelidir?", options: ["Çöpe atılır", "Kağıt öğütücüyle imha edilir", "Masada bırakılır", "Geri dönüşüme olduğu gibi atılır"], correctIndex: 1, explanation: "Hassas belgeler okunamaz hale getirilerek (öğütme) imha edilmelidir." },
    { question: "Ekranınızdan ayrılırken en doğru davranış?", options: ["Açık bırakırım", "Ekranı kilitlerim", "Parolamı yapıştırırım", "Önemli değil"], correctIndex: 1, explanation: "Kısa süreli bile olsa ekranı kilitlemek yetkisiz erişimi önler (clean desk/clear screen)." },
  ]},
  { key: "mobil", title: "Mobil ve Cihaz Güvenliği", questions: [
    { question: "Telefonunuza uygulama yüklerken en güvenli kaynak?", options: ["Rastgele bağlantılar", "Resmî uygulama mağazası", "E-postadaki APK", "Bilinmeyen siteler"], correctIndex: 1, explanation: "Uygulamaları yalnızca resmî mağazalardan yükleyin; yan yükleme riski artırır." },
    { question: "İş telefonunuz kaybolursa ilk adım?", options: ["Beklerim", "Durumu derhal BT'ye bildiririm (uzaktan kilit/silme için)", "Kimseye söylemem", "Yeni telefon alırım"], correctIndex: 1, explanation: "Kayıp cihaz derhal bildirilmeli ki uzaktan kilitleme/silme yapılabilsin." },
  ]},
];

function validateQ(q: Q): string | null {
  if (!q.question || q.question.length < 8) return "question too short";
  if (!Array.isArray(q.options) || q.options.length < 3 || q.options.length > 5) return "bad options count";
  if (!(q.correctIndex >= 0 && q.correctIndex < q.options.length)) return "correctIndex out of range";
  if (!q.explanation || q.explanation.length < 8) return "explanation too short";
  const hits = scanForRealBrands([q.question, ...q.options, q.explanation].join("\n"));
  if (hits.length) return "real brand: " + hits.join(",");
  return null;
}

// Build 50 distinct exam sets: each is a rotating 5-question window across the full pooled bank,
// labelled by a leading topic. Distinct question-id combinations guarantee distinct sets.
function main() {
  const dry = process.argv.includes("--dry");
  // flat pool with stable ids topic.n
  const pool: { id: string; topicKey: string; topicTitle: string; q: Q }[] = [];
  for (const t of BANK) t.questions.forEach((q, i) => {
    const issue = validateQ(q);
    if (issue) throw new Error(`invalid question ${t.key}.${i}: ${issue}`);
    pool.push({ id: `${t.key}.${i + 1}`, topicKey: t.key, topicTitle: t.title, q });
  });
  const diffs = ["beginner", "intermediate", "advanced"] as const;
  const exams: any[] = [];
  const seenCombos = new Set<string>();
  const N = pool.length;
  // Deterministic PRNG (mulberry32) so each exam is a DISTINCT 5-question combination, reproducibly.
  const prng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick5 = (seed: number) => {
    const idx = pool.map((_, i) => i);
    const rnd = prng(seed);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx.slice(0, 5).map((i) => pool[i]);
  };
  for (let s = 0; s < 50; s++) {
    let set = pick5(s + 1);
    let attempt = 0;
    while (seenCombos.has(set.map((p) => p.id).sort().join("|")) && attempt < 200) { attempt++; set = pick5((s + 1) * 1000 + attempt); }
    seenCombos.add(set.map((p) => p.id).sort().join("|"));
    const lead = set[0];
    exams.push({
      title: `Güvenlik Sınavı ${s + 1}: ${lead.topicTitle}`,
      description: `${lead.topicTitle} ağırlıklı kısa güvenlik farkındalığı sınavı.`,
      category: lead.topicTitle,
      difficulty: diffs[s % 3],
      language: "tr",
      questions: set.map((p, i) => ({ id: `s${s + 1}q${i + 1}`, question: p.q.question, options: p.q.options, correctIndex: p.q.correctIndex, explanation: p.q.explanation })),
    });
  }
  console.log(`bank questions=${pool.length} exams=${exams.length} distinct combos=${seenCombos.size}`);
  if (dry) { console.log("--dry: nothing written"); return; }
  writeFileSync(FILE, JSON.stringify(exams, null, 1) + "\n", "utf8");
  console.log(`wrote ${exams.length} exams to ${FILE}`);
}
main();
