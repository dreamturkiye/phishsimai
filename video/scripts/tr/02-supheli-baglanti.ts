import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurma/benzer-markadır (ParaCüzdan). Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "02-supheli-baglanti",
  title: "Şüpheli Bağlantı ve Sahte Alan Adı",
  topic: "baglanti",
  category: "awareness",
  summary: "Bir bağlantının gerçek hedefini ve sahte alan adlarını okumayı öğrenin.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Bağlantılar · 02",
      heading: "Şüpheli bağlantı ve sahte alan adı",
      subheading: "Tıklamadan önce bağlantının gerçek hedefini okuyun.",
      narration:
        "Oltalamanın kalbinde bir bağlantı yatar. Bu videoda bir bağlantının gerçek hedefini nasıl okuyacağınızı ve sahte alan adlarını nasıl ayırt edeceğinizi göreceğiz.",
      seconds: 8,
    },
    {
      id: "gorunen-gercek",
      layout: "statement",
      kicker: "Temel kural",
      statement: "Görünen metin bir şey, bağlantının gittiği adres bambaşka bir şey olabilir.",
      highlight: "bambaşka",
      narration:
        "Unutmayın: bir bağlantıda görünen metin bir şey, bağlantının gerçekte gittiği adres bambaşka bir şey olabilir. Önemli olan görünen değil, gidilen adrestir.",
      caption: "Görünen metin ile gerçek hedef farklı olabilir.",
      seconds: 8,
    },
    {
      id: "alan-adi-anatomi",
      layout: "bullets",
      kicker: "Alan adını okuma",
      heading: "Adresi sağdan okuyun",
      bullets: [
        { text: "Asıl alan adı, “.com”dan hemen önceki kısımdır", kind: "neutral" },
        { text: "paracuzdan.com.giris-dogrula.co → gerçek alan: giris-dogrula.co", kind: "dont" },
        { text: "destek.paracuzdan.com → gerçek alan: paracuzdan.com", kind: "do" },
        { text: "Harf oyunlarına dikkat: paracuzdan-destek, paracvzdan, paracuzdann", kind: "dont" },
      ],
      narration:
        "Bir alan adını güvenle okumak için sağdan sola bakın. Asıl alan adı, nokta com’dan hemen önceki bölümdür. Araya eklenen kelimeler ve harf oyunları sizi yanıltmak içindir.",
      caption: "Asıl alan adı “.com”dan hemen önceki kısımdır. Sağdan okuyun.",
      seconds: 12,
    },
    {
      id: "ornek",
      layout: "email",
      kicker: "Örnek",
      heading: "Bu bağlantı nereye gidiyor?",
      email: {
        sender: "ParaCüzdan <bildirim@paracuzdan-odeme.co>",
        subject: "Ödemeniz askıya alındı — doğrulama gerekli",
        body: [
          "Görünen bağlantı: www.paracuzdan.com/hesap",
          "Gerçek hedef: paracuzdan.com.giris-dogrula.co/login",
          "Bağlantının üzerine gelin ve alt köşedeki adresi okuyun.",
        ],
        cues: [
          { label: "Sahte kök alan", target: "giris-dogrula.co" },
          { label: "Markayı maskeleme", target: "paracuzdan.com. ile başlıyor" },
          { label: "Metin ≠ hedef", target: "görünen ile gerçek farklı" },
          { label: "HTTPS güvence değil", target: "kilit simgesi tek başına yetmez" },
        ],
      },
      narration:
        "Bu örnekte bağlantının görünen metni resmî adrese benziyor; ama gerçek hedef giriş-doğrula-nokta-co. Marka adı yalnızca aldatmak için başa eklenmiş. Ayrıca kilit simgesi, yani HTTPS, tek başına güvenlik garantisi değildir.",
      caption: "Marka başa eklenmiş; gerçek alan farklı. HTTPS tek başına güvence değildir.",
      seconds: 13,
    },
    {
      id: "nasil-kontrol",
      layout: "steps",
      kicker: "Nasıl kontrol edilir",
      heading: "Tıklamadan önce",
      steps: [
        { n: 1, text: "Fareyle bağlantının üzerine gelin, tıklamayın." },
        { n: 2, text: "Tarayıcının alt köşesinde beliren gerçek adresi okuyun." },
        { n: 3, text: "Adresi “.com”dan geriye doğru, asıl alan adından okuyun." },
      ],
      narration:
        "Her bağlantıyı tıklamadan önce üç adım izleyin: fareyle üzerine gelin, alt köşede beliren gerçek adresi okuyun ve o adresi asıl alan adından geriye doğru çözümleyin. Mobilde bağlantıyı basılı tutarak önizleyebilirsiniz.",
      caption: "Üzerine gelin, gerçek adresi okuyun, asıl alan adından çözümleyin.",
      seconds: 12,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Güvenli mi, sahte mi?",
      columns: [
        {
          title: "Sahte işaretler",
          tone: "danger",
          items: ["Araya eklenmiş marka adı", "Kısaltılmış/gizlenmiş bağlantı", "Harf değiştirilmiş alan adı", "Aciliyet dayatan metin"],
        },
        {
          title: "Güvenli davranış",
          tone: "safe",
          items: ["Adresi elle siz yazın", "Yer imlerinizi kullanın", "Resmî uygulamadan girin", "Şüphede tıklamayın"],
        },
      ],
      narration:
        "Sahte bağlantılar araya eklenmiş marka adı, gizlenmiş kısa bağlantılar ve değiştirilmiş harflerle gelir. En güvenli yol, adresi kendiniz yazmak, yer imlerinizi ya da resmî uygulamayı kullanmaktır.",
      caption: "Bağlantıya tıklamak yerine adresi kendiniz yazın.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Önce oku, sonra tıkla.",
      subheading: "Bir bağlantının gittiği yeri görmeden tıklamayın. Şüphede, adresi kendiniz yazın.",
      narration:
        "Özetle: önce okuyun, sonra tıklayın. Bir bağlantının gerçekte nereye gittiğini görmeden tıklamayın.",
      seconds: 7,
    },
  ],
};

export default script;
