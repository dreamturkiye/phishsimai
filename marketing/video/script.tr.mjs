// PhishSim AI — keynote v3 (cinematic, image-forward). headliner + 16 beats, ~4.5 min.
// Every scene has a full-bleed darkened cinematic backdrop (bg) + legibility scrim.
// audio = per-scene single-utterance VO (out/audio/<id>.mp3).
const F = { black: "Big Shoulders Display Black", disp: "Big Shoulders Display", bodyMed: "Geist Medium" };
const G = "#7CF2D8";

export const SCRIPT = [
  { id: "headliner", type: "headliner", seconds: 6.6, min: 6.6, audio: null, bg: "hook", scrim: "center",
    tagline: "Oltalamayı simüle edin. Ekibinizi koruyun." },

  { id: "problem", type: "statement", audio: "problem.mp3", min: 5.5, lead: 0.3, tail: 0.8, bg: "emails", scrim: "left",
    kicker: "TEHDİT", x: 154, y: 612,
    lines: [ { text: "Bir veri ihlali,", font: F.black, size: 92 },
             { text: "yalnızca tek bir tık uzakta.", font: F.black, size: 92, hi: "tek bir tık", hiFill: "#FF3D7F" } ] },

  { id: "cost", type: "stat", audio: "cost.mp3", min: 5, lead: 0.3, tail: 0.8, bg: "email3d", scrim: "center",
    kicker: "ORTALAMA MALİYET", countTo: 4.9, fmt: (v) => "$" + v.toFixed(1).replace(".", ",") + " Mn",
    label: "bir phishing ihlalinin ortalama bedeli" },

  { id: "promise", type: "shot", audio: "promise.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "man", scrim: "left",
    img: "r-hero.jpg", dim: [1860, 814], box: { x: 772, y: 300, w: 1010 },
    kb: { s0: 1.12, s1: 1.0, fy0: 0.32, fy1: 0.52 },
    kicker: "PHISHSIM AI", textX: 154, ty: 416,
    lines: [ { text: "Saldırganlardan", font: F.black, size: 76 },
             { text: "önce siz bulun.", font: F.black, size: 76, fill: G } ] },

  { id: "dashboard", type: "shot", audio: "dashboard.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "sphere", scrim: "left",
    img: "r-mockup.jpg", dim: [1760, 492], box: { x: 744, y: 414, w: 1070 },
    kb: { s0: 1.2, s1: 1.2, fx0: 0.24, fx1: 0.74, fy0: 0.5, fy1: 0.5 },
    kicker: "TEK PANO", textX: 154, ty: 420,
    lines: [ { text: "Risk, maruziyet", font: F.black, size: 72 },
             { text: "ve ilerleme.", font: F.black, size: 72, fill: G } ] },

  { id: "templates", type: "templates", audio: "templates.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "render", scrim: "center",
    logos: ["microsoft", "apple", "amazon", "google", "paypal", "netflix", "linkedin", "slack", "stripe", "adobe", "github", "spotify"],
    big: "500+ Türkçe şablon",
    lines: [ { text: "Yüzlerce hazır şablon,", font: F.black, size: 60 },
             { text: "yapay zekâ ile sınırsız.", font: F.black, size: 60, fill: G } ] },

  { id: "autopilot", type: "shot", audio: "autopilot.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "wave", scrim: "left",
    img: "r-ai6.jpg", dim: [1760, 1425], box: { x: 744, y: 150, w: 1038 },
    kb: { s0: 1.06, s1: 1.0, fy0: 0.28, fy1: 0.55 },
    kicker: "AI AUTOPILOT", textX: 154, ty: 356,
    lines: [ { text: "Otonom kampanyalar.", font: F.black, size: 66 },
             { text: "Yapay zekâ sizin yerinize.", font: F.black, size: 54, fill: G } ] },

  { id: "training", type: "shot", audio: "training.mp3", min: 6, lead: 0.35, tail: 0.9, bg: "desk", scrim: "left",
    img: "r-ai6.jpg", dim: [1760, 1425], box: { x: 744, y: 190, w: 1038 },
    kb: { s0: 1.65, s1: 1.65, fx0: 0.2, fx1: 0.34, fy0: 0.82, fy1: 0.82 },
    kicker: "ANINDA MİKRO-EĞİTİM", textX: 154, ty: 376,
    lines: [ { text: "Hata,", font: F.black, size: 84 },
             { text: "öğrenmeye dönüşür.", font: F.black, size: 60, fill: G } ] },

  { id: "risk", type: "gauge", audio: "risk.mp3", min: 6, lead: 0.35, tail: 0.8, target: 73, bg: "sphere", scrim: "right",
    kicker: "İNSAN RİSK SKORU",
    lines: [ { text: "Riski ölçün.", font: F.black, size: 82 },
             { text: "Kişi kişi, canlı.", font: F.black, size: 82, fill: G } ],
    chips: ["0–100 skor", "Tıklama olasılığı", "A–F notu"] },

  { id: "darkweb", type: "panel", panel: "darkweb", audio: "darkweb.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "emails", scrim: "left",
    kicker: "KARANLIK AĞ", textX: 154, ty: 300, textW: 600,
    lines: [ { text: "Sızan kimlik", font: F.black, size: 76 },
             { text: "bilgilerini görün.", font: F.black, size: 76, fill: G } ],
    badge: "Tüm planlarda ücretsiz" },

  { id: "channels", type: "panel", panel: "channels", audio: "channels.mp3", min: 7, lead: 0.35, tail: 0.8, bg: "desk", scrim: "left",
    kicker: "GERÇEK KANALLAR", textX: 154, ty: 320, textW: 600,
    lines: [ { text: "E-posta, SMS, sesli.", font: F.black, size: 60 },
             { text: "Tek tıkla bildir.", font: F.black, size: 72, fill: G } ] },

  { id: "integrate", type: "shot", audio: "integrate.mp3", min: 7, lead: 0.35, tail: 0.8, bg: "laptop", scrim: "left",
    img: "r-toolkit.jpg", dim: [1760, 1048], box: { x: 744, y: 180, w: 1038 },
    kb: { s0: 1.65, s1: 1.65, fx0: 0.3, fx1: 0.62, fy0: 0.56, fy1: 0.56 },
    kicker: "ENTEGRASYON & UYUM", textX: 154, ty: 356,
    lines: [ { text: "Dizin eşitleme.", font: F.black, size: 66 },
             { text: "Anketler, sertifikalar.", font: F.black, size: 56, fill: G } ] },

  { id: "export", type: "shot", audio: "export.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "laptop", scrim: "left",
    img: "r-toolkit.jpg", dim: [1760, 1048], box: { x: 744, y: 180, w: 1038 },
    kb: { s0: 1.65, s1: 1.65, fx0: 0.82, fx1: 0.2, fy0: 0.56, fy1: 0.8 },
    kicker: "DIŞA AKTAR & BAĞLAN", textX: 154, ty: 356,
    lines: [ { text: "SIEM ve dışa aktarma.", font: F.black, size: 58 },
             { text: "2FA ve API.", font: F.black, size: 76, fill: G } ] },

  { id: "toolkit", type: "shot", audio: "toolkit.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "email3d", scrim: "left",
    img: "r-toolkit.jpg", dim: [1760, 1048], box: { x: 720, y: 180, w: 1060 },
    kb: { s0: 1.5, s1: 1.02, fx0: 0.5, fx1: 0.5, fy0: 0.56, fy1: 0.5 },
    kicker: "EKSİKSİZ ARAÇ SETİ", textX: 154, ty: 400,
    lines: [ { text: "Her şey", font: F.black, size: 80 },
             { text: "tek platformda.", font: F.black, size: 80, fill: G } ] },

  { id: "mia", type: "panel", panel: "mia", audio: "mia.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "crowd", scrim: "left",
    kicker: "MİA & OYUNLAŞTIRMA", textX: 154, ty: 320, textW: 600,
    lines: [ { text: "Mia yanınızda.", font: F.black, size: 76 },
             { text: "Oyunla motive edin.", font: F.black, size: 60, fill: G } ] },

  { id: "pricing", type: "shot", audio: "pricing.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "hook", scrim: "left",
    img: "r-pricing.jpg", dim: [1760, 733], box: { x: 744, y: 320, w: 1056 },
    kb: { s0: 1.08, s1: 1.0, fy0: 0.38, fy1: 0.52 },
    kicker: "10 DAKİKADA HAZIR", textX: 154, ty: 416,
    lines: [ { text: "Şeffaf fiyat.", font: F.black, size: 78 },
             { text: "Kart gerekmez.", font: F.black, size: 60, fill: G } ] },

  { id: "close", type: "endcard", audio: "close.mp3", min: 6, lead: 0.4, tail: 1.3, bg: "crowd", scrim: "center",
    cta: "Beklemeyin. Test edin.",
    button: "Ücretsiz Deneyin",
    foot: "phishsimai.com   ·   30 gün ücretsiz   ·   kredi kartı gerekmez" },
];
