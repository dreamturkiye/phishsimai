import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar/kişiler uydurmadır (TeknoDestek). Gerçek değildir.
const script: VideoScript = {
  id: "06-sosyal-muhendislik",
  title: "Sosyal Mühendislik",
  topic: "sosyal-muhendislik",
  category: "awareness",
  summary: "Teknolojiyi değil insanı hedef alan manipülasyon tekniklerini tanıyın.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "İnsan · 06",
      heading: "Sosyal mühendislik",
      subheading: "Saldırgan sistemi değil, sizi hackler.",
      narration:
        "Sosyal mühendislik, teknolojiyi değil insanı hedef alır. Saldırgan güveninizi, aceleniziyi ve yardım etme isteğinizi kullanır. Bu videoda bu oyunu nasıl tanıyacağımızı göreceğiz.",
      seconds: 8,
    },
    {
      id: "tetikleyiciler",
      layout: "statement",
      kicker: "Nasıl çalışır",
      statement: "Her sosyal mühendislik saldırısı bir duyguyu tetikler: korku, aciliyet ya da güven.",
      highlight: "bir duyguyu tetikler",
      narration:
        "Her sosyal mühendislik saldırısının ortak noktası bir duyguyu tetiklemesidir: korku, aciliyet, merak ya da otoriteye duyulan güven. Duygu devreye girdiğinde mantık geri çekilir.",
      caption: "Saldırı bir duyguyu tetikler: korku, aciliyet, otoriteye güven.",
      seconds: 9,
    },
    {
      id: "teknikler",
      layout: "bullets",
      kicker: "Sık kullanılan teknikler",
      heading: "Tanıdık oyunlar",
      bullets: [
        { text: "Otorite: “Genel müdür adına arıyorum”", kind: "dont" },
        { text: "Aciliyet: “Şimdi yapılmazsa ceza kesilecek”", kind: "dont" },
        { text: "Yardımseverlik: “Çok acil, bana yardım et”", kind: "dont" },
        { text: "Merak: “Maaş zammı listesi ektedir”", kind: "dont" },
        { text: "Karşılıklılık: önce küçük bir iyilik, sonra talep", kind: "dont" },
      ],
      narration:
        "Saldırganlar otorite, aciliyet, yardımseverlik, merak ve karşılıklılık gibi psikolojik kaldıraçları kullanır. Birisi aynı anda hem otorite hem aciliyet kuruyorsa, dikkatli olun.",
      caption: "Otorite, aciliyet, yardımseverlik, merak, karşılıklılık.",
      seconds: 13,
    },
    {
      id: "telefon-pretext",
      layout: "email",
      kicker: "Örnek · telefon dolandırıcılığı",
      heading: "Sahte BT destek araması",
      email: {
        sender: "Arayan: “TeknoDestek BT” (bilinmeyen numara)",
        subject: "“Hesabınızda sorun var, uzaktan bağlanmam gerek”",
        body: [
          "“Ben BT departmanından arıyorum, acil bir güvenlik sorunu var.”",
          "“Ekranınızı paylaşmak için şu uygulamayı kurar mısınız?”",
          "“Doğrulama için gelen kodu bana okur musunuz?”",
        ],
        cues: [
          { label: "Kimlik doğrulanmadı", target: "bilinmeyen numara" },
          { label: "Uzak erişim isteği", target: "“uygulamayı kurun”" },
          { label: "Kod isteme", target: "“kodu bana okuyun”" },
          { label: "Baskı + aciliyet", target: "“acil güvenlik sorunu”" },
        ],
      },
      narration:
        "Bu, sahte BT destek aramasıdır. Arayan kendini yetkili gösterir, acil bir sorundan bahseder ve sizden uzak erişim uygulaması kurmanızı ya da doğrulama kodunu okumanızı ister. Gerçek BT ekibi sizden asla şifrenizi veya tek kullanımlık kodunuzu istemez.",
      caption: "Gerçek BT ekibi şifrenizi ya da tek kullanımlık kodunuzu istemez.",
      seconds: 14,
    },
    {
      id: "savunma",
      layout: "steps",
      kicker: "Savunma",
      heading: "Baskı hissettiğinizde",
      steps: [
        { n: 1, text: "Durun. Aciliyet hissi, bir yavaşlama işaretidir." },
        { n: 2, text: "Kimliği bağımsız doğrulayın: siz geri arayın." },
        { n: 3, text: "Şifre, kod veya erişim talebini reddedip bildirin." },
      ],
      narration:
        "Baskı hissettiğinizde üç adım izleyin: durun, çünkü aciliyet hissi aslında yavaşlama işaretidir; kimliği siz geri arayarak bağımsız biçimde doğrulayın; ve şifre, kod veya erişim talebini reddedip durumu bildirin.",
      caption: "Durun, bağımsız doğrulayın, talebi reddedip bildirin.",
      seconds: 13,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Manipülasyon mu, meşru mu?",
      columns: [
        {
          title: "Uyarı işaretleri",
          tone: "danger",
          items: ["Yapay aciliyet ve baskı", "Olağan dışı gizlilik ricası", "Şifre/kod/erişim talebi", "Doğrulanamayan kimlik"],
        },
        {
          title: "Güvenli tepki",
          tone: "safe",
          items: ["Yavaşlayın, düşünün", "Siz geri arayın", "Hiçbir kodu paylaşmayın", "Şüpheyi bildirin"],
        },
      ],
      narration:
        "Manipülasyon; yapay aciliyet, olağan dışı gizlilik ve kod talebiyle belli olur. Güvenli tepki ise yavaşlamak, kimliği kendiniz geri arayarak doğrulamak ve hiçbir kodu paylaşmamaktır.",
      caption: "Yavaşlayın ve kimliği kendiniz geri arayarak doğrulayın.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Acele ettiren her talebe şüpheyle yaklaşın.",
      subheading: "Sosyal mühendisliğin panzehiri bir an durup düşünmektir.",
      narration:
        "Özetle: sizi acele ettiren her talebe şüpheyle yaklaşın. Sosyal mühendisliğin panzehiri, bir an durup düşünmektir.",
      seconds: 7,
    },
  ],
};

export default script;
