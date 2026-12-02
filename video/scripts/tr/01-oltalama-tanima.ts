import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurma/benzer-markadır (BulutPosta). Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "01-oltalama-tanima",
  title: "Oltalama E-postasını Tanıma",
  topic: "oltalama",
  category: "awareness",
  summary: "Bir oltalama (phishing) e-postasını ele veren temel sinyalleri tanıyın.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Oltalama · 01",
      heading: "Oltalama e-postasını tanıma",
      subheading: "En yaygın siber saldırı, gelen kutunuzda başlar.",
      narration:
        "Oltalama saldırıları, kurumların karşılaştığı en yaygın siber tehdittir. Bu kısa videoda bir oltalama e-postasını nasıl tanıyacağınızı öğreneceğiz.",
      seconds: 7,
    },
    {
      id: "amac",
      layout: "statement",
      kicker: "Amaç",
      statement: "Oltalamanın tek bir amacı vardır: sizi düşünmeden, acele biçimde harekete geçirmek.",
      highlight: "acele",
      narration:
        "Oltalama e-postalarının ortak bir amacı vardır: sizi düşünmeden, acele biçimde harekete geçirmek. Panik, en büyük zafiyetinizdir.",
      caption: "Oltalamanın amacı: sizi acele ettirip hata yaptırmak.",
      seconds: 7,
    },
    {
      id: "sinyaller",
      layout: "bullets",
      kicker: "Uyarı sinyalleri",
      heading: "Dikkat edin",
      bullets: [
        { text: "Beklenmedik bir aciliyet veya tehdit dili", kind: "dont" },
        { text: "Genel bir hitap: “Sayın kullanıcı”", kind: "dont" },
        { text: "Bozuk dil bilgisi ve tuhaf ifadeler", kind: "dont" },
        { text: "Tıklamanızı isteyen bir bağlantı veya ek", kind: "dont" },
        { text: "Tanıdık görünen ama farklı olan gönderen adresi", kind: "dont" },
      ],
      narration:
        "Çoğu oltalama e-postası benzer ipuçları taşır: yapay bir aciliyet, genel bir hitap, bozuk bir dil, tıklanmasını isteyen bağlantılar ve gerçeğe benzeyen ama farklı bir gönderen adresi.",
      caption: "Yapay aciliyet, genel hitap, bozuk dil, şüpheli bağlantı, sahte adres.",
      seconds: 11,
    },
    {
      id: "ornek",
      layout: "email",
      kicker: "Örnek",
      heading: "Bunu birlikte inceleyelim",
      email: {
        sender: "BulutPosta Güvenlik <uyari@bulutposta-destek.co>",
        subject: "Hesabınız 24 saat içinde kapatılacaktır!",
        body: [
          "Sayın kullanıcı,",
          "Hesabınızda olağan dışı bir giriş tespit ettik.",
          "Erişiminizi korumak için bilgilerinizi hemen doğrulayın.",
          "Doğrulamak için aşağıdaki bağlantıya tıklayın.",
        ],
        cues: [
          { label: "Sahte alan adı", target: "bulutposta-destek.co" },
          { label: "Genel hitap", target: "“Sayın kullanıcı”" },
          { label: "Yapay aciliyet", target: "“24 saat içinde kapatılacak”" },
          { label: "Şüpheli bağlantı", target: "“bağlantıya tıklayın”" },
        ],
      },
      narration:
        "Bu örneğe bakalım. Gönderen adı tanıdık görünüyor; ama alan adı bulutposta-destek-nokta-co, gerçek kurumsal adres değil. Hitap geneldir ve mesaj sizi yapay bir aciliyetle bir bağlantıya tıklamaya zorlar.",
      caption: "Sahte alan adı, genel hitap, yapay aciliyet ve şüpheli bir bağlantı.",
      seconds: 13,
    },
    {
      id: "uc-soru",
      layout: "bullets",
      kicker: "Kontrol",
      heading: "Tıklamadan önce sorun",
      bullets: [
        { text: "Gönderenin tam adresi gerçekten doğru mu?", kind: "neutral" },
        { text: "Bu mesajı bekliyor muydum?", kind: "neutral" },
        { text: "Bağlantının gerçek hedefi neresi?", kind: "neutral" },
      ],
      narration:
        "Tıklamadan önce kendinize üç soru sorun: Gönderenin tam adresi doğru mu? Bu mesajı bekliyor muydum? Ve bağlantının gerçek hedefi neresi? Bağlantının üzerine gelerek hedef adresi her zaman kontrol edin.",
      caption: "Üç soru: Adres doğru mu? Bekliyor muydum? Bağlantı nereye gidiyor?",
      seconds: 11,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Sahte mi, güvenli mi?",
      columns: [
        {
          title: "Sahte e-posta",
          tone: "danger",
          items: ["Aciliyet ve tehdit dili", "Tanıdık ama farklı alan adı", "Kişisel bilgi talebi", "Beklenmedik ek veya bağlantı"],
        },
        {
          title: "Güvenli alışkanlık",
          tone: "safe",
          items: ["Durun ve bir nefes alın", "Adresi harf harf kontrol edin", "Resmî kanaldan doğrulayın", "Şüphede bildirin"],
        },
      ],
      narration:
        "Sahte e-postalar aciliyet, sahte adres ve bilgi talebiyle gelir. Güvenli alışkanlık ise basittir: durun, adresi harf harf kontrol edin, resmî kanaldan doğrulayın ve şüphede bildirin.",
      caption: "Sahtenin işaretlerini tanıyın; güvenli alışkanlığı kural haline getirin.",
      seconds: 11,
    },
    {
      id: "ne-yap",
      layout: "steps",
      kicker: "Şüphelendiğinizde",
      heading: "Ne yapmalısınız",
      steps: [
        { n: 1, text: "Bağlantıya tıklamayın, eki açmayın." },
        { n: 2, text: "Göndereni resmî bir kanaldan doğrulayın." },
        { n: 3, text: "E-postayı BT güvenlik ekibine bildirin." },
      ],
      narration:
        "Şüphelendiğinizde üç adım izleyin: bağlantıya tıklamayın ve eki açmayın; göndereni bildiğiniz resmî bir kanaldan doğrulayın; ve e-postayı bilişim güvenlik ekibine bildirin.",
      caption: "Tıklamayın, doğrulayın, bildirin.",
      seconds: 10,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Durun. Kontrol edin. Bildirin.",
      subheading: "Tek bir tıklama tüm kurumu riske atabilir. Şüpheniz varsa bildirin.",
      narration:
        "Unutmayın: tek bir tıklama tüm kurumu riske atabilir. Durun, kontrol edin ve şüpheniz varsa bildirin.",
      seconds: 7,
    },
  ],
};

export default script;
