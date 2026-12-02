import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurmadır. Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "08-usb-cikarilabilir-medya",
  title: "USB ve Çıkarılabilir Medya Riski",
  topic: "usb",
  category: "security",
  summary: "Bulunan USB ve çıkarılabilir medyanın taşıdığı fiziksel saldırı riskini tanıyın.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Fiziksel · 08",
      heading: "USB ve çıkarılabilir medya riski",
      subheading: "Bulduğunuz bir USB, bırakılmış bir tuzak olabilir.",
      narration:
        "Her saldırı internetten gelmez. Bazen tehdit, yerde bulduğunuz masum görünen bir USB belleğin içinde gelir. Bu videoda çıkarılabilir medyanın risklerini ele alacağız.",
      seconds: 8,
    },
    {
      id: "merak",
      layout: "statement",
      kicker: "Nasıl çalışır",
      statement: "Saldırgan USB’yi otoparka bırakır; gerisini merakınız halleder.",
      highlight: "merakınız",
      narration:
        "Buna USB düşürme saldırısı denir. Saldırgan, üzerinde merak uyandıran bir etiket bulunan belleği otoparka ya da lobiye bırakır. Birinin onu bulup bilgisayarına takmasını bekler. Gerisini merak halleder.",
      caption: "USB düşürme: saldırgan belleği bırakır, merak onu taktırır.",
      seconds: 9,
    },
    {
      id: "riskler",
      layout: "bullets",
      kicker: "Taşıdığı riskler",
      heading: "Takınca ne olur",
      bullets: [
        { text: "Otomatik çalışan zararlı yazılım yüklenebilir", kind: "dont" },
        { text: "USB, klavye taklidi yapıp komut çalıştırabilir", kind: "dont" },
        { text: "Donanım, cihaza elektriksel zarar verebilir", kind: "dont" },
        { text: "Ağınıza arka kapı açılabilir", kind: "dont" },
      ],
      narration:
        "Bilinmeyen bir USB’yi takmak birden fazla risk taşır: otomatik çalışan zararlı yazılım, klavye taklidi yaparak komut çalıştıran cihazlar, hatta donanıma zarar veren tuzaklar. Tek bir takma, tüm ağa arka kapı açabilir.",
      caption: "Zararlı yazılım, klavye taklidi, donanım hasarı, ağa arka kapı.",
      seconds: 13,
    },
    {
      id: "senaryo",
      layout: "email",
      kicker: "Örnek · bulunan bellek",
      heading: "“Maaş Bordroları 2026” etiketi",
      email: {
        sender: "Fiziksel senaryo (lobide bulundu)",
        subject: "Üzerinde “Maaş Bordroları 2026” yazan bir USB",
        body: [
          "Bellek, herkesin görebileceği bir yere bırakılmış.",
          "Etiket, açmak için merak uyandırıyor.",
          "Sahibini bulmak için takma isteği doğuyor.",
        ],
        cues: [
          { label: "Kışkırtıcı etiket", target: "“Maaş Bordroları”" },
          { label: "Sahipsiz medya", target: "kaynağı belirsiz" },
          { label: "Merak tuzağı", target: "“içinde ne var?”" },
          { label: "Doğru tepki", target: "takma — güvenliğe teslim et" },
        ],
      },
      narration:
        "Diyelim ki lobide üzerinde maaş bordroları yazan bir USB buldunuz. Etiket tam da merakınızı kışkırtmak için seçilmiştir. Sahibini bulmak iyi niyetli bir dürtü olsa da, onu bir cihaza takmak tam istenen şeydir.",
      caption: "Merak uyandıran etiket, sahipsiz medya — klasik bir tuzaktır.",
      seconds: 13,
    },
    {
      id: "ne-yap",
      layout: "steps",
      kicker: "Doğru davranış",
      heading: "Bir medya bulduğunuzda",
      steps: [
        { n: 1, text: "Hiçbir cihaza takmayın — iş veya kişisel, fark etmez." },
        { n: 2, text: "Bulduğunuz yeri belirtip BT güvenliğe teslim edin." },
        { n: 3, text: "Yalnızca onaylı, şifreli kurumsal medya kullanın." },
      ],
      narration:
        "Sahipsiz bir medya bulduğunuzda üç kural: onu hiçbir cihaza takmayın; bulduğunuz yeri belirterek güvenlik ekibine teslim edin; ve yalnızca kurumun onayladığı, şifreli medyayı kullanın.",
      caption: "Takmayın, güvenliğe teslim edin, yalnızca onaylı medya kullanın.",
      seconds: 12,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Riskli mi, güvenli mi?",
      columns: [
        {
          title: "Riskli davranış",
          tone: "danger",
          items: ["Bulunan USB’yi takmak", "Kişisel belleği işe getirmek", "Şifresiz veri taşımak", "Kaynağı bilinmeyen medya"],
        },
        {
          title: "Güvenli davranış",
          tone: "safe",
          items: ["Bilinmeyen medyayı takmamak", "Onaylı kurumsal cihaz", "Şifreli bellek kullanmak", "Şüpheliyi güvenliğe iletmek"],
        },
      ],
      narration:
        "Riskli davranış; bulunan ya da kişisel bir belleği kurumsal cihaza takmaktır. Güvenli davranış ise bilinmeyen medyayı hiç takmamak ve yalnızca onaylı, şifreli kurumsal cihazları kullanmaktır.",
      caption: "Bilinmeyen medyayı takmayın; yalnızca onaylı, şifreli cihaz kullanın.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Bulduysan, takma.",
      subheading: "Sahipsiz bir USB bir hediye değil, bir tuzak olabilir.",
      narration:
        "Özetle: bulduğunuz bir belleği takmayın. Sahipsiz bir USB bir hediye değil, çoğu zaman bir tuzaktır.",
      seconds: 7,
    },
  ],
};

export default script;
