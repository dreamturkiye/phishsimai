import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar/kişiler uydurmadır (Örnek Lojistik, Genel Müdür). Gerçek değildir.
const script: VideoScript = {
  id: "03-sahte-gonderen",
  title: "Sahte Gönderen ve Adres Taklidi",
  topic: "gonderen",
  category: "awareness",
  summary: "Görünen gönderen adı ile gerçek e-posta adresi arasındaki farkı fark edin.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Gönderen · 03",
      heading: "Sahte gönderen ve adres taklidi",
      subheading: "Tanıdık bir isim, güvenli bir e-posta demek değildir.",
      narration:
        "Bir e-postada en çok güvendiğimiz şey gönderenin adıdır. Oysa saldırganların en kolay taklit ettiği şey de budur. Bu videoda gönderen taklidini nasıl fark edeceğimizi göreceğiz.",
      seconds: 8,
    },
    {
      id: "ad-adres",
      layout: "statement",
      kicker: "Temel ayrım",
      statement: "Görünen ad istediği gibi yazılabilir; önemli olan @’ten sonraki adrestir.",
      highlight: "@’ten sonraki adrestir",
      narration:
        "Görünen ad, bir saldırganın istediği gibi yazabileceği serbest bir metindir. Asıl kimlik, et işaretinden sonraki alan adında saklıdır. Her zaman tam adresi açıp okuyun.",
      caption: "Görünen ad serbesttir; gerçek kimlik @’ten sonraki alan adındadır.",
      seconds: 8,
    },
    {
      id: "taklit-turleri",
      layout: "bullets",
      kicker: "Taklit türleri",
      heading: "Nasıl kandırırlar",
      bullets: [
        { text: "Görünen ad taklidi: “Genel Müdür” ama adres yabancı", kind: "dont" },
        { text: "Benzer alan adı: ornek-lojistik.co (gerçeği değil)", kind: "dont" },
        { text: "Harf değişimi: ornekiojistik.com (l yerine i)", kind: "dont" },
        { text: "Yanıt adresinin farklı olması (Reply-To)", kind: "dont" },
      ],
      narration:
        "Saldırganlar dört yolla taklit yapar: tanıdık bir görünen ad kullanır, benzer bir alan adı kaydeder, harfleri değiştirir ya da yanıt adresini gizlice başka bir yere yönlendirir.",
      caption: "Görünen ad, benzer alan adı, harf değişimi, farklı yanıt adresi.",
      seconds: 12,
    },
    {
      id: "ceo-dolandiriciligi",
      layout: "email",
      kicker: "Örnek · yönetici taklidi",
      heading: "Acil para transferi isteği",
      email: {
        sender: "Genel Müdür <mudur@ornek-lojistik-ofis.co>",
        subject: "ACİL — bugün bir ödeme yapmanı rica ediyorum",
        body: [
          "Merhaba, şu an toplantıdayım, arayamam.",
          "Yeni tedarikçiye bugün acil bir havale yapmamız gerekiyor.",
          "Detayları birazdan yazıyorum, lütfen hazır ol.",
        ],
        cues: [
          { label: "Sahte alan adı", target: "ornek-lojistik-ofis.co" },
          { label: "Aciliyet + gizlilik", target: "“acil”, “arayamam”" },
          { label: "Kanalı kapatma", target: "telefonu engelleme bahanesi" },
          { label: "Olağan dışı talep", target: "beklenmedik havale" },
        ],
      },
      narration:
        "Bu, yönetici taklidi dolandırıcılığının klasik örneğidir. Görünen ad genel müdür; ama adres kurumun gerçek alan adı değil. Aciliyet, gizlilik ve telefonla doğrulamayı engelleyen bahaneler bir arada görünüyorsa, bu güçlü bir uyarı işaretidir.",
      caption: "Yönetici taklidi: sahte adres, aciliyet, gizlilik ve olağan dışı para talebi.",
      seconds: 14,
    },
    {
      id: "dogrulama",
      layout: "steps",
      kicker: "Doğrulama",
      heading: "Harekete geçmeden önce",
      steps: [
        { n: 1, text: "Gönderenin tam adresini açıp @’ten sonrasını okuyun." },
        { n: 2, text: "Para/bilgi talebini bilinen bir numaradan telefonla doğrulayın." },
        { n: 3, text: "Yanıtlamak yerine rehberdeki adresle yeni e-posta açın." },
      ],
      narration:
        "Bir talebe göre harekete geçmeden önce üç adım izleyin: tam adresi açıp alan adını okuyun; para ya da bilgi talebini bildiğiniz bir numaradan arayarak doğrulayın; ve yanıtlamak yerine rehberinizdeki doğru adrese yeni bir e-posta yazın.",
      caption: "Adresi okuyun, telefonla doğrulayın, yanıtlamak yerine yeni e-posta açın.",
      seconds: 13,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Gerçek mi, taklit mi?",
      columns: [
        {
          title: "Taklit işaretleri",
          tone: "danger",
          items: ["Ad tanıdık, adres yabancı", "Olağan dışı aciliyet", "Telefonu engelleyen bahane", "Para veya bilgi talebi"],
        },
        {
          title: "Doğru refleks",
          tone: "safe",
          items: ["Tam adresi her zaman açın", "İkinci kanaldan doğrulayın", "Baskı altında karar vermeyin", "Şüphede bildirin"],
        },
      ],
      narration:
        "Taklit; tanıdık bir ad ama yabancı bir adres, olağan dışı aciliyet ve para talebiyle belli olur. Doğru refleks ise basittir: tam adresi açın, ikinci bir kanaldan doğrulayın ve baskı altında karar vermeyin.",
      caption: "İkinci bir kanaldan doğrulamadan para ya da bilgi göndermeyin.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "İsme değil, adrese bakın.",
      subheading: "Tanıdık bir ad güven vermez. Gerçek kimlik @’ten sonraki alan adındadır.",
      narration:
        "Özetle: isme değil, adrese bakın. Tanıdık bir görünen ad tek başına güven sebebi değildir.",
      seconds: 7,
    },
  ],
};

export default script;
