import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurmadır (HızlıKargo). Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "09-smishing-mobil-oltalama",
  title: "SMS ve Mobil Oltalama (Smishing)",
  topic: "smishing",
  category: "awareness",
  summary: "Kısa mesaj ve mobil kanallardan gelen oltalama saldırılarını tanıyın.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Mobil · 09",
      heading: "SMS ve mobil oltalama",
      subheading: "Smishing: oltalama artık cebinizde.",
      narration:
        "Oltalama yalnızca e-postada kalmaz. SMS, mesajlaşma uygulamaları ve QR kodları üzerinden gelen saldırılara smishing denir. Telefonda her şey daha küçük ve daha acele olduğu için bu saldırılar daha etkilidir.",
      seconds: 9,
    },
    {
      id: "neden-etkili",
      layout: "statement",
      kicker: "Neden tehlikeli",
      statement: "Küçük ekranda adresi göremez, acele eder ve daha kolay tıklarsınız.",
      highlight: "daha kolay tıklarsınız",
      narration:
        "Mobil cihazlarda bağlantının gerçek adresini görmek zordur, bildirimler bizi acele ettirir ve yürürken dikkatimiz dağınıktır. İşte bu yüzden smishing, e-postadan bile daha kolay sonuç alır.",
      caption: "Küçük ekran, dağınık dikkat ve acele; smishing’i etkili kılar.",
      seconds: 9,
    },
    {
      id: "sik-senaryolar",
      layout: "bullets",
      kicker: "Sık senaryolar",
      heading: "Tanıdık mesajlar",
      bullets: [
        { text: "“Kargonuz teslim edilemedi, ücret ödeyin” bağlantısı", kind: "dont" },
        { text: "“Hesabınız kilitlendi, hemen doğrulayın”", kind: "dont" },
        { text: "“Ödül kazandınız, bilgilerinizi girin”", kind: "dont" },
        { text: "Sahte QR kod: menü/park yerine ödeme sayfası", kind: "dont" },
        { text: "Tanımadığınız numaradan “merhaba” ile başlayan sohbet", kind: "dont" },
      ],
      narration:
        "En sık senaryolar bellidir: teslim edilemeyen kargo, kilitlenen hesap, kazanılan ödül, sahte QR kodları ve tanımadığınız numaralardan gelen samimi sohbetler. Hepsinin ortak amacı sizi bir bağlantıya ya da ödemeye yönlendirmektir.",
      caption: "Kargo, hesap kilidi, ödül, sahte QR, tanımadık numaradan sohbet.",
      seconds: 13,
    },
    {
      id: "ornek",
      layout: "email",
      kicker: "Örnek · sahte kargo SMS’i",
      heading: "Küçük bir ücret tuzağı",
      email: {
        sender: "SMS — gönderen: +90 5xx xxx xx xx",
        subject: "HızlıKargo: paketiniz beklemede",
        body: [
          "“Paketiniz teslim edilemedi. 7,90 TL gümrük ücretini ödeyin:",
          "hizlikargo-teslimat.co/odeme",
          "Aksi hâlde paket iade edilecektir.”",
        ],
        cues: [
          { label: "Sahte alan adı", target: "hizlikargo-teslimat.co" },
          { label: "Küçük ücret tuzağı", target: "“7,90 TL”" },
          { label: "Aciliyet/tehdit", target: "“iade edilecek”" },
          { label: "Beklenmeyen mesaj", target: "sipariş vermediniz" },
        ],
      },
      narration:
        "Bu klasik bir sahte kargo mesajıdır. Çok küçük bir ücret istenir; çünkü küçük tutar, kart bilgilerinizi girmenizi mantıklı gösterir. Oysa amaç o yedi lira değil, kart bilgilerinizdir. Alan adı da gerçek kargo firmasının adresi değildir.",
      caption: "Küçük ücret bir bahanedir; asıl hedef kart bilgilerinizdir.",
      seconds: 14,
    },
    {
      id: "ne-yap",
      layout: "steps",
      kicker: "Doğru davranış",
      heading: "Böyle bir mesajda",
      steps: [
        { n: 1, text: "Mesajdaki bağlantıya tıklamayın, QR’ı okutmayın." },
        { n: 2, text: "Firmanın resmî uygulaması/sitesinden kendiniz kontrol edin." },
        { n: 3, text: "Mesajı silin; iş hesabıysa BT güvenliğe bildirin." },
      ],
      narration:
        "Böyle bir mesaj aldığınızda üç kural: mesajdaki bağlantıya tıklamayın ve bilinmeyen QR kodlarını okutmayın; durumu firmanın resmî uygulamasından kendiniz kontrol edin; ve mesajı silip, iş hesabınızı ilgilendiriyorsa güvenlik ekibine bildirin.",
      caption: "Bağlantıya/QR’a dokunmayın; resmî uygulamadan kendiniz doğrulayın.",
      seconds: 13,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Sahte mi, gerçek mi?",
      columns: [
        {
          title: "Smishing işaretleri",
          tone: "danger",
          items: ["Beklenmeyen bağlantı/ödeme", "Kısaltılmış, tuhaf alan adı", "Küçük ücret + aciliyet", "Bilgi/kod talebi"],
        },
        {
          title: "Güvenli tepki",
          tone: "safe",
          items: ["Bağlantıya dokunmayın", "Resmî uygulamadan bakın", "Hiçbir kodu paylaşmayın", "Şüpheyi bildirin"],
        },
      ],
      narration:
        "Smishing; beklenmeyen bir bağlantı, tuhaf bir alan adı ve küçük bir ücretle gelir. Güvenli tepki ise bağlantıya dokunmadan resmî uygulamadan kontrol etmek ve hiçbir kodu paylaşmamaktır.",
      caption: "Bağlantıya dokunmadan resmî uygulamadan doğrulayın.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Cebinizdeki bağlantıya da güvenmeyin.",
      subheading: "SMS, mesajlaşma uygulamaları ve QR da oltalama taşır. Dokunmadan doğrulayın.",
      narration:
        "Özetle: cebinize gelen bağlantıya da güvenmeyin. SMS, mesajlaşma uygulamaları ve QR kodları da oltalama taşır.",
      seconds: 7,
    },
  ],
};

export default script;
