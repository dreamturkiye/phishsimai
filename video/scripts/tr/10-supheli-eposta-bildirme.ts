import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurmadır. Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "10-supheli-eposta-bildirme",
  title: "Şüpheli E-postayı Bildirme",
  topic: "bildirme",
  category: "awareness",
  summary: "Şüpheli bir mesajı doğru şekilde ve hızlıca bildirmeyi öğrenin.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Bildirim · 10",
      heading: "Şüpheli e-postayı bildirme",
      subheading: "Bildirmek, yalnızca sizi değil tüm kurumu korur.",
      narration:
        "Bir oltalama e-postasını tanımak önemlidir; ama bildirmek bir adım daha ileri gider. Siz bildirdiğinizde güvenlik ekibi aynı saldırıyı herkesten engelleyebilir. Bu videoda doğru bildirmeyi ele alacağız.",
      seconds: 9,
    },
    {
      id: "neden",
      layout: "statement",
      kicker: "Neden önemli",
      statement: "Bir kişinin bildirimi, yüzlerce kişinin tıklamasını önleyebilir.",
      highlight: "yüzlerce kişinin",
      narration:
        "Oltalama kampanyaları genellikle aynı anda birçok çalışana gönderilir. Sizin tek bir bildiriminiz, güvenlik ekibinin mesajı herkesin gelen kutusundan kaldırmasını ve yüzlerce kişinin tıklamasını önlemesini sağlayabilir.",
      caption: "Tek bir bildirim, yüzlerce kişinin tıklamasını önleyebilir.",
      seconds: 9,
    },
    {
      id: "ne-zaman",
      layout: "bullets",
      kicker: "Ne zaman bildirmeli",
      heading: "Şüphelenince bildirin",
      bullets: [
        { text: "Beklenmedik ek veya bağlantı içeren her mesaj", kind: "neutral" },
        { text: "Aciliyet, tehdit ya da olağan dışı para/bilgi talebi", kind: "neutral" },
        { text: "Tanıdık ama tuhaf gelen bir gönderen", kind: "neutral" },
        { text: "Yanlışlıkla tıkladıysanız — özellikle o zaman", kind: "dont" },
      ],
      narration:
        "Emin olmanıza gerek yok; şüphelenmeniz yeterlidir. Beklenmedik ek, aciliyet, olağan dışı talep ya da tuhaf bir gönderen gördüğünüzde bildirin. Ve eğer yanlışlıkla tıkladıysanız, bildirmek daha da önemlidir.",
      caption: "Emin olmaya gerek yok; şüphe yeterli. Tıkladıysanız özellikle bildirin.",
      seconds: 12,
    },
    {
      id: "nasil",
      layout: "email",
      kicker: "Nasıl bildirilir",
      heading: "“Oltalamayı Bildir” butonu",
      email: {
        sender: "PhishSim AI — Bildir eklentisi",
        subject: "Tek tıkla güvenli bildirim",
        body: [
          "E-posta araç çubuğundaki “Oltalamayı Bildir” düğmesini kullanın.",
          "Buton yoksa, mesajı ek olarak güvenlik adresine iletin.",
          "İletmeden önce bağlantılara tıklamayın, eki açmayın.",
        ],
        cues: [
          { label: "Tercih: Bildir butonu", target: "tek tıkla güvenli" },
          { label: "Alternatif", target: "ek olarak ilet" },
          { label: "Önce temas yok", target: "tıklama / açma yok" },
          { label: "Silmeyin", target: "inceleme için bırakın" },
        ],
      },
      narration:
        "Bildirmenin en kolay yolu, e-posta araç çubuğundaki oltalamayı bildir düğmesidir. Buton yoksa, mesajı ek olarak kurumsal güvenlik adresine iletin. İletmeden önce bağlantılara tıklamayın ve mesajı hemen silmeyin; inceleme için gerekebilir.",
      caption: "Önce “Bildir” butonu; yoksa ek olarak güvenlik adresine iletin.",
      seconds: 14,
    },
    {
      id: "tikladiysaniz",
      layout: "steps",
      kicker: "Tıkladıysanız",
      heading: "Panik yok, hızlı olun",
      steps: [
        { n: 1, text: "Cihazı ağdan ayırın ve başka bilgi girmeyin." },
        { n: 2, text: "Bilgi girdiyseniz parolanızı başka cihazdan değiştirin." },
        { n: 3, text: "Hemen BT güvenliğe bildirin — gizlemeyin." },
      ],
      narration:
        "Yanlışlıkla tıkladıysanız panik yapmayın ama hızlı olun: cihazı ağdan ayırın; eğer bilgi girdiyseniz parolanızı güvenli başka bir cihazdan değiştirin; ve durumu hemen güvenlik ekibine bildirin. Hatayı gizlemek, en büyük risktir.",
      caption: "Ağdan ayırın, parolayı değiştirin, hemen bildirin — gizlemeyin.",
      seconds: 13,
    },
    {
      id: "kultur",
      layout: "compare",
      kicker: "Kültür",
      heading: "Hangi kurum daha güvenli?",
      columns: [
        {
          title: "Riskli kültür",
          tone: "danger",
          items: ["“Ben karışmayayım”", "Hatayı saklama korkusu", "Geç veya hiç bildirmeme", "Tek başına çözmeye çalışma"],
        },
        {
          title: "Güçlü kültür",
          tone: "safe",
          items: ["Şüphede hemen bildir", "Hata olsa da açıkça söyle", "Erken ve sık bildirim", "Güvenlik ekibiyle iş birliği"],
        },
      ],
      narration:
        "En güvenli kurumlar, çalışanların şüphede hemen bildirdiği ve hata yapınca bile açıkça söyleyebildiği kurumlardır. Bildirim bir suçlama değil, ekip savunmasının parçasıdır.",
      caption: "Erken ve açık bildirim, güçlü bir güvenlik kültürünün temelidir.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Gördüysen, bildir.",
      subheading: "Şüphe duydunuz mu? Bildirin. Bir tıkla tüm kurumu korursunuz.",
      narration:
        "Özetle: bir şey gördüyseniz, bildirin. Tek bir bildirim, tüm kurumu koruyan en güçlü savunmadır.",
      seconds: 7,
    },
  ],
};

export default script;
