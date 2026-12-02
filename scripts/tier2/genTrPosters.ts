// PS-TIER2 PR-2 — generate a STARTER set of printable Turkish awareness posters as self-contained
// HTML (inline CSS, A4 portrait, print-friendly). ~12 posters, NOT 50 — the remaining ~38 need
// graphic design (OPEN-COMMITMENTS, owner Kaan). Concept A accent palette; no real brand.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { scanForRealBrands } from "../../server/ai/_core/guardrails";

const ROOT = process.cwd();
const OUT = join(ROOT, "client/public/posters/tr");

type Poster = { slug: string; eyebrow: string; title: string; lead: string; tips: string[]; footer: string; accent: string };

const POSTERS: Poster[] = [
  { slug: "dusun-sonra-tikla", accent: "#6366f1", eyebrow: "Oltalama", title: "Önce DÜŞÜN, sonra TIKLA", lead: "Beklemediğin bir bağlantı seni acele ettiriyorsa, dur.", tips: ["Gönderen adresini kontrol et", "Bağlantının üzerine gel, hedefi gör", "Şüphede tıklama — bildir"], footer: "Bir saniyelik duraklama, bir saldırıyı durdurabilir." },
  { slug: "guclu-parola", accent: "#0ea5e9", eyebrow: "Parola", title: "Uzun, benzersiz, yönetilen PAROLA", lead: "Her hesaba farklı ve uzun parola kullan.", tips: ["Parola yöneticisi kullan", "Aynı parolayı tekrar etme", "Mümkün olan her yerde MFA aç"], footer: "Parolanı kimseyle paylaşma — BT bile istemez." },
  { slug: "mfa-ac", accent: "#22c55e", eyebrow: "Hesap Güvenliği", title: "MFA'yı AÇ, hesabını KİLİTLE", lead: "Parolan çalınsa bile ikinci katman seni korur.", tips: ["Uygulama tabanlı MFA tercih et", "Beklemediğin onayı ASLA onaylama", "Yedek kodlarını güvenli sakla"], footer: "Beklenmedik onay isteği gelirse BT'ye bildir." },
  { slug: "sifreli-ekran", accent: "#f59e0b", eyebrow: "Fiziksel Güvenlik", title: "Kalkarken EKRANI KİLİTLE", lead: "Açık ekran, yoldan geçen herkese davetiye çıkarır.", tips: ["Win+L / Ctrl+Cmd+Q", "Hassas belgeleri masada bırakma", "Yazıcı çıktını hemen al"], footer: "Temiz masa, güvenli masa." },
  { slug: "supheliyi-bildir", accent: "#ef4444", eyebrow: "Raporlama", title: "Şüpheliyi BİLDİR", lead: "Bildirmek, güvenlikte en değerli davranıştır.", tips: ["‘Phishing Bildir’ ile ilet", "Tıkladıysan bile hemen bildir", "Gizleme — hız kanıt kaybını önler"], footer: "Bildiren kişi kahramandır; yanlış alarm bile değerlidir." },
  { slug: "usb-bulma", accent: "#a855f7", eyebrow: "Çıkarılabilir Medya", title: "Yerde bulduğun USB'yi TAKMA", lead: "Sahipsiz USB bellekler tuzak olabilir.", tips: ["Bilinmeyen USB'yi cihazına takma", "BT ekibine teslim et", "Yalnızca onaylı cihazları kullan"], footer: "Merak, en kolay istismar edilen duygudur." },
  { slug: "sms-tuzagi", accent: "#14b8a6", eyebrow: "Smishing", title: "SMS'teki bağlantıya DİKKAT", lead: "‘Kargon bekliyor’, ‘ödülün var’ mesajları tuzak olabilir.", tips: ["Kısaltılmış bağlantılara tıklama", "Resmî uygulamadan kontrol et", "Kod/kişisel bilgi paylaşma"], footer: "Beklemediğin bir SMS seni acele ettiriyorsa, doğrula." },
  { slug: "qr-kod", accent: "#eab308", eyebrow: "Quishing", title: "QR kod da bir BAĞLANTIDIR", lead: "Sahte QR kodları gizli zararlı adreslere yönlendirir.", tips: ["Açılan adresi tıklamadan oku", "Üzerine yapıştırılmış etikete şüphe duy", "Giriş bilgisi isteyen QR'a bilgi girme"], footer: "Okutmadan önce nereye gittiğini bil." },
  { slug: "ceo-dolandiriciligi", accent: "#f43f5e", eyebrow: "BEC / CEO Dolandırıcılığı", title: "Acil ödeme talebini DOĞRULA", lead: "Yönetici gibi görünen aciliyet, dolandırıcılık olabilir.", tips: ["İkinci bir kanaldan doğrula", "‘Gizli tut’ baskısına şüpheyle bak", "Hesap/IBAN değişikliğini teyit et"], footer: "Aciliyet + gizlilik = dur ve doğrula." },
  { slug: "kvkk-veri", accent: "#3b82f6", eyebrow: "KVKK", title: "Kişisel veriyi KORU", lead: "Kişisel veri, kimliği belirlenebilir kişiye ait her bilgidir.", tips: ["Yalnızca gerektiği kadar topla", "Yetkiliyle ve güvenli kanaldan paylaş", "İhlali gecikmeden bildir"], footer: "KVKK uyumu bir kerelik değil, alışkanlıktır." },
  { slug: "halka-acik-wifi", accent: "#06b6d4", eyebrow: "Uzaktan Çalışma", title: "Halka açık Wi-Fi'de VPN kullan", lead: "Ortak ağlarda trafiğin izlenebilir.", tips: ["Kurumsal hesaba VPN ile bağlan", "Hassas işi güvenmediğin ağda yapma", "HTTPS tek başına yeterli değildir"], footer: "Güvenli bağlantı, güvenli iş demektir." },
  { slug: "deepfake", accent: "#8b5cf6", eyebrow: "Yapay Zekâ Tehditleri", title: "Sesi/görüntüyü DOĞRULA", lead: "Yapay zekâ, bir yöneticinin sesini taklit edebilir.", tips: ["Para/erişim talebini önceden bilinen numaradan doğrula", "Mükemmel dil artık güven işareti değil", "Şüpheli ses/görüntüyü bildir"], footer: "Teknoloji geliştikçe doğrulama daha önemli." },
];

