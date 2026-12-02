import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurmadır (GüvenKapı). Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "05-parola-mfa",
  title: "Güçlü Parola ve Çok Adımlı Doğrulama",
  topic: "parola-mfa",
  category: "security",
  summary: "Güçlü parola alışkanlıkları ve MFA ile hesaplarınızı katmanlı koruyun.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Kimlik · 05",
      heading: "Güçlü parola ve çok adımlı doğrulama",
      subheading: "Parolanız kapı; MFA ikinci kilittir.",
      narration:
        "Hesaplarımızı koruyan ilk savunma hattı paroladır. Ama tek başına parola artık yeterli değildir. Bu videoda güçlü parola alışkanlıklarını ve çok adımlı doğrulamayı ele alacağız.",
      seconds: 8,
    },
    {
      id: "uzunluk",
      layout: "statement",
      kicker: "Temel ilke",
      statement: "Uzunluk, karmaşıklıktan daha güçlüdür: birbirine bağlı dört kelime seçin.",
      highlight: "Uzunluk",
      narration:
        "Güçlü bir parolanın sırrı karmaşık işaretler değil, uzunluktur. Hatırlayabileceğiniz dört rastgele kelimeyi birleştirmek, kısa ve karışık bir paroladan çok daha güvenlidir.",
      caption: "Uzunluk karmaşıklıktan güçlüdür: dört rastgele kelimeyi birleştirin.",
      seconds: 9,
    },
    {
      id: "parola-kurallari",
      layout: "bullets",
      kicker: "Parola kuralları",
      heading: "Güçlü parola",
      bullets: [
        { text: "En az 14–16 karakter / parola cümlesi kullanın", kind: "do" },
        { text: "Her hesaba farklı bir parola verin", kind: "do" },
        { text: "Parola yöneticisi kullanın, tarayıcıya güvenmeyin", kind: "do" },
        { text: "Ad, doğum tarihi, “123456”, “parola” kullanmayın", kind: "dont" },
        { text: "Parolayı kimseyle paylaşmayın, bir yere yazmayın", kind: "dont" },
      ],
      narration:
        "Güçlü parolanın kuralları nettir: en az on dört karakter, her hesap için farklı bir parola ve bir parola yöneticisi. Adınız, doğum tarihiniz ya da yüz yirmi üç dört beş altı gibi tahmin edilebilir parolalardan kaçının.",
      caption: "Uzun, benzersiz ve parola yöneticisinde saklanan parolalar kullanın.",
      seconds: 13,
    },
    {
      id: "mfa-nedir",
      layout: "bullets",
      kicker: "MFA",
      heading: "İkinci kilit: MFA",
      bullets: [
        { text: "Bildiğiniz bir şey: parola", kind: "neutral" },
        { text: "Sahip olduğunuz bir şey: telefon uygulaması / anahtar", kind: "neutral" },
        { text: "Olduğunuz bir şey: parmak izi / yüz", kind: "neutral" },
        { text: "En güçlüsü: kimlik doğrulayıcı uygulama veya donanım anahtarı", kind: "do" },
      ],
      narration:
        "Çok adımlı doğrulama, parolaya ikinci bir kanıt ekler: bildiğiniz bir şey, sahip olduğunuz bir şey ve olduğunuz bir şey. En güçlü seçenek, SMS yerine bir kimlik doğrulayıcı uygulama ya da donanım anahtarıdır.",
      caption: "MFA, parolaya ikinci bir kanıt ekler. Uygulama tabanlısı SMS’ten güçlüdür.",
      seconds: 13,
    },
    {
      id: "mfa-yorgunlugu",
      layout: "email",
      kicker: "Dikkat · MFA yorgunluğu",
      heading: "Onaylamadığınız bildirimi reddedin",
      email: {
        sender: "GüvenKapı Bildirim <no-reply@guvenkapi-oturum.co>",
        subject: "Giriş onayı bekleniyor (3. deneme)",
        body: [
          "Telefonunuza arka arkaya onay bildirimleri geliyor.",
          "Siz giriş yapmadığınız hâlde “Onayla” deniyor.",
          "Bu, saldırganın parolanızı bildiği anlamına gelir.",
        ],
        cues: [
          { label: "İstek dışı bildirim", target: "siz giriş yapmadınız" },
          { label: "Israrlı tekrar", target: "arka arkaya onay" },
          { label: "Sahte alan adı", target: "guvenkapi-oturum.co" },
          { label: "Doğru tepki", target: "Reddet + parolayı değiştir" },
        ],
      },
      narration:
        "Buna MFA yorgunluğu denir. Siz giriş yapmadığınız hâlde telefonunuza arka arkaya onay bildirimleri geliyorsa, saldırgan parolanızı biliyor ve sizi yorup onaylatmaya çalışıyordur. Asla onaylamayın; reddedin ve parolanızı hemen değiştirin.",
      caption: "İstemediğiniz MFA bildirimini onaylamayın; reddedin ve parolayı değiştirin.",
      seconds: 14,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Zayıf mı, güçlü mü?",
      columns: [
        {
          title: "Zayıf alışkanlık",
          tone: "danger",
          items: ["Her yerde aynı parola", "Kısa, tahmin edilebilir", "MFA kapalı", "İstek dışı onayı kabul"],
        },
        {
          title: "Güçlü alışkanlık",
          tone: "safe",
          items: ["Benzersiz parolalar", "Uzun parola cümlesi", "MFA her yerde açık", "Beklenmeyen onayı reddet"],
        },
      ],
      narration:
        "Zayıf alışkanlık; tekrar eden kısa parolalar ve kapalı MFA’dır. Güçlü alışkanlık ise her hesapta benzersiz bir parola cümlesi, her yerde açık MFA ve beklenmeyen onayları reddetmektir.",
      caption: "Benzersiz parola cümlesi + her yerde açık MFA.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "İki kilit, bir hesap.",
      subheading: "Uzun ve benzersiz bir parola, üstüne MFA. İstemediğiniz onayı asla vermeyin.",
      narration:
        "Özetle: uzun ve benzersiz bir parolayı MFA ile birleştirin. Ve onaylamadığınız hiçbir bildirimi onaylamayın.",
      seconds: 7,
    },
  ],
};

export default script;