function render(p: Poster): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const tips = p.tips.map((t) => `<li>${esc(t)}</li>`).join("");
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>${esc(p.title)} — Güvenlik Afişi</title><style>
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{font-family:Segoe UI,Arial,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;align-items:center;justify-content:center;padding:24px}
.sheet{width:210mm;min-height:297mm;background:linear-gradient(160deg,#0f172a 0%,#111c34 100%);border:1px solid #334155;border-radius:16px;padding:28mm 22mm;display:flex;flex-direction:column;position:relative;overflow:hidden}
.bar{position:absolute;top:0;left:0;right:0;height:14mm;background:${p.accent}}
.eyebrow{margin-top:10mm;font-size:16pt;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${p.accent}}
h1{font-size:44pt;line-height:1.08;font-weight:900;color:#f8fafc;margin:8mm 0 6mm}
.lead{font-size:18pt;line-height:1.5;color:#cbd5e1;margin-bottom:12mm}
ul{list-style:none;margin:0 0 auto}
li{font-size:16pt;line-height:1.5;color:#e2e8f0;padding:4mm 0 4mm 12mm;position:relative;border-top:1px solid #1e293b}
li::before{content:"\\2713";position:absolute;left:0;color:${p.accent};font-weight:900}
.footer{margin-top:14mm;padding-top:8mm;border-top:2px solid ${p.accent};font-size:15pt;font-weight:700;color:#f8fafc}
.brand{margin-top:6mm;font-size:11pt;color:#64748b}
@media print{body{background:#fff;padding:0}.sheet{border:none;border-radius:0;background:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body><div class="sheet"><div class="bar"></div><div class="eyebrow">${esc(p.eyebrow)}</div><h1>${esc(p.title)}</h1><p class="lead">${esc(p.lead)}</p><ul>${tips}</ul><div class="footer">${esc(p.footer)}</div><div class="brand">Güvenlik Farkındalığı · PhishSim AI</div></div></body></html>`;
}

function main() {
  const index: string[] = [];
  for (const p of POSTERS) {
    const hits = scanForRealBrands([p.title, p.lead, ...p.tips, p.footer, p.eyebrow].join("\n"));
    if (hits.length) throw new Error(`poster ${p.slug} references real brand: ${hits.join(",")}`);
    const html = render(p);
    writeFileSync(join(OUT, `${p.slug}.html`), html, "utf8");
    index.push(`<li><a href="./${p.slug}.html">${p.eyebrow} — ${p.title}</a></li>`);
  }
  const idx = `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><title>Güvenlik Afişleri (TR)</title><style>body{font-family:Segoe UI,Arial,sans-serif;background:#0f172a;color:#e2e8f0;padding:40px;max-width:720px;margin:0 auto}h1{color:#f8fafc}a{color:#818cf8}li{padding:6px 0}</style></head><body><h1>Güvenlik Farkındalığı Afişleri (Türkçe)</h1><p style="color:#94a3b8">Yazdırılabilir, A4 afişler. Başlangıç seti (${POSTERS.length} adet); kalan afişler tasarım gerektirir.</p><ul>${index.join("")}</ul></body></html>`;
  writeFileSync(join(OUT, "index.html"), idx, "utf8");
  console.log(`wrote ${POSTERS.length} posters + index to ${OUT}`);
}
main();
